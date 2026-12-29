/* Reading, adding and deleting wishes. A wish is { id, from, to, text, at }; an empty `to` means everyone.
   Each occasion has its own tab in a Google Sheet, reached through the script in google-sheet/Code.gs.
   Each wish is sent with a secret key that stays on this phone and in the private sheet. Only the key can delete it.
   `can` says that the sheet holds a key for the wish; older wishes, and an older script, have none.
   `hearts` is how many people loved it, or null while the sheet runs a script from before hearts.
   On localhost with no address set, they are kept in this browser so the site can be tried out. */
{
const URL_ = window.SITE.sheetUrl, EVENT = window.SITE.event, KEEP = 'tyg-wishes-' + EVENT;
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const trial = !URL_ && ['localhost', '127.0.0.1'].includes(location.hostname);

/* A plain-text body keeps this a simple request, which is the only kind Apps Script accepts from another site */
async function call(body) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 25000);
  try {
    const r = await fetch(body ? URL_ : URL_ + '?event=' + EVENT, { signal: stop.signal, credentials: 'omit', ...(body ? { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ event: EVENT, ...body }) } : { cache: 'no-store' }) });
    if (!r.ok) throw new Error('The sheet answered ' + r.status);
    const d = await r.json();
    if (d.ok && d.event !== EVENT) throw Object.assign(new Error('The sheet is not ready for this occasion'), { why: 'event' });   // it still runs a script from before occasions
    if (!d.ok) throw Object.assign(new Error('The sheet refused: ' + d.why), { why: d.why });
    return d;
  } finally { clearTimeout(t); }
}
const tidy = d => ({ id: String(d.id), from: String(d.from ?? ''), to: String(d.to ?? ''), text: String(d.text ?? ''), at: +d.at || 0, can: d.can === true, hearts: Number.isFinite(d.hearts) ? d.hearts : null });
const own = k => Object.assign(Object.create(null), get(k));   // only what this phone kept, whatever a wish is called
const MINE = 'tyg-mine', keys = () => own(MINE);
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join('');
const LOVED = 'tyg-loved', loved = () => own(LOVED);   // wish id: { k: this phone's key for its heart, on }
const gone = new Set();                               // deleted here, in case the sheet still sends an old list

let ready = false;                                     // true once the sheet has answered for this occasion

window.Store = {
  open: !!URL_ || trial,
  saved: () => get(KEEP) || [],
  /* Newest first */
  async list() {
    if (trial) return this.saved();
    if (!URL_) return [];
    const d = await call(); ready = true;
    const all = d.wishes.map(tidy).filter(w => !gone.has(w.id));
    set(KEEP, all);                                    // so the wishes can still be read offline
    return all;
  },
  /* The id comes from the form, so sending the same wish again after a weak signal saves it once */
  async add({ id, from, to, text }) {
    const mine = keys(), key = mine[id] ??= newKey();
    set(MINE, mine);                                   // kept before sending, in case the answer gets lost on the way
    if (trial) {
      const w = { id, from, to, text, at: Date.now(), can: true, hearts: 0 };
      set(KEEP, [w, ...this.saved()]); return w;
    }
    if (!ready) await this.list();                      // never sent to a sheet that would put it with another occasion
    return tidy((await call({ id, from, to, text, key })).wish);
  },
  loved: id => !!loved()[id]?.on,
  /* Give or take back a heart. Answers with the new number of hearts. */
  async heart(id, on) {
    const l = loved(), k = l[id]?.k || newKey().slice(0, 12), was = !!l[id]?.on;
    l[id] = { k, on: was }; set(LOVED, l);              // the key is kept first, so trying again never counts twice
    let n;
    if (trial) { const all = this.saved(), w = all.find(x => x.id === id); n = w.hearts = Math.max(0, (w.hearts || 0) + on - was); set(KEEP, all); }
    else n = (await call({ action: 'heart', id, key: k, on })).hearts;
    const now = loved(); now[id] = { k, on }; set(LOVED, now);
    return n;
  },
  mine: w => w.can && !!keys()[w.id],
  async remove(id) {
    const mine = keys();
    if (!trial) await call({ action: 'delete', id, key: mine[id] || '' });
    gone.add(id); delete mine[id]; set(MINE, mine);
    set(KEEP, this.saved().filter(w => w.id !== id));
  },
};
}
