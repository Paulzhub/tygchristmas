/* TYG Christmas: saves wishes in this Google Sheet and hands them to the site.
   The sheet itself stays private. To remove a wish, delete its row.
   The Key column lets the phone that sent a wish delete it again. The site never shows it. */
const TAB = 'Wishes', HEAD = ['When', 'From', 'For', 'Wish', 'ID', 'Key'];
const MOST = 1000;          // how many wishes the site shows
const PER_MINUTE = 60;      // more than this in a minute is treated as spam

/* Run this once from the editor. It makes the tab and asks for permission. */
function setup() { tab(); }

function tab() {
  const book = SpreadsheetApp.getActive();
  let s = book.getSheetByName(TAB);
  if (!s) {
    s = book.insertSheet(TAB, 0);
    s.appendRow(HEAD);
    s.setFrozenRows(1);
    s.getRange('A1:F1').setFontWeight('bold');
    s.setColumnWidth(4, 420);
  } else if (!s.getRange(1, 6).getValue()) s.getRange(1, 6).setValue('Key').setFontWeight('bold');   // a sheet made before wishes had keys
  return s;
}

function doGet() {
  try {
    const cache = CacheService.getScriptCache(), kept = cache.get('list');
    if (kept) return send(kept);
    const s = tab(), last = s.getLastRow(), from = Math.max(2, last - MOST + 1);
    const rows = last < 2 ? [] : s.getRange(from, 1, last - from + 1, 6).getValues();
    const wishes = rows.map(function (r, i) {
      return { id: String(r[4] || 'row-' + (from + i)), at: r[0] instanceof Date ? r[0].getTime() : 0, from: String(r[1]), to: String(r[2]), text: String(r[3]), can: !!r[5] };
    }).filter(function (w) { return w.from && w.text; }).reverse();
    const out = JSON.stringify({ ok: true, wishes: wishes });
    try { cache.put('list', out, 20); } catch (e) {}      // too long to keep: read the sheet each time
    return send(out);
  } catch (e) { return send({ ok: false, why: 'error' }); }
}

function doPost(e) {
  let w;
  try { w = JSON.parse(e.postData.contents); } catch (x) { return send({ ok: false, why: 'bad' }); }
  if (w.action === 'delete') return remove(String(w.id || ''), String(w.key || ''));
  const id = String(w.id || ''), key = /^[0-9a-f]{48}$/.test(w.key) ? w.key : '', from = clean(w.from), to = clean(w.to), text = clean(w.text);
  const wrong = !/^[\w-]{8,64}$/.test(id) || !from || !text || from.length > 30 || to.length > 30 || text.length > 240 || [from, to, text].some(contact);
  if (wrong) return send({ ok: false, why: 'bad' });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return send({ ok: false, why: 'busy' });
  try {
    const cache = CacheService.getScriptCache(), s = tab(), last = s.getLastRow();
    // the same wish sent twice, after a weak signal, is saved once
    if (last > 1) {
      const first = Math.max(2, last - 299), at = s.getRange(first, 5, last - first + 1, 1).getValues().map(function (r) { return String(r[0]); }).indexOf(id);
      if (at >= 0) { const r = s.getRange(first + at, 1, 1, 6).getValues()[0]; return send({ ok: true, wish: { id: id, at: new Date(r[0]).getTime(), from: String(r[1]), to: String(r[2]), text: String(r[3]), can: !!r[5] } }); }
    }
    const slot = 'n' + Math.floor(Date.now() / 60000), n = Number(cache.get(slot) || 0);
    if (n >= PER_MINUTE) return send({ ok: false, why: 'busy' });
    cache.put(slot, String(n + 1), 120);

    const now = new Date();
    // the leading ' keeps every cell as plain text, so a wish can never run as a formula
    s.appendRow([now, "'" + from, to ? "'" + to : '', "'" + text, "'" + id, key ? "'" + key : '']);
    SpreadsheetApp.flush();
    cache.remove('list');
    return send({ ok: true, wish: { id: id, at: now.getTime(), from: from, to: to, text: text, can: !!key } });
  } catch (x) { return send({ ok: false, why: 'error' }); }
  finally { lock.releaseLock(); }
}

/* Deletes one wish, and only for the phone that holds its key */
function remove(id, key) {
  if (!id || !/^[0-9a-f]{48}$/.test(key)) return send({ ok: false, why: 'key' });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return send({ ok: false, why: 'busy' });
  try {
    const s = tab(), last = s.getLastRow();
    const rows = last < 2 ? [] : s.getRange(2, 5, last - 1, 2).getValues();
    const at = rows.findIndex(function (r) { return String(r[0]) === id; });
    if (at >= 0) {
      if (String(rows[at][1]) !== key) return send({ ok: false, why: 'key' });
      s.deleteRow(at + 2);
      SpreadsheetApp.flush();
      CacheService.getScriptCache().remove('list');
    }
    return send({ ok: true });                          // already gone counts as deleted
  } catch (x) { return send({ ok: false, why: 'error' }); }
  finally { lock.releaseLock(); }
}

function clean(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim(); }
function contact(s) { return /(?:\d[\s().-]*){8,}/.test(s) || /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(s) || /https?:|www\./i.test(s); }
function send(o) { return ContentService.createTextOutput(typeof o === 'string' ? o : JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
