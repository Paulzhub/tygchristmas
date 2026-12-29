/* Opens every page on simulated phones and uses it. Run: npm test --prefix tests, or node tests/site.js [part of a check's name]
   It also makes an occasion with tools/new-occasion.js in a copy of the site, uses it, and turns it into a memory with tools/freeze.js. */
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), COPY = fs.mkdtempSync(path.join(os.tmpdir(), 'site-')), wait = ms => new Promise(r => setTimeout(r, ms));
for (const f of fs.readdirSync(ROOT)) if (!['.git', 'tests'].includes(f)) fs.cpSync(path.join(ROOT, f), path.join(COPY, f), { recursive: true });
const NEW = 'easter-2031', tool = (...a) => execFileSync('node', [path.join(COPY, 'tools', a[0]), ...a.slice(1)]);
const edit = (f, a, b) => { const p = path.join(COPY, f), s = fs.readFileSync(p, 'utf8'); assert(s.includes(a), f + ' has ' + a); fs.writeFileSync(p, s.replace(a, b)); };
const BETWEEN = '2027-02-10T10:00+05:30', NEW_YEAR = '2026-12-31T10:00+05:30', EASTER = '2031-04-13T10:00+05:30', LATER = '2031-05-10T10:00+05:30';
const go = async (p, name) => { await p.evaluate(n => App.open(n), name); await p.waitForFunction(n => App.view === n && !document.getElementById(n).inert, name); await wait(1800); };
const until = async (yes, what) => { for (const end = Date.now() + 60000; !await yes(); await wait(300)) assert(Date.now() < end, 'waited in vain: ' + what); };
const text = (p, s) => p.locator(s).first().textContent();

/* Leave a wish, read it, find it, love another, and delete it again */
async function wishes(p, { one, event }) {
  await go(p, 'wish');
  await p.click('#send'); assert.match(await text(p, '#from-err'), /\S/, 'an empty form says what is missing');
  await p.fill('#from', 'Ann'); await p.fill('#to', 'Lal'); await p.fill('#text', 'Call me on 9876543210'); await p.click('#send');
  assert.match(await text(p, '#text-err'), /phone number/, 'a phone number is stopped');
  await p.fill('#text', 'We miss you.'); await p.click('#send');
  await p.waitForFunction(() => App.wishes.all().some(w => w.from === 'Ann'), null, { timeout: 15000 });
  const w = p.sent.at(-1); assert.deepEqual([w.event, w.from, w.to], [event, 'Ann', 'Lal']);
  await wait(4500); await go(p, 'wishes');
  assert((await text(p, '#deck')).includes('We miss you.'), 'the new one can be read');
  assert.match(await text(p, '#count'), new RegExp('^8 ' + one));
  await p.fill('#q', 'Lal'); await wait(700); assert.match(await text(p, '#tell'), /\d/, 'the search answers');
  await p.fill('#q', ''); await wait(500);
  await p.locator(`[aria-label="Delete my ${one}"]`).first().evaluate(b => b.click()); await p.click('#del-yes');
  await p.waitForFunction(() => !App.wishes.all().some(w => w.from === 'Ann')); assert.equal(p.sent.at(-1).action, 'delete');
}
/* Every page of the site opens, and the scene is drawn */
async function round(p) {
  assert(await p.evaluate(() => !!App.scene), 'the scene is on');
  for (const v of ['wishes', 'lanterns', 'home']) await go(p, v);
  const b = p.locator('#theme'), was = await p.evaluate(() => document.documentElement.dataset.theme); await b.click(); await wait(2500);
  assert.notEqual(await p.evaluate(() => document.documentElement.dataset.theme), was, 'the theme changes');
}
const memories = async p => { await go(p, 'memories'); await wait(500); return p.$$eval('#memories .mem', a => a.map(x => [x.getAttribute('href'), x.querySelector('b').textContent, x.querySelector('small').textContent, x.querySelector('img').naturalWidth > 0])); };

const checks = {
  'the app icon follows the occasion': async s => {
    const app = date => { tool('preview.js', date); const m = JSON.parse(fs.readFileSync(path.join(COPY, 'manifest.webmanifest'), 'utf8')); return [m.icons.map(i => i.src.replace('icons/', '')).join(' '), m.background_color, m.theme_color]; };
    const is = (name, colour) => [`${name}-192.png ${name}-512.png ${name}-maskable-512.png`, colour, colour];
    assert.deepEqual(app('2027-01-02T23:59+05:30'), is('new-year-red', '#14060d'), 'New Year, to its last minute');
    assert.deepEqual(app('2027-01-03T00:01+05:30'), is('tyg', '#050b18'), 'the TYG page after it');
    assert.deepEqual(app(EASTER), is(NEW, '#050b18'), 'an occasion made with the tool');
    /* a phone that keeps the site offline still gets the change */
    const p = await s.open('', { date: BETWEEN, offline: true }), ask = () => p.evaluate(async () => (await (await fetch('manifest.webmanifest')).json()).icons[0].src);
    await until(() => p.evaluate(() => !!navigator.serviceWorker.controller), 'the offline copy is made');
    assert.equal(await ask(), `icons/${NEW}-192.png`); app(BETWEEN); assert.equal(await ask(), 'icons/tyg-192.png'); return p;
  },
  ...Object.fromEntries(['dark', 'light', 'still'].flatMap(look => [
    [`TYG page, ${look}`, async s => { const p = await s.open('', { date: BETWEEN, look }); assert.equal(new URL(p.url()).pathname, '/tygchristmas/'); await round(p); await wishes(p, { one: 'message', event: 'friends-2027' }); return p; }],
    [`New Year, ${look}`, async s => { const p = await s.open('', { date: NEW_YEAR, look }); assert(p.url().endsWith('/new-year-2027/'), 'the home page opens the occasion'); await round(p); await wishes(p, { one: 'wish', event: 'new-year-2027' }); return p; }],
    [`Christmas memory, ${look}`, async s => { const p = await s.open('christmas-2026/', { date: BETWEEN, look }); assert(await p.evaluate(() => !!App.scene)); await go(p, 'wishes'); assert((await text(p, '#deck')).includes('Thinking of you')); return p; }],
    [`new occasion, ${look}`, async s => { const p = await s.open('', { date: EASTER, look }); assert(p.url().endsWith(`/${NEW}/`), 'the home page opens the occasion'); await until(async () => /7 of 9 wishes/.test(await text(p, '#goal-n')), 'the shared goal counts'); await round(p); await wishes(p, { one: 'wish', event: NEW }); return p; }],
  ])),
  'memories follow the list': async s => {
    const p = await s.open('', { date: LATER });
    assert.deepEqual(await memories(p), [[NEW + '/', 'Easter 2031', '13 April 2031', true], ['new-year-2027/', 'New Year 2027', '1 January 2027', true], ['christmas-2026/', 'Christmas 2026', '25 December 2026', true]]);
    const q = await s.open('', { date: EASTER }); assert.deepEqual((await memories(q)).map(x => x[0]), ['../new-year-2027/', '../christmas-2026/']);
    const n = await s.open('', { date: BETWEEN }); assert.deepEqual((await memories(n)).map(x => x[1]), ['New Year 2027', 'Christmas 2026'], 'an occasion to come is not shown');
    p.errors.push(...q.errors, ...n.errors); return p;
  },
  'walkthrough on the first visit': async s => {
    const p = await s.open('', { date: BETWEEN, tour: true }); await p.waitForFunction(() => App.touring, null, { timeout: 20000 });
    for (let i = 0; i < 9 && !/^Now leave/.test(await text(p, '#tour-title')); i++) { await p.click('#tour-next'); await wait(900); }
    assert.equal(await text(p, '#tour-title'), 'Now leave a message'); await p.click('#leave'); await p.waitForFunction(() => App.view === 'wish'); return p;
  },
  'close-up, finger writing and pictures': async s => {
    const p = await s.open(NEW + '/', { date: EASTER });
    await p.evaluate(() => App.setMode('zoom')); await wait(1500); assert(await p.evaluate(() => document.body.classList.contains('free'))); await p.click('#close'); await wait(1200);
    await p.click('#write'); await wait(900); await p.mouse.move(100, 400); await p.mouse.down(); await p.mouse.move(200, 450, { steps: 5 }); await p.mouse.up(); await wait(2500); assert(await p.isEnabled('#save-ink'), 'the writing can be saved'); await p.click('#close'); await wait(1200);
    await p.click('#fireworks'); assert.equal(await p.getAttribute('#fireworks', 'aria-pressed'), 'true');
    await go(p, 'wishes'); await p.locator('#deck button', { hasText: 'Share' }).first().evaluate(b => b.click()); await p.waitForFunction(() => document.getElementById('pic').open && !document.getElementById('pic-share').disabled, null, { timeout: 20000 }); return p;
  },
  'golden lantern': async s => { const p = await s.open('', { date: BETWEEN }); await p.evaluate(() => App.run('secret')); await p.waitForFunction(() => document.getElementById('gold').open); assert.match(await text(p, '#gold-text'), /every day of the year/); return p; },
  'computer screen': async s => { const p = await s.open('', { date: BETWEEN, desk: true }); await round(p); return p; },
  'opens offline': async s => {
    const p = await s.open('', { date: BETWEEN, offline: true });
    await until(() => p.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.state === 'activated' && !!navigator.serviceWorker.controller), 'the offline copy is made');
    const kept = await p.evaluate(async () => (await (await caches.open((await caches.keys())[0])).keys()).map(r => new URL(r.url).pathname.replace('/tygchristmas/', '')));
    for (const f of ['', 'js/now.js', 'shared/js/scene.js', 'shared/css/site.css', 'vendor/three.min.js', NEW + '/', NEW + '/js/config.js']) assert(kept.includes(f), 'kept: ' + (f || 'the home page'));
    assert(!kept.some(f => f.startsWith('christmas-2026/')), 'past occasions are not downloaded unasked');
    await p.context().setOffline(true); await p.reload(); await s.ready(p); assert(await p.evaluate(() => !!App.scene));
    await p.goto(s.base + NEW + '/'); await s.ready(p); assert(await p.evaluate(() => !!App.scene), 'the newest occasion opens offline'); p.errors = []; return p;
  },
  'the scene is really drawn': async s => {
    const p = await s.open('', { date: BETWEEN, draw: true });
    const colours = await p.evaluate(() => {
      App.scene.render(.016); const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 78; c.height = 169; g.drawImage(document.getElementById('gl'), 0, 0, 78, 169);
      const d = g.getImageData(0, 0, 78, 169).data, all = new Set(); for (let i = 0; i < d.length; i += 4) all.add(d[i] >> 3 << 10 | d[i + 1] >> 3 << 5 | d[i + 2] >> 3); return all.size;
    });
    assert(colours > 100, `the picture has ${colours} colours`); return p;
  },
  'an occasion that is over, with its own copy': async s => {
    tool('freeze.js', NEW); fs.rmSync(path.join(COPY, 'shared'), { recursive: true });   // it must not need shared/ any more
    const p = await s.open(NEW + '/', { date: LATER }); assert(await p.evaluate(() => !!App.scene && App.over)); assert.equal(await text(p, '#sub'), 'A memory from April 2031');
    assert(!await p.isVisible('#leave') && await p.isVisible('#back'), 'it takes no new wishes'); await go(p, 'wishes'); assert((await text(p, '#deck')).includes('Thinking of you')); return p;
  },
};

(async () => {
  tool('new-occasion.js', NEW, 'Easter 2031', '2031-04-13');
  for (const f of ['cover.jpg', 'share.jpg']) fs.copyFileSync(path.join(COPY, 'new-year-2027', f), path.join(COPY, NEW, f));
  for (const f of ['192', '512', 'maskable-512', 'apple-touch']) fs.copyFileSync(path.join(COPY, `icons/tyg-${f}.png`), path.join(COPY, `icons/${NEW}-${f}.png`));
  edit('js/now.js', 'OCCASIONS = [\n', `OCCASIONS = [\n  { at: '${NEW}/', name: 'Easter 2031', from: '2031-04-01', day: '2031-04-13' },\n`);
  const s = await require('./phone')(COPY), names = Object.keys(checks).filter(n => !process.argv[2] || n.includes(process.argv[2])), LAST = ['the scene is really drawn', 'an occasion that is over, with its own copy']; let bad = 0;
  const run = async name => {
    let p; try { p = await checks[name](s); assert.deepEqual(p.errors, []); console.log('ok  ', name); } catch (e) { bad++; console.log('FAIL', name, '\n    ', (e.message || String(e)).split('\n').slice(0, 14).join('\n     ')); }
    await p?.context().close();
  };
  const list = names.filter(n => !LAST.includes(n));   // several at a time; drawing needs the whole computer, and the last one changes the copy, so they wait for the others
  await Promise.all(Array.from({ length: Math.max(1, Math.min(4, os.availableParallelism())) }, async () => { while (list.length) await run(list.shift()); }));
  for (const n of LAST) if (names.includes(n)) await run(n);
  await s.close(); fs.rmSync(COPY, { recursive: true }); console.log(bad ? `${bad} failed` : 'Everything passed'); process.exit(bad ? 1 : 0);
})();
