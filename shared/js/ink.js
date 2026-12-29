/* Saving or sharing a name written in gold dust. The picture is drawn here on the phone and is never uploaded. */
{
const $ = id => document.getElementById(id), W = 1080, H = 1350, NAME = window.SITE.file + '-name.png', LOOK = window.LOOK;
let strokes = [], pen = null, file = null, making = null, timer;
const seeded = n => () => (n = n * 16807 % 2147483647) / 2147483647;

function sprite(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, inner); r.addColorStop(.3, outer); r.addColorStop(1, outer.replace(/[\d.]+\)$/, '0)'));
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c;
}
/* The background of a picture: soft lights and stars. Leaves the canvas adding light. */
function backdrop(g, W, H, rnd) {
  const bg = g.createRadialGradient(W / 2, H * .44, 60, W / 2, H * .44, H * .72);
  bg.addColorStop(0, LOOK.ink[0]); bg.addColorStop(.55, LOOK.ink[1]); bg.addColorStop(1, LOOK.ink[2]);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'lighter';
  const soft = sprite('rgba(255,195,130,.5)', 'rgba(250,165,85,.4)'), star = sprite('rgba(255,255,255,.9)', 'rgba(230,235,255,.45)');
  for (let i = 0; i < 26; i++) { const s = 60 + rnd() * 150; g.globalAlpha = .05 + rnd() * .12; g.drawImage(soft, rnd() * W - s / 2, rnd() * H - s / 2, s, s); }   // lights out of focus
  for (let i = 0; i < 190; i++) { const s = 4 + rnd() * rnd() * 16; g.globalAlpha = .2 + rnd() * .5; g.drawImage(star, rnd() * W, rnd() * H, s, s); }
}
function picture() {
  const c = document.createElement('canvas'), g = c.getContext('2d'), rnd = seeded(41);
  c.width = W; c.height = H;
  backdrop(g, W, H, rnd);
  const all = strokes.flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const k = Math.min((W - 220) / Math.max(40, x1 - x0), (H - 560) / Math.max(40, y1 - y0), 6);
  const at = p => [W / 2 + (p[0] - (x0 + x1) / 2) * k, H * .45 + (p[1] - (y0 + y1) / 2) * k];
  const glow = sprite('rgba(255,160,75,.5)', 'rgba(220,105,45,.22)'), dust = [sprite('rgba(255,250,240,1)', 'rgba(255,190,125,.6)'), sprite('rgba(255,222,180,1)', 'rgba(235,150,75,.6)')];
  const dot = (x, y) => {
    g.globalAlpha = .10; g.drawImage(glow, x - 48, y - 48, 96, 96);
    for (let j = 0; j < 7; j++) {
      const a = rnd() * 6.2832, q = rnd() * rnd() * 26, s = 4 + rnd() ** 3 * 17;
      g.globalAlpha = .45 + rnd() * .55; g.drawImage(dust[j & 1], x + Math.cos(a) * q - s / 2, y + Math.sin(a) * q - s / 2, s, s);
    }
  };
  for (const s of strokes) {
    let [x, y] = at(s[0]), left = 0; dot(x, y);
    for (const p of s.slice(1)) {                      // dust at even steps along the line
      const [bx, by] = at(p), d = Math.hypot(bx - x, by - y); let u = 6 - left;
      for (; u <= d; u += 6) dot(x + (bx - x) * u / d, y + (by - y) * u / d);
      left = d - (u - 6); x = bx; y = by;
    }
  }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.textAlign = 'center'; g.fillStyle = LOOK.card.title; g.font = '400 48px Marcellus, Georgia, serif'; g.fillText(window.SITE.title, W / 2, H - 118);
  g.fillStyle = LOOK.card.soft; g.font = '400 28px Hind, sans-serif'; g.fillText(window.SITE.closing, W / 2, H - 70);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(new File([b], NAME, { type: 'image/png' })) : no(new Error('No picture')), 'image/png'));
}
const buttons = on => { for (const id of ['wipe-ink', 'save-ink', 'share-ink']) $(id).disabled = !on; };
function clear() { strokes = []; pen = file = making = null; clearTimeout(timer); buttons(false); }
/* Made just after the finger lifts, so it is ready when Share is tapped: phones only open the share menu straight after a tap */
function ready() { return making ??= picture().then(f => file = f); }
App.hooks.ink.push((what, x, y) => {
  if (what === 'gone') return clear();
  if (what === 'down') { clearTimeout(timer); file = making = null; pen = []; strokes.push(pen); buttons(true); }
  else if (what === 'move') { const l = pen?.at(-1); if (pen && (!l || Math.hypot(x - l[0], y - l[1]) > 1)) pen.push([x, y]); }
  else if (what === 'up') { strokes = strokes.filter(s => s.length); if (strokes.length) timer = setTimeout(() => ready().catch(() => {}), 350); }
});
App.hooks.mode.push(m => { if (m === 'write') clear(); });

function save(f) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  App.cheer('Your picture is saved', 'Look in your downloads', 3500);
}
async function share(f) {
  if (!navigator.canShare?.({ files: [f] })) return save(f);
  try { await navigator.share({ files: [f] }); }
  catch (e) { if (e.name !== 'AbortError') save(f); }  // closing the share menu is not a failure
}
App.picture = { backdrop, seeded, save, share };
const failed = () => App.cheer('The picture was not made', 'Please try again', 3500);
$('save-ink').onclick = async () => { if (strokes.length) try { save(file || await ready()); } catch (e) { failed(); } };
$('share-ink').onclick = async () => {
  if (!strokes.length) return;
  let f; try { f = file || await ready(); } catch (e) { return failed(); }
  share(f);
};
}
