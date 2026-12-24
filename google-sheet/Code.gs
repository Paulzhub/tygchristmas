/* TYG Christmas: saves wishes in this Google Sheet and hands them to the site.
   The sheet itself stays private. To remove a wish, delete its row. */
const TAB = 'Wishes', HEAD = ['When', 'From', 'For', 'Wish', 'ID'];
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
    s.getRange('A1:E1').setFontWeight('bold');
    s.setColumnWidth(4, 420);
  }
  return s;
}

function doGet() {
  try {
    const cache = CacheService.getScriptCache(), kept = cache.get('list');
    if (kept) return send(kept);
    const s = tab(), last = s.getLastRow(), from = Math.max(2, last - MOST + 1);
    const rows = last < 2 ? [] : s.getRange(from, 1, last - from + 1, 5).getValues();
    const wishes = rows.map(function (r, i) {
      return { id: String(r[4] || 'row-' + (from + i)), at: r[0] instanceof Date ? r[0].getTime() : 0, from: String(r[1]), to: String(r[2]), text: String(r[3]) };
    }).filter(function (w) { return w.from && w.text; }).reverse();
    const out = JSON.stringify({ ok: true, wishes: wishes });
    try { cache.put('list', out, 20); } catch (e) {}      // too long to keep: read the sheet each time
    return send(out);
  } catch (e) { return send({ ok: false, why: 'error' }); }
}

function doPost(e) {
  let w;
  try { w = JSON.parse(e.postData.contents); } catch (x) { return send({ ok: false, why: 'bad' }); }
  const id = String(w.id || ''), from = clean(w.from), to = clean(w.to), text = clean(w.text);
  const wrong = !/^[\w-]{8,64}$/.test(id) || !from || !text || from.length > 30 || to.length > 30 || text.length > 240 || [from, to, text].some(contact);
  if (wrong) return send({ ok: false, why: 'bad' });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return send({ ok: false, why: 'busy' });
  try {
    const cache = CacheService.getScriptCache(), s = tab(), last = s.getLastRow();
    // the same wish sent twice, after a weak signal, is saved once
    if (last > 1) {
      const first = Math.max(2, last - 299), at = s.getRange(first, 5, last - first + 1, 1).getValues().map(function (r) { return String(r[0]); }).indexOf(id);
      if (at >= 0) { const r = s.getRange(first + at, 1, 1, 5).getValues()[0]; return send({ ok: true, wish: { id: id, at: new Date(r[0]).getTime(), from: String(r[1]), to: String(r[2]), text: String(r[3]) } }); }
    }
    const slot = 'n' + Math.floor(Date.now() / 60000), n = Number(cache.get(slot) || 0);
    if (n >= PER_MINUTE) return send({ ok: false, why: 'busy' });
    cache.put(slot, String(n + 1), 120);

    const now = new Date();
    // the leading ' keeps every cell as plain text, so a wish can never run as a formula
    s.appendRow([now, "'" + from, to ? "'" + to : '', "'" + text, "'" + id]);
    SpreadsheetApp.flush();
    cache.remove('list');
    return send({ ok: true, wish: { id: id, at: now.getTime(), from: from, to: to, text: text } });
  } catch (x) { return send({ ok: false, why: 'error' }); }
  finally { lock.releaseLock(); }
}

function clean(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim(); }
function contact(s) { return /(?:\d[\s().-]*){8,}/.test(s) || /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(s) || /https?:|www\./i.test(s); }
function send(o) { return ContentService.createTextOutput(typeof o === 'string' ? o : JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
