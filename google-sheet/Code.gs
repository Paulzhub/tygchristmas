/* TYG Christmas: saves wishes in this Google Sheet and hands them to the site.
   The sheet itself stays private. To remove a wish, delete its row.
   The Key column lets the phone that sent a wish delete it again. The site never shows it.
   Hearts is how many people loved a wish. Heart keys lets each phone give one heart, and take it back. */
const TAB = 'Wishes', HEAD = ['When', 'From', 'For', 'Wish', 'ID', 'Key', 'Hearts', 'Heart keys'];
const MOST = 1000;          // how many wishes the site shows
const PER_MINUTE = 60;      // more than this in a minute is treated as spam
const HEARTS_PER_MINUTE = 240, MOST_HEARTS = 500;

/* Run this once from the editor. It makes the tab and asks for permission. */
function setup() { tab(); }

function tab() {
  const book = SpreadsheetApp.getActive();
  let s = book.getSheetByName(TAB);
  if (!s) {
    s = book.insertSheet(TAB, 0);
    s.appendRow(HEAD);
    s.setFrozenRows(1);
    s.getRange('A1:H1').setFontWeight('bold');
    s.setColumnWidth(4, 420);
  } else {                                                // a sheet made before wishes had keys or hearts
    if (s.getMaxColumns() < HEAD.length) s.insertColumnsAfter(s.getMaxColumns(), HEAD.length - s.getMaxColumns());
    const top = s.getRange(1, 1, 1, HEAD.length).getValues()[0];
    for (let i = 5; i < HEAD.length; i++) if (!top[i]) s.getRange(1, i + 1).setValue(HEAD[i]).setFontWeight('bold');
  }
  return s;
}

function doGet() {
  try {
    const cache = CacheService.getScriptCache(), kept = cache.get('list');
    if (kept) return send(kept);
    const s = tab(), last = s.getLastRow(), from = Math.max(2, last - MOST + 1);
    const rows = last < 2 ? [] : s.getRange(from, 1, last - from + 1, 7).getValues();
    const wishes = rows.map(function (r, i) {
      return { id: String(r[4] || 'row-' + (from + i)), at: r[0] instanceof Date ? r[0].getTime() : 0, from: String(r[1]), to: String(r[2]), text: String(r[3]), can: !!r[5], hearts: Number(r[6]) || 0 };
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
  if (w.action === 'heart') return heart(String(w.id || ''), String(w.key || ''), w.on === true);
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
      if (at >= 0) { const r = s.getRange(first + at, 1, 1, 7).getValues()[0]; return send({ ok: true, wish: { id: id, at: new Date(r[0]).getTime(), from: String(r[1]), to: String(r[2]), text: String(r[3]), can: !!r[5], hearts: Number(r[6]) || 0 } }); }
    }
    const slot = 'n' + Math.floor(Date.now() / 60000), n = Number(cache.get(slot) || 0);
    if (n >= PER_MINUTE) return send({ ok: false, why: 'busy' });
    cache.put(slot, String(n + 1), 120);

    const now = new Date();
    // the leading ' keeps every cell as plain text, so a wish can never run as a formula
    s.appendRow([now, "'" + from, to ? "'" + to : '', "'" + text, "'" + id, key ? "'" + key : '']);
    SpreadsheetApp.flush();
    cache.remove('list');
    return send({ ok: true, wish: { id: id, at: now.getTime(), from: from, to: to, text: text, can: !!key, hearts: 0 } });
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

/* Adds or takes back one heart. Each phone uses its own random key for each wish, so asking twice counts once. */
function heart(id, key, on) {
  if (!id || !/^[0-9a-f]{12}$/.test(key)) return send({ ok: false, why: 'bad' });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return send({ ok: false, why: 'busy' });
  try {
    const cache = CacheService.getScriptCache(), slot = 'h' + Math.floor(Date.now() / 60000), n = Number(cache.get(slot) || 0);
    if (n >= HEARTS_PER_MINUTE) return send({ ok: false, why: 'busy' });
    cache.put(slot, String(n + 1), 120);
    const s = tab(), last = s.getLastRow();
    const ids = last < 2 ? [] : s.getRange(2, 5, last - 1, 1).getValues();
    const at = ids.findIndex(function (r) { return String(r[0]) === id; });
    if (at < 0) return send({ ok: false, why: 'gone' });
    const cells = s.getRange(at + 2, 7, 1, 2), had = String(cells.getValues()[0][1]).split(' ').filter(String);
    const keys = had.filter(function (k) { return k !== key; });
    if (on) { if (keys.length >= MOST_HEARTS) return send({ ok: false, why: 'busy' }); keys.push(key); }
    if (keys.length !== had.length) {
      cells.setValues([[keys.length || '', keys.length ? "'" + keys.join(' ') : '']]);
      SpreadsheetApp.flush();
      cache.remove('list');
    }
    return send({ ok: true, hearts: keys.length });
  } catch (x) { return send({ ok: false, why: 'error' }); }
  finally { lock.releaseLock(); }
}

function clean(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim(); }
function contact(s) { return /(?:\d[\s().-]*){8,}/.test(s) || /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(s) || /https?:|www\./i.test(s); }
function send(o) { return ContentService.createTextOutput(typeof o === 'string' ? o : JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
