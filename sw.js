/* Keeps the site's own files on the phone so it opens offline. Wishes are never stored here.
   Pages and scripts come from the network first, so an update shows on the next visit. */
const CACHE = 'tyg-christmas-6';
const FILES = ['./', 'css/site.css', 'js/theme.js', 'js/config.js', 'js/store.js', 'js/nativity.js', 'js/scene.js', 'js/app.js', 'js/tree-touch.js', 'js/wishes.js', 'js/ink.js', 'js/goals.js', 'js/card.js', 'js/candle.js', 'js/lanterns.js', 'js/install.js', 'js/tour.js',
  'vendor/gsap.min.js', 'vendor/three.min.js', 'fonts/hind-400.woff2', 'fonts/hind-500.woff2', 'fonts/hind-600.woff2', 'fonts/marcellus-400.woff2',
  'manifest.webmanifest', 'icons/icon-192.png', 'art/nativity.webp', 'art/nativity-order.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tyg-christmas-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const page = e.request.mode === 'navigate', key = page ? './' : e.request;
  const kept = () => caches.match(key, { ignoreSearch: true });
  if (/\/(vendor|fonts|icons|art)\//.test(u.pathname)) { e.respondWith(kept().then(r => r || fetch(e.request))); return; }
  e.respondWith((async () => {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 4000);   // a weak signal should not hold the page up
    try {
      const r = await fetch(u.href, { signal: stop.signal, cache: 'no-cache' });
      if (r.ok) { const c = await caches.open(CACHE); await c.put(key, r.clone()); }
      return r;
    } catch (err) { return (await kept()) || Response.error(); }
    finally { clearTimeout(t); }
  })());
});
