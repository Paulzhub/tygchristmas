/* Draws the app icons of an occasion, or of the TYG page, from its own scene in its own colours.
   Run: node tools/icons.js easter-2027        or: node tools/icons.js tyg
   It needs the browser of the tests: npm ci and npx playwright install chromium, both in tests/.
   A phone only looks for a new icon when its address changes. To change icons that are already live, give a new name as well:
   node tools/icons.js easter-2027 easter-2027-b        and put that name in the two icon lines of its index.html. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), what = (process.argv[2] || '').replace(/\/$/, ''), name = process.argv[3] || what, at = what === 'tyg' ? '' : what + '/';
if (!what || !/^[a-z0-9-]+$/.test(name) || !fs.existsSync(path.join(ROOT, at, 'index.html'))) throw new Error('Run it like this: node tools/icons.js easter-2027');
const list = {}; require('vm').runInNewContext(fs.readFileSync(path.join(ROOT, 'js/now.js'), 'utf8'), list);
const o = list.OCCASIONS.find(o => o.at === at), DAY = 864e5, noon = d => Date.parse(d + 'T12:00:00+05:30');
if (at && !o) throw new Error(`Add ${at} to the list in js/now.js first`);
/* a moment when the page shows: before an occasion's day, or for the TYG page a day with no occasion */
const date = o ? noon(o.from) : Math.max(...list.OCCASIONS.map(o => list.occasionEnd(o))) + DAY;
(async () => {
  const s = await require('../tests/phone')(ROOT), p = await s.open(at, { date, look: 'still', desk: true, draw: true });
  const drawn = await p.evaluate(async () => {
    await new Promise(r => setTimeout(r, 800));
    /* The cross and lanterns, with room round them. Android cuts a circle out of "maskable", so there they are smaller. */
    const draw = slot => {
      const c = document.createElement('canvas'), g = c.getContext('2d'), star = App.scene.U.uStar, was = star.value; c.width = c.height = 1024;
      App.picture.backdrop(g, 1024, 1024, App.picture.seeded(23)); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      star.value = .8; App.scene.portrait(1024, 1024, slot, k => g.drawImage(k, 0, 0, 1024, 1024)); star.value = was; return c;
    };
    const png = (from, size) => { let c = from; while (c.width > size) { const n = document.createElement('canvas'), w = Math.max(size, c.width / 2); n.width = n.height = w; const g = n.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, w); c = n; } return c.toDataURL('image/png'); };
    const full = draw({ left: 0, top: 40, width: 1024, height: 960 }), mask = draw({ left: 0, top: 130, width: 1024, height: 780 });
    return { 192: png(full, 192), 512: png(full, 512), 'apple-touch': png(full, 180), 'maskable-512': png(mask, 512) };
  });
  for (const k in drawn) fs.writeFileSync(path.join(ROOT, 'icons', `${name}-${k}.png`), Buffer.from(drawn[k].split(',')[1], 'base64'));
  await s.close(); console.log(`icons/${name}-*.png are drawn`);
})().catch(e => { console.error(e); process.exit(1); });
