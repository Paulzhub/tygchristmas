/* Home page touch play: tap baubles, drag to spin, pinch or double-tap to zoom,
   swipe fast to shake off the snow, write in copper dust, and the optional chimes. */
{
const $ = id => document.getElementById(id), body = document.body, home = $('home');
const { hooks, run, D, reduced } = App;

/* ---------- chimes, off until asked for ---------- */
let audio = null, on = false;
const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
function chime(i, after = 0, loud = .16) {
  if (!on || !audio) return;
  const t = audio.currentTime + after, f = NOTES[i % NOTES.length], out = audio.createGain();
  out.gain.value = loud; out.connect(audio.destination);
  for (const [ratio, level, len] of [[1, 1, 1.9], [2.76, .35, 1], [5.4, .14, .5]]) {   // the overtones of a small bell
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = f * ratio;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + .006); g.gain.exponentialRampToValueAtTime(.0005, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len + .05);
  }
}
App.chime = chime;
App.fanfare = () => [0, 2, 3, 5, 7].forEach((n, i) => chime(n, i * .13));
$('sound').onclick = () => {
  on = !on;
  if (on) try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) { on = false; }
  $('sound').setAttribute('aria-pressed', on);
  $('sound').setAttribute('aria-label', on ? 'Turn chimes off' : 'Turn chimes on');
  $('say').textContent = on ? 'Chimes on' : 'Chimes off';
  chime(3); chime(5, .12);
};

/* ---------- "free" play: the page steps aside for the tree or the writing ---------- */
let mode = '';
function setMode(m) {
  if (m === mode) return;
  const was = mode; mode = m;
  body.classList.toggle('free', !!m);
  body.classList.toggle('writing', m === 'write');
  body.classList.toggle('hands', m === 'write' || m === 'candle');
  body.classList.toggle('candle', m === 'candle');
  hideHint();
  run('mode', m, was);
  const s = App.scene;
  gsap.to($('close'), { autoAlpha: m ? 1 : 0, scale: m ? 1 : .4, rotation: m ? 0 : -90, duration: D(.5), overwrite: true });
  gsap.to($('theme'), { x: m ? 0 : 58, duration: D(.5), overwrite: 'auto' });
  $('close').setAttribute('aria-label', m === 'write' ? 'Stop writing' : m === 'candle' ? 'Leave the candle' : m ? 'Zoom out' : 'Close');
  if (!s) return;
  if (was === 'zoom') { s.hold = false; run('zoomed-out'); }
  if (was === 'zoom') gsap.to(s.zoom, { z: 1, x: 0, y: 0, duration: D(.9), ease: 'power2.inOut', overwrite: true });
  if (m === 'write') gsap.to(s.U.uTree, { value: 0, duration: D(1.1), overwrite: true });
  if (was === 'write') { blowAway(); if (App.view === 'home') gsap.to(s.U.uTree, { value: 1, duration: D(1.5), ease: 'power1.inOut', overwrite: true }); }
}
App.setMode = setMode;
hooks.open.push(name => { setMode(''); body.classList.toggle('at-home', name === 'home'); });
body.classList.add('at-home');

/* ---------- writing ---------- */
let blow = null;
function blowAway() {
  const s = App.scene;
  run('ink', 'gone');
  if (!s?.inked) return;
  blow?.kill();
  blow = gsap.to(s.U.uBlow, { value: 1, duration: D(1.1), ease: 'power1.in', onComplete: () => s.inkGone() });
}
function pen(e) {
  if (blow?.isActive()) { blow.kill(); App.scene.inkGone(); }
  for (const p of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { App.scene.inkAt(p.clientX, p.clientY); run('ink', 'move', p.clientX, p.clientY); }
}
$('write').onclick = () => { if (App.scene) setMode('write'); };
$('wipe-ink').onclick = blowAway;

/* ---------- fingers on the tree ---------- */
const down = new Map();
let pinch = null, start = null, lastTap = { t: 0 };
home.addEventListener('pointerdown', e => {
  if (e.target.closest('button') || !App.scene) return;
  if (mode === 'write') { if (down.size) return; down.set(e.pointerId, [e.clientX, e.clientY]); App.scene.inkUp(); run('ink', 'down'); pen(e); return; }
  if (mode === 'candle') { if (down.size) return; down.set(e.pointerId, [e.clientX, e.clientY]); return run('candle', 'down', e.clientX, e.clientY, e.timeStamp); }
  App.scene.hold = false;
  down.set(e.pointerId, [e.clientX, e.clientY]);
  start = { x: e.clientX, y: e.clientY, t: e.timeStamp, far: 0 };
  if (down.size === 2) {
    const [a, b] = [...down.values()];
    gsap.killTweensOf(App.scene.zoom);
    pinch = { from: { ...App.scene.zoom }, d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
    body.classList.add('hands'); start.far = 99;
  }
});
addEventListener('pointermove', e => {
  const p = down.get(e.pointerId), s = App.scene;
  if (!p || !s) return;
  if (mode === 'write') { p[0] = e.clientX; p[1] = e.clientY; return pen(e); }
  if (mode === 'candle') return run('candle', 'move', e.clientX, e.clientY, e.timeStamp);
  const dy = e.clientY - p[1];
  p[0] = e.clientX; p[1] = e.clientY;
  if (start) start.far = Math.max(start.far, Math.hypot(e.clientX - start.x, e.clientY - start.y));
  if (pinch && down.size === 2) {
    const [a, b] = [...down.values()], z = pinch.from.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d;
    s.pinch(pinch.from, pinch.x, pinch.y, z, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    if (s.zoom.z > 1.12) setMode('zoom');
  } else if (mode === 'zoom') s.pinch({ ...s.zoom }, e.clientX, e.clientY - dy, s.zoom.z, e.clientX, e.clientY);   // up and down moves, sideways spins
});
function up(e) {
  if (!down.delete(e.pointerId) || !App.scene) return;
  const s = App.scene;
  if (mode === 'write') { s.inkUp(); return run('ink', 'up'); }
  if (mode === 'candle') return run('candle', 'up', e.clientX, e.clientY, e.timeStamp);
  if (pinch) {
    if (down.size < 2) { pinch = null; body.classList.remove('hands'); if (s.zoom.z < 1.15) { if (mode === 'zoom') setMode(''); else gsap.to(s.zoom, { z: 1, x: 0, y: 0, duration: D(.5) }); } }
    return;
  }
  if (e.type === 'pointercancel' || !start) return;
  const ms = Math.max(1, e.timeStamp - start.t);
  if (start.far < 12 && ms < 350) tap(e.clientX, e.clientY);
  else if (start.far > 70 && start.far / ms > .9) shake();
  start = null;
}
addEventListener('pointerup', up); addEventListener('pointercancel', up);

function tap(x, y) {
  const s = App.scene, now = performance.now(), i = s.pick(x, y);
  hideHint();
  if (i >= 0) { s.ring(i, x % 2 ? .8 : -.8); chime(i); lastTap.t = 0; if (i === s.secret) run('secret'); else if (s.nameAt(i)) run('bauble', s.nameAt(i)); return; }
  if (now - lastTap.t < 320 && Math.hypot(x - lastTap.x, y - lastTap.y) < 40) { lastTap.t = 0; return mode === 'zoom' ? setMode('') : zoomTo(x, y); }
  lastTap = { t: now, x, y };
  s.burst(x, y);
}
function zoomTo(x, y) {
  const s = App.scene, from = { ...s.zoom }, k = { z: from.z };
  setMode('zoom');
  gsap.to(k, { z: 2.4, duration: D(.9), ease: 'power2.inOut', onUpdate: () => { if (mode === 'zoom') s.pinch(from, x, y, k.z, x, y); } });
}

/* ---------- snow settles, and a quick swipe shakes it off ---------- */
let snow = null;
const settleSnow = wait => { if (App.scene) snow = gsap.to(App.scene.U.uSnow, { value: 1, duration: 22, delay: wait, ease: 'none', overwrite: true }); };
App.coverInSnow = () => { if (App.scene) gsap.to(App.scene.U.uSnow, { value: 1, duration: D(5), ease: 'none', overwrite: true }); };
function shake() {
  const s = App.scene;
  hideHint();
  if (reduced() || s.U.uSnow.value < .22) return;
  s.shake(); [5, 3, 6, 2].forEach((n, i) => chime(n, i * .07, .06));
  gsap.to(s.U.uSnow, { value: 0, duration: .7, ease: 'power2.out', overwrite: true, onComplete: () => settleSnow(2) });
}

/* ---------- one short hint ---------- */
let hinted = false;
function hideHint() { hinted = true; if ($('hint')) gsap.to($('hint'), { opacity: 0, duration: D(.4), overwrite: true }); }
if (!matchMedia('(pointer:coarse)').matches) $('hint').textContent = 'Click a bauble, or drag to spin';
const waitReady = setInterval(() => {
  if (!App.ready) return;
  clearInterval(waitReady); settleSnow(0);
  body.classList.toggle('flat', !App.scene);
  setTimeout(() => { if (!hinted && $('hint') && App.scene && App.view === 'home' && !body.classList.contains('touring')) gsap.timeline().to($('hint'), { opacity: 1, duration: D(.7) }).to($('hint'), { opacity: 0, duration: D(.7) }, 6); }, 3600);
}, 200);
}
