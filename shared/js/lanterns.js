/* Wish lanterns: each wish rises through the night as a lit paper lantern. Tap one to read it, drag to move them along. */
{
const WORD = window.SITE.words;
const $ = id => document.getElementById(id), body = document.body, sky = $('lanterns'), near = $('near'), far = $('far'), box = $('open-lantern');
const { hooks, D, reduced } = App;
let cols = [], back = [], order = [], turn = 0, paused = false, drag = null, moved = 0, glide = 0, lift = 0, then = 0, painted = false;

/* ---------- the sky ---------- */
const ruler = document.createElement('canvas').getContext('2d');
const widest = s => { ruler.font = '100px Marcellus, serif'; return Math.max(...s.split(/\s+/).map(p => ruler.measureText(p).width)) / 100; };   // of its longest word, at 1px
const wishOf = id => App.wishes.all().find(w => w.id === id);
const flying = () => new Set(cols.flatMap(c => c.list.map(l => l.id)).filter(Boolean));
function next() {                                      // the next wish that is not already in the sky
  const up = flying();
  for (let i = 0; i < order.length; i++) { const id = order[turn++ % order.length]; if (!up.has(id)) return id; }
  return null;
}
function load(l, id) {
  const w = id && wishOf(id); l.id = w ? id : null; l.el.hidden = !w; if (!w) return;
  const who = w.to || 'Everyone', name = l.el.lastChild;
  name.lastChild.textContent = who; name.style.setProperty('--n', Math.max(13, Math.min(22, l.s * .63 / widest(who))) + 'px');
  l.el.setAttribute('aria-label', `${WORD.one[0].toUpperCase() + WORD.one.slice(1)} for ${who}, from ${w.from}`);
}
function build() {
  if (!painted) { painted = true; [[1, [44, 20]], [2, [30, 26]], [3, [66, 22]]].forEach(([s, hue]) => sky.style.setProperty('--paper' + s, `url(${window.lanternPaper(s, hue).toDataURL()})`)); }
  order = App.wishes.all().map(w => w.id); turn = 0;
  const W = innerWidth, H = innerHeight, n = Math.max(2, Math.min(6, Math.floor(W / 118))), step = W / n, size = Math.min(150, step * 1.16);
  near.replaceChildren(); cols = [];
  for (let c = 0; c < n; c++) {
    const gap = size * 1.29 + 34 + (c * 37 % 30), m = Math.ceil((H + size * 1.4) / gap) + 1, col = { x: step * (c + .5), gap, tall: gap * m, v: 23 + (c * 13 % 17), list: [] };
    for (let i = 0; i < m; i++) {
      const el = document.createElement('button'), art = document.createElement('i'), name = document.createElement('span'), s = size * (.86 + (c * 5 + i * 3) % 4 * .045);
      el.type = 'button'; el.className = 'lantern'; el.hidden = true; el.style.width = s + 'px'; el.style.setProperty('--paper', `var(--paper${(c + i * 2) % 3 + 1})`);
      name.append(Object.assign(document.createElement('small'), { textContent: 'For' }), document.createElement('b')); el.append(art, name); near.append(el);
      const l = { el, art, s, i, y: 0, id: null, p: c * 2.1 + i * 1.7 };
      el.onclick = () => { if (moved < 12) read(l.id); };
      col.list.push(l);
    }
    col.at = -H * (.10 + (c * 29 % 40) / 100);          // staggered, so they do not rise in rows
    cols.push(col);
  }
  // the first ones in are the first to be seen
  const slots = cols.flatMap((c, k) => c.list.map(l => ({ l, first: l.i + (k * 2 % n) / n }))).sort((a, b) => a.first - b.first);
  for (const { l } of slots) load(l, next());
  far.replaceChildren(); back = [];
  const rnd = App.picture.seeded(77);
  for (let i = 0; i < 26; i++) {
    const el = document.createElement('i'), s = 7 + rnd() * rnd() * 27; el.style.cssText = `width:${s}px;opacity:${.35 + s / 60};--paper:var(--paper${i % 3 + 1})`; far.append(el);
    back.push({ el, x: rnd() * W, y: rnd() * (H + 80), v: 3 + s * .28, p: i });
  }
  tell(); draw(0);
}
function tell() {
  const n = App.wishes.all().length;
  $('lan-tell').textContent = n ? 'Tap a lantern to read its ' + WORD.one : 'The sky is waiting for the first ' + WORD.one;
}
function draw(t) {
  const H = innerHeight, still = reduced();
  for (const c of cols) for (const l of c.list) {
    const from = H + l.s * .2, up = c.at + H * (still ? 1 : 0) - l.i * c.gap;             // how far this lantern has risen
    const round = Math.floor(up / c.tall), in_ = up - round * c.tall;                     // each pass through the sky can carry a new wish
    if (l.round === undefined) l.round = Math.max(0, round);
    if (round !== l.round && round >= 0) { l.round = round; load(l, next()); }
    l.y = up < 0 ? from + 40 : from - in_;
    const seen = l.y < H + 10 && l.y > -l.s * 1.4;
    if (l.el.hidden) continue;
    l.el.style.visibility = seen ? 'visible' : 'hidden';
    if (!seen) continue;
    const sway = still ? 0 : Math.sin(t * .55 + l.p) * 5;
    l.el.style.transform = `translate3d(${(c.x - l.s / 2 + sway).toFixed(2)}px,${l.y.toFixed(2)}px,0) rotate(${(still ? 0 : Math.cos(t * .55 + l.p) * 2.2).toFixed(2)}deg)`;
    l.art.style.opacity = still ? 1 : (.93 + .07 * Math.sin(t * 3.1 + l.p * 5) * Math.sin(t * 1.9 + l.p)).toFixed(3);
  }
  for (const b of back) b.el.style.transform = `translate3d(${(b.x + (still ? 0 : Math.sin(t * .3 + b.p) * 6)).toFixed(1)}px,${b.y.toFixed(1)}px,0)`;
}
let clock = 0;
hooks.frame.push(t => {
  const dt = Math.min(.05, t - then); then = t;
  if (App.view !== 'lanterns' || !cols.length) return;
  const run = paused || near.querySelector('.lantern:focus-visible') || reduced() || box.open || $('pic').open ? 0 : 1;
  clock += dt * run; lift *= Math.exp(-dt * 1.1); glide *= Math.exp(-dt * 2.6);
  if (drag) glide = 0;
  for (const c of cols) c.at = Math.max(-innerHeight * .6, c.at + (c.v + lift * 520) * dt * run + glide * dt);
  for (const b of back) { b.y -= b.v * dt * run; if (b.y < -50) b.y += innerHeight + 90; }
  draw(clock);
});

/* ---------- reading one ---------- */
function read(id) {
  const w = wishOf(id); if (!w) return;
  box.firstElementChild.replaceChildren(App.wishes.card(w)); box.showModal(); box.scrollTop = 0; App.chime(2); App.chime(5, .14);
  gsap.fromTo(box, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: D(.6), ease: 'power3.out', clearProps: 'transform,opacity' });
}

/* ---------- dragging and the wheel ---------- */
sky.addEventListener('pointerdown', e => { if (e.target.closest('#lan-bar')) return; drag = { id: e.pointerId, y: e.clientY, t: e.timeStamp, v: 0 }; moved = 0; });
addEventListener('pointermove', e => {
  if (drag?.id !== e.pointerId) return;
  const d = drag.y - e.clientY; moved += Math.abs(d);
  drag.v = drag.v * .6 + d / Math.max(4, e.timeStamp - drag.t) * 400; drag.y = e.clientY; drag.t = e.timeStamp;
  for (const c of cols) c.at += d;
});
const drop = e => { if (drag?.id !== e.pointerId) return; glide = !reduced() && e.timeStamp - drag.t < 90 ? Math.max(-1400, Math.min(1400, drag.v)) : 0; drag = null; };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
sky.addEventListener('wheel', e => { for (const c of cols) c.at += e.deltaY; }, { passive: true });
near.addEventListener('click', e => { if (!e.detail) moved = 0; }, true);              // a keyboard press is never a drag

/* ---------- buttons, and coming and going ---------- */
$('lan-stop').onclick = () => { paused = !paused; $('lan-stop').textContent = paused ? 'Play' : 'Pause'; };
$('lan-wish').onclick = () => App.open('wish', $('lan-wish'));
hooks.open.push(name => {
  const here = name === 'lanterns', U = App.scene?.U;
  body.classList.toggle('sky', here);
  if (U) gsap.to(U.uNight, { value: here || document.documentElement.dataset.theme !== 'light' ? 1 : 0, duration: D(1), overwrite: 'auto' });
  if (!here) return;
  paused = false; $('lan-stop').textContent = 'Pause'; $('lan-stop').hidden = reduced(); glide = 0; lift = 1; build();
});
hooks.count.push(() => {                               // wishes that arrive or go while the lanterns are up
  if (App.view !== 'lanterns' || !cols.length) return;
  const now = App.wishes.all().map(w => w.id), old = new Set(order), fresh = now.filter(id => !old.has(id));
  if (!fresh.length && now.length === order.length) return;
  if (!order.length) return build();                   // the first wishes to load
  order = now; tell();
  const idle = []; for (const c of cols) for (const l of c.list) { if (l.id && !wishOf(l.id)) load(l, null); if (!l.id) idle.push(l); }
  if (fresh.length) turn = order.indexOf(fresh[0]);
  for (const l of idle) if (l.y > innerHeight || l.y < -l.s) load(l, next());           // only out of sight, so none pops up in mid-air
});
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (App.view === 'lanterns') { build(); for (const c of cols) c.at += innerHeight * .8; } }, 200); });
}
