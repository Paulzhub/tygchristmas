/* A small web server for the site, and simulated phones with made-up wishes. Nothing here reaches the real Google Sheet. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const P = 'tyg-', T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const NAMES = ['Lal', 'Nei', 'Boi', 'Kim', 'Hoi', 'Lun', 'Sei'];
const some = event => NAMES.map((from, i) => ({ id: `${event}-000${i}`, from, to: i % 3 ? NAMES[(i + 4) % 7] : '', text: 'Thinking of you all today.', at: Date.parse('2026-12-25T18:00+05:30') - i * 36e5, can: false, hearts: i % 3 }));
module.exports = async root => {
  const server = http.createServer((q, r) => {
    let f = path.join(root, decodeURI(q.url.split(/[?#]/)[0]).replace('/tygchristmas', '')); if (f.endsWith('/')) f += 'index.html';
    fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': T[f.split('.').pop()] || 'text/plain' }); r.end(d || ''); });
  });
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/tygchristmas/`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  /* date: what the phone's clock says; look: dark, light or still (reduced motion); tour: show the walkthrough; offline: allow the offline copy.
     draw: really draw the scene. Without a graphics card that is very slow, so elsewhere the scene runs, and its shaders are built, but nothing is painted. */
  const open = async (url, { date, look = 'dark', tour, offline, desk, draw } = {}) => {
    const c = await browser.newContext({ viewport: desk ? { width: 1280, height: 800 } : { width: 390, height: 844 }, hasTouch: !desk, isMobile: !desk, timezoneId: 'Asia/Kolkata', reducedMotion: look === 'still' ? 'reduce' : 'no-preference', serviceWorkers: offline ? 'allow' : 'block' });
    const lists = {}, sent = [];
    await c.route(/script\.google/, r => {
      const q = r.request();
      if (q.method() !== 'POST') { const e = new URL(q.url()).searchParams.get('event'); return r.fulfill({ json: { ok: true, event: e, wishes: lists[e] ??= some(e) } }); }
      const x = JSON.parse(q.postData()), l = lists[x.event] ??= some(x.event); sent.push(x);
      if (x.action === 'delete') { lists[x.event] = l.filter(w => w.id !== x.id); return r.fulfill({ json: { ok: true, event: x.event } }); }
      if (x.action === 'heart') { const w = l.find(w => w.id === x.id); w.hearts += x.on ? 1 : -1; return r.fulfill({ json: { ok: true, event: x.event, hearts: w.hearts } }); }
      const w = { id: x.id, from: x.from, to: x.to, text: x.text, at: Date.now(), can: true, hearts: 0 }; l.unshift(w); r.fulfill({ json: { ok: true, event: x.event, wish: w } });
    });
    await c.addInitScript(([P, date, look, tour, draw]) => {
      if (!draw) for (const G of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) if (G?.prototype[k]) G.prototype[k] = () => {};
      if (!localStorage[P + 'theme']) localStorage[P + 'theme'] = look === 'light' ? 'light' : 'dark';
      localStorage[P + 'turned'] = '2027'; if (!tour) for (const e of ['friends-2027', 'new-year-2027', 'easter-2031']) localStorage[P + 'tour-' + e] = '1';
      if (date) { const R = Date, off = +(sessionStorage.off ??= new R(date) - R.now()); window.Date = class extends R { constructor(...a) { a.length ? super(...a) : super(R.now() + off); } static now() { return R.now() + off; } }; }
    }, [P, date, look, tour, draw]);
    const p = await c.newPage(); p.errors = []; p.sent = sent;
    p.on('pageerror', e => p.errors.push(e.message)); p.on('response', r => r.status() >= 400 && p.errors.push(r.status() + ' ' + r.url()));
    p.on('console', m => { if (/is off|Content Security|No scene|THREE\.WebGL(Program|Shader)/.test(m.text())) p.errors.push(m.text().slice(0, 300)); });
    await p.goto(base + url);
    await p.evaluate(() => window.gsap?.ticker.lagSmoothing(0));   // animations keep to the clock, also when the computer is slow
    await ready(p, draw ? 300000 : 60000); return p;
  };
  const ready = (p, timeout = 60000) => p.waitForFunction(() => {
    const s = document.getElementById('open-skip') || document.getElementById('crib-skip'); if (s && !s.hidden) s.onclick?.();
    return window.App && App.ready;
  }, null, { timeout, polling: 200 });
  return { open, ready, base, close: async () => { await browser.close(); server.close(); } };
};
