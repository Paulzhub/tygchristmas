/* Keeps the site's own files on the phone so it opens offline. Wishes are never stored here.
   The site opens from these files at once, whatever the signal. A new version is fetched quietly while it is open and shows on
   the visit after. That only happens when the number below changes, so raise it with every change to the site. */
const VERSION = 8;
importScripts('js/now.js?' + VERSION);                 // the list of occasions; the number keeps an old copy of the list from being used
const CACHE = 'tyg-' + VERSION, OWN = OCCASIONS.map(o => o.at);
/* What is kept from the start: the TYG page and the newest occasion with every script and style their index.html asks for, and these.
   A past occasion is kept on the phone when someone opens it. */
const PAGES = ['./', OCCASIONS.reduce((a, b) => b.day > a.day ? b : a).at];
const FILES = ['fonts/hind-400.woff2', 'fonts/hind-500.woff2', 'fonts/hind-600.woff2', 'fonts/marcellus-400.woff2'];
const asked = (page, html) => [...html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)="([^":]+\.(?:js|css))"/g)].map(m => new URL(m[1], new URL(page, self.registration.scope)).href);
/* 'no-cache' asks whether a file has changed, so one that has not is not downloaded again.
   Files that arrived stay, so if the signal goes, the next visit carries on from there. */
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  const keep = async f => {
    const kept = await c.match(f); if (kept) return kept;
    const r = await fetch(f, { cache: 'no-cache' });
    if (!r.ok) throw new Error(f + ' answered ' + r.status);
    await c.put(f, r.clone()); return r;
  };
  const lists = await Promise.all(PAGES.map(async p => asked(p, await (await keep(p)).text())));
  await Promise.all([...new Set(lists.flat())].concat(FILES).map(keep));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tyg-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), home = self.registration.scope;
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(home)) return;
  if (u.pathname.endsWith('/manifest.webmanifest')) return;   // the app icon and loading colour change with the occasion, so always ask for the latest
  let key = e.request;
  if (e.request.mode === 'navigate') {
    const at = (u.origin + u.pathname).slice(home.length).replace(/index\.html$/, '');
    if (at && !OWN.includes(at)) return;                 // not one of the site's pages
    key = at || './';
  }
  e.respondWith((async () => {
    const c = await caches.open(CACHE), kept = await c.match(key, { ignoreSearch: true });
    if (kept) return kept;
    const r = await fetch(u.href, { cache: 'no-cache' });
    if (r.ok) e.waitUntil(c.put(key, r.clone()).catch(() => {}));
    return r;
  })());
});
