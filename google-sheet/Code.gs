/**
 * @OnlyCurrentDoc
 */
/* The Youth Gathering: saves TYG's wishes in this Google Sheet and hands them to the site.
   The tab "Occasions" lists every occasion the site may use. Only those are accepted.
     Occasion       the name the site uses, such as new-year-2027
     Last day       new wishes stop when this day ends in India. Empty means no end.
     Taking wishes  untick it to pause new wishes and hearts at once. Everything already there can still be read.
   A change there reaches the site within about a minute. A new occasion needs a new row, and nothing else here.
   Every occasion has its own tab, which appears by itself when its first wish arrives:
   "new-year-2027" is kept in the tab "New Year 2027". The script remembers each tab, so it still finds one that was renamed.
   If a tab that was in use is deleted, the site says the wishes did not load and phones keep the copies they have.
   Bring the tab back with File > Version history. If it was deleted on purpose, run forgetDeletedTabs once.
   The sheet itself stays private. To remove a wish, delete its row.
   The Key column lets the phone that sent a wish delete it again. The site never shows it.
   Hearts is how many people loved a wish. Heart keys lets each phone give one heart, and take it back. */
const FIRST = 'christmas-2026', FIRST_TAB = 'Wishes';   // Christmas 2026 began in a tab called Wishes, which is renamed the first time this runs
const LIST_TAB = 'Occasions', LIST_HEAD = ['Occasion', 'Last day', 'Taking wishes'];
const LIST = [['friends-2027', '', true], ['new-year-2027', '2027-01-02', true], ['christmas-2026', '2026-12-26', true]];   // used until setup has made the tab
const GONE = 'The tab of this occasion is gone';
const HEAD = ['When', 'From', 'For', 'Wish', 'ID', 'Key', 'Hearts', 'Heart keys'];
const MOST = 1000;          // how many wishes the site shows
const PER_MINUTE = 30, PER_HOUR = 150;      // more than this is treated as spam
const HEARTS_PER_MINUTE = 240, HEARTS_PER_WISH = 40, MOST_HEARTS = 500;

/* Run this once from the editor. It asks for permission, makes the tab "Occasions", and gives the Christmas wishes their own named tab. */
function setup() {
  tab(FIRST, true);
  const book = SpreadsheetApp.getActive();
  if (!book.getSheetByName(LIST_TAB)) {
    const s = book.insertSheet(LIST_TAB, 0);
    s.getRange('B2:B200').setNumberFormat('yyyy-mm-dd');
    s.getRange(1, 1, LIST.length + 1, 3).setValues([LIST_HEAD].concat(LIST));
    s.getRange('A1:C1').setFontWeight('bold');
    s.getRange('C2:C' + (LIST.length + 1)).insertCheckboxes();
    s.setFrozenRows(1);
    s.setColumnWidth(1, 200);
  }
  CacheService.getScriptCache().remove('occasions');
}

/* Every occasion in the tab "Occasions": { name: { end, on } } */
function occasions() {
  const cache = CacheService.getScriptCache(), kept = cache.get('occasions');
  if (kept) return JSON.parse(kept);
  const book = SpreadsheetApp.getActive(), s = book.getSheetByName(LIST_TAB), all = {};
  const rows = !s ? LIST : s.getLastRow() < 2 ? [] : s.getRange(2, 1, s.getLastRow() - 1, 3).getValues();
  rows.forEach(function (r) {
    const name = String(r[0]).trim().toLowerCase().replace(/\s+/g, '-');
    if (!/^[a-z]+(-[a-z]+){0,4}-20\d\d$/.test(name) || name.length > 40) return;
    const day = r[1] instanceof Date ? Utilities.formatDate(r[1], book.getSpreadsheetTimeZone(), 'yyyy-MM-dd') : String(r[1]).trim();
    const end = Date.parse(day + 'T00:00:00+05:30') + 25 * 3600000;   // the end of that day in India, and an hour for anyone still writing
    all[name] = { end: end || 0, on: !/^(false|no|off|0)$/i.test(String(r[2]).trim()) };
  });
  cache.put('occasions', JSON.stringify(all), 45);
  return all;
}

/* The occasion a request is about, or '' if it is not in the list. The first site sent no name. */
function eventOf(name) {
  const e = name == null || name === '' ? FIRST : String(name);
  return Object.prototype.hasOwnProperty.call(occasions(), e) ? e : '';
}
function titleOf(event) { return event.split('-').map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' '); }

/* The tab of an occasion. Without `make`, null when there has never been one.
   A tab that was in use and is gone is an error, so it is never taken for an occasion without wishes. */
function tab(event, make) {
  const book = SpreadsheetApp.getActive(), title = titleOf(event), props = PropertiesService.getScriptProperties(), known = props.getProperty('tab ' + event);
  let s = known && book.getSheets().find(function (t) { return String(t.getSheetId()) === known; }) || book.getSheetByName(title);
  if (!s && event === FIRST) { s = book.getSheetByName(FIRST_TAB); if (s) s.setName(title); }
  if (!s) {
    if (known) throw new Error(GONE);
    if (!make) return null;
    s = book.insertSheet(title, 0);
    s.appendRow(HEAD);
    s.setFrozenRows(1);
    s.getRange('A1:H1').setFontWeight('bold');
    s.setColumnWidth(4, 420);
  }
  if (String(s.getSheetId()) !== known) props.setProperty('tab ' + event, String(s.getSheetId()));
  return s;
}
function failed(x) { return send({ ok: false, why: x && x.message === GONE ? 'tab' : 'error' }); }

/* Run this from the editor only after deleting an occasion's tab on purpose. The occasion then starts again with an empty tab. */
function forgetDeletedTabs() {
  const props = PropertiesService.getScriptProperties(), all = props.getProperties(), ids = SpreadsheetApp.getActive().getSheets().map(function (t) { return String(t.getSheetId()); });
  Object.keys(all).forEach(function (k) { if (k.indexOf('tab ') === 0 && ids.indexOf(all[k]) < 0) props.deleteProperty(k); });
}

function doGet(e) {
  try {
    const event = eventOf(e && e.parameter && e.parameter.event);
    if (!event) return send({ ok: false, why: 'event' });
    const cache = CacheService.getScriptCache(), kept = cache.get('list ' + event);
    if (kept) return send(kept);
    const s = tab(event), last = s ? s.getLastRow() : 0, from = Math.max(2, last - MOST + 1);
    const rows = last < 2 ? [] : s.getRange(from, 1, last - from + 1, 7).getValues();
    const wishes = rows.map(function (r, i) {
      return { id: String(r[4] || 'row-' + (from + i)), at: r[0] instanceof Date ? r[0].getTime() : 0, from: String(r[1]), to: String(r[2]), text: String(r[3]), can: !!r[5], hearts: Number(r[6]) || 0 };
    }).filter(function (w) { return w.from && w.text; }).reverse();
    const out = JSON.stringify({ ok: true, event: event, wishes: wishes });
    try { cache.put('list ' + event, out, 20); } catch (e) {}      // too long to keep: read the sheet each time
    return send(out);
  } catch (e) { return failed(e); }
}

function doPost(e) {
  let w;
  try { w = JSON.parse(e.postData.contents); } catch (x) { return send({ ok: false, why: 'bad' }); }
  if (!w || typeof w !== 'object') return send({ ok: false, why: 'bad' });
  let event, now;
  try { event = eventOf(w.event); now = event && occasions()[event]; } catch (x) { return send({ ok: false, why: 'error' }); }
  if (!event) return send({ ok: false, why: 'event' });
  if (w.action === 'delete') return remove(event, String(w.id || ''), String(w.key || ''));
  if (!now.on) return send({ ok: false, why: 'closed' });
  if (w.action === 'heart') return heart(event, String(w.id || ''), String(w.key || ''), w.on === true);
  if (now.end && Date.now() > now.end) return send({ ok: false, why: 'closed' });
  const id = String(w.id || ''), key = /^[0-9a-f]{48}$/.test(w.key) ? w.key : '', from = clean(w.from), to = clean(w.to), text = clean(w.text);
  const wrong = !/^[0-9a-f][0-9a-f-]{15,63}$/.test(id) || !from || !text || from.length > 30 || to.length > 30 || text.length > 240 || [from, to, text].some(contact);
  if (wrong) return send({ ok: false, why: 'bad' });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return send({ ok: false, why: 'busy' });
  try {
    const cache = CacheService.getScriptCache(), s = tab(event, true), last = s.getLastRow();
    // the same wish sent twice, after a weak signal, is saved once
    if (last > 1) {
      const first = Math.max(2, last - 299), at = s.getRange(first, 5, last - first + 1, 1).getValues().map(function (r) { return String(r[0]); }).indexOf(id);
      if (at >= 0) { const r = s.getRange(first + at, 1, 1, 7).getValues()[0]; return send({ ok: true, event: event, wish: { id: id, at: new Date(r[0]).getTime(), from: String(r[1]), to: String(r[2]), text: String(r[3]), can: !!r[5], hearts: Number(r[6]) || 0 } }); }
    }
    if (!room(cache, 'hour', 3600, PER_HOUR) || !room(cache, 'minute', 60, PER_MINUTE)) return send({ ok: false, why: 'busy' });

    const at = new Date();
    // the leading ' keeps every cell as plain text, so a wish can never run as a formula
    s.appendRow([at, "'" + from, to ? "'" + to : '', "'" + text, "'" + id, key ? "'" + key : '']);
    SpreadsheetApp.flush();
    cache.remove('list ' + event);
    return send({ ok: true, event: event, wish: { id: id, at: at.getTime(), from: from, to: to, text: text, can: !!key, hearts: 0 } });
  } catch (x) { return failed(x); }
  finally { lock.releaseLock(); }
}

/* Deletes one wish, and only for the phone that holds its key */
function remove(event, id, key) {
  if (!id || !/^[0-9a-f]{48}$/.test(key)) return send({ ok: false, why: 'key' });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return send({ ok: false, why: 'busy' });
  try {
    const s = tab(event), last = s ? s.getLastRow() : 0;
    const rows = last < 2 ? [] : s.getRange(2, 5, last - 1, 2).getValues();
    const at = rows.findIndex(function (r) { return String(r[0]) === id; });
    if (at >= 0) {
      if (String(rows[at][1]) !== key) return send({ ok: false, why: 'key' });
      s.deleteRow(at + 2);
      SpreadsheetApp.flush();
      CacheService.getScriptCache().remove('list ' + event);
    }
    return send({ ok: true, event: event });                          // already gone counts as deleted
  } catch (x) { return failed(x); }
  finally { lock.releaseLock(); }
}

/* Adds or takes back one heart. Each phone uses its own random key for each wish, so asking twice counts once. */
function heart(event, id, key, on) {
  if (!id || !/^[0-9a-f]{12}$/.test(key)) return send({ ok: false, why: 'bad' });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return send({ ok: false, why: 'busy' });
  try {
    const cache = CacheService.getScriptCache();
    const s = tab(event), last = s ? s.getLastRow() : 0;
    const ids = last < 2 ? [] : s.getRange(2, 5, last - 1, 1).getValues();
    const at = ids.findIndex(function (r) { return String(r[0]) === id; });
    if (at < 0) return send({ ok: false, why: 'gone' });
    if (!room(cache, 'heart ' + id, 60, HEARTS_PER_WISH) || !room(cache, 'hearts', 60, HEARTS_PER_MINUTE)) return send({ ok: false, why: 'busy' });
    const cells = s.getRange(at + 2, 7, 1, 2), had = String(cells.getValues()[0][1]).split(' ').filter(String);
    const keys = had.filter(function (k) { return k !== key; });
    if (on) { if (keys.length >= MOST_HEARTS) return send({ ok: false, why: 'busy' }); keys.push(key); }
    if (keys.length !== had.length) {
      cells.setValues([[keys.length || '', keys.length ? "'" + keys.join(' ') : '']]);
      SpreadsheetApp.flush();
      cache.remove('list ' + event);
    }
    return send({ ok: true, event: event, hearts: keys.length });
  } catch (x) { return failed(x); }
  finally { lock.releaseLock(); }
}

/* Counts one more in this minute or hour, or answers false when there have been too many */
function room(cache, what, seconds, most) {
  const slot = what + ' ' + Math.floor(Date.now() / 1000 / seconds), n = Number(cache.get(slot) || 0);
  if (n >= most) return false;
  cache.put(slot, String(n + 1), seconds * 2);
  return true;
}
/* Takes out control characters and hidden ones, which can turn text around or hide a number. Joined letters and emoji keep theirs. */
function clean(s) { return typeof s !== 'string' ? '' : s.replace(/[\p{Cc}\p{Cf}]/gu, function (c) { return c === '\n' || c === '\u200d' || c === '\u200c' ? c : ' '; }).trim(); }
/* Phone numbers, email addresses and links, also when they are spelled out or split up. The same rule is in js/wishes.js of the site. */
const DIGIT = '(?:zero|one|two|three|four|five|six|seven|eight|nine)';
const REACH = [/(?:\d[\s().-]*){8,}/, /(?:\d[\s()./\\|_*+~-]*){10,}/, new RegExp('(?:\\b' + DIGIT + '\\b[\\s,.-]*){7,}', 'i'),
  /[^\s@]+@[^\s@]+\.[a-z]{2,}/i, /\S\s*[([]\s*at\s*[)\]]\s*\S/i, /https?:|www\./i, /[a-z0-9-]\.(?:com|org|net|info|xyz)\b/i, /[a-z0-9-]\.(?:me|in|co|io|ly|gl|gg|be|app|link)\/\w/i];
const plain = s => s.normalize('NFKC').replace(/\p{Nd}/gu, c => { let n = 0, p = c.codePointAt(0); while (n < 9 && /\p{Nd}/u.test(String.fromCodePoint(p - 1))) { p--; n++; } return n; });
function contact(s) { const t = plain(s); return REACH.some(r => r.test(t)); }
function send(o) { return ContentService.createTextOutput(typeof o === 'string' ? o : JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
