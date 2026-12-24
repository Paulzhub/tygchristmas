/* Reading and adding wishes. A wish is { id, from, to, text, at }; an empty `to` means everyone.
   On localhost with no id set, wishes are kept in this browser so the site can be tried out. */
{
const API = 'https://www.wixapis.com', { wixClientId: ID, collection } = window.TYG;
const KEEP = 'tyg-wishes', TOKEN = 'tyg-visitor';
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const trial = !ID && ['localhost', '127.0.0.1'].includes(location.hostname);

async function send(path, body, token) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 15000);
  try {
    const r = await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token && { Authorization: token }) }, body: JSON.stringify(body), signal: stop.signal });
    if (!r.ok) throw Object.assign(new Error('Wix answered ' + r.status), { status: r.status });
    return await r.json();
  } finally { clearTimeout(t); }
}
let session = get(TOKEN);
async function token() {
  if (session?.id === ID && session.until > Date.now() + 60000) return session.key;
  const ask = body => send('/oauth2/token', { clientId: ID, ...body });
  let r = null;
  if (session?.id === ID && session.again) r = await ask({ grantType: 'refresh_token', refreshToken: session.again }).catch(() => null);
  r ??= await ask({ grantType: 'anonymous' });
  session = { id: ID, key: r.access_token, again: r.refresh_token, until: Date.now() + r.expires_in * 1000 };
  set(TOKEN, session);
  return session.key;
}
async function call(path, body) {
  try { return await send(path, body, await token()); }
  catch (e) {
    if (e.status !== 401) throw e;
    session = null;                                    // the visitor pass was refused: get a new one, once
    return send(path, body, await token());
  }
}
const tidy = d => ({ id: String(d._id), from: String(d.from ?? ''), to: String(d.to ?? ''), text: String(d.text ?? ''), at: +new Date(d._createdDate?.$date ?? d._createdDate ?? 0) });

window.Store = {
  open: !!ID || trial,
  saved: () => get(KEEP) || [],
  /* Newest first, up to 1,000 */
  async list() {
    if (trial) return this.saved();
    if (!ID) return [];
    const all = []; let cursor = null;
    do {
      const query = cursor ? { cursorPaging: { limit: 100, cursor } } : { sort: [{ fieldName: '_createdDate', order: 'DESC' }], cursorPaging: { limit: 100 } };
      const r = await call('/wix-data/v2/items/query', { dataCollectionId: collection, query });
      all.push(...(r.dataItems || []).map(d => tidy(d.data)));
      cursor = r.pagingMetadata?.cursors?.next;
    } while (cursor && all.length < 1000);
    set(KEEP, all);                                    // so the wishes can still be read offline
    return all;
  },
  async add({ from, to, text }) {
    if (trial) {
      const w = { id: crypto.randomUUID(), from, to, text, at: Date.now() };
      set(KEEP, [w, ...this.saved()]); return w;
    }
    const r = await call('/wix-data/v2/items', { dataCollectionId: collection, dataItem: { data: { from, to, text } } });
    if (!r.dataItem?.data) throw new Error('The wish was not saved');
    return tidy(r.dataItem.data);
  },
};
}
