/* Reading and adding wishes. A wish is { id, from, to, text, at }; an empty `to` means everyone.
   They live in a Google Sheet, reached through the script in google-sheet/Code.gs.
   On localhost with no address set, they are kept in this browser so the site can be tried out. */
{
const URL_ = window.TYG.sheetUrl, KEEP = 'tyg-wishes';
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const trial = !URL_ && ['localhost', '127.0.0.1'].includes(location.hostname);

/* A plain-text body keeps this a simple request, which is the only kind Apps Script accepts from another site */
async function call(body) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 25000);
  try {
    const r = await fetch(URL_, { signal: stop.signal, credentials: 'omit', ...(body ? { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) } : { cache: 'no-store' }) });
    if (!r.ok) throw new Error('The sheet answered ' + r.status);
    const d = await r.json();
    if (!d.ok) throw Object.assign(new Error('The sheet refused: ' + d.why), { why: d.why });
    return d;
  } finally { clearTimeout(t); }
}
const tidy = d => ({ id: String(d.id), from: String(d.from ?? ''), to: String(d.to ?? ''), text: String(d.text ?? ''), at: +d.at || 0 });

window.Store = {
  open: !!URL_ || trial,
  saved: () => get(KEEP) || [],
  /* Newest first */
  async list() {
    if (trial) return this.saved();
    if (!URL_) return [];
    const all = (await call()).wishes.map(tidy);
    set(KEEP, all);                                    // so the wishes can still be read offline
    return all;
  },
  /* The id comes from the form, so sending the same wish again after a weak signal saves it once */
  async add({ id, from, to, text }) {
    if (trial) {
      const w = { id, from, to, text, at: Date.now() };
      set(KEEP, [w, ...this.saved()]); return w;
    }
    return tidy((await call({ id, from, to, text })).wish);
  },
};
}
