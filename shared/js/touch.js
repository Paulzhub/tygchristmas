/* Home page touch play: tap lanterns, drag to turn them, pinch or double-tap to zoom,
   swipe fast to set them swinging, write in gold dust, and the optional chimes. */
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
/* A firework far away: a low thud that arrives after the light, then a little crackle */
let hiss = null;
function boom(across, size) {
  if (!on || !audio) return;
  if (!hiss) { hiss = audio.createBuffer(1, audio.sampleRate * 1.6, audio.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = audio.currentTime + .38, pan = audio.createStereoPanner?.(), out = audio.createGain(); out.gain.value = Math.min(.5, .17 * size);
  if (pan) { pan.pan.value = Math.max(-.7, Math.min(.7, across * 1.6)); out.connect(pan).connect(audio.destination); } else out.connect(audio.destination);
  const o = audio.createOscillator(), g = audio.createGain(); o.frequency.setValueAtTime(82, t); o.frequency.exponentialRampToValueAtTime(34, t + .5);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + .9); o.connect(g).connect(out); o.start(t); o.stop(t + 1);
  const n = audio.createBufferSource(), low = audio.createBiquadFilter(), e = audio.createGain(); n.buffer = hiss; low.type = 'lowpass'; low.frequency.setValueAtTime(420, t); low.frequency.exponentialRampToValueAtTime(90, t + 1);
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.9, t + .01); e.gain.exponentialRampToValueAtTime(.001, t + 1.4); n.connect(low).connect(e).connect(out); n.start(t); n.stop(t + 1.5);
  const c = audio.createBufferSource(), high = audio.createBiquadFilter(), k = audio.createGain(); c.buffer = hiss; high.type = 'bandpass'; high.frequency.value = 3400; high.Q.value = .8; k.gain.value = 0;
  for (let i = 0; i < 16; i++) { const at = t + .75 + Math.random() * .8; k.gain.setValueAtTime(.16 * Math.random(), at); k.gain.setValueAtTime(0, at + .006 + Math.random() * .012); }
  c.connect(high).connect(k).connect(out); c.start(t + .7); c.stop(t + 1.7);
}
App.chime = chime;
App.fanfare = () => [0, 2, 3, 5, 7].forEach((n, i) => chime(n, i * .13));
$('sound').onclick = () => {
  on = !on;
  if (on) try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) { on = false; }
  $('sound').setAttribute('aria-pressed', on);
  $('sound').setAttribute('aria-label', on ? 'Turn chimes off' : 'Turn chimes on');
  
  chime(3); chime(5, .12);
};

/* ---------- "free" play: the page steps aside for the cross or the writing ---------- */
/* The phone's Back button leaves the close-up or the writing, not the site: each adds a step to the history, taken away again when it closes. */
let mode = '', from = null;                            // from: the button that brought a keyboard closer in
function setMode(m, moving) {                            // moving: Back, or a page that is opening, looks after the history
  if (m === mode) return;
  const was = mode; mode = m;
  if (m && !was && !history.state?.play) try { history.pushState({ play: true }, ''); } catch (e) {}
  if (!m && !moving && history.state?.play) history.back();
  body.classList.toggle('free', !!m);
  body.classList.toggle('writing', m === 'write');
  body.classList.toggle('hands', m === 'write');
  hideHint();
  run('mode', m, was);
  if (m === 'write') App.focusOn($('close'));
  else if (!m && App.view === 'home') { const b = was === 'write' ? $('write') : from; from = null; setTimeout(() => { if (App.view === 'home' && (App.lost() || document.activeElement === $('close'))) App.focusOn(b || App.haven()); }, 60); }
  const s = App.scene;
  gsap.to($('close'), { autoAlpha: m ? 1 : 0, scale: m ? 1 : .4, rotation: m ? 0 : -90, duration: D(.5), overwrite: true });
  gsap.to($('theme'), { x: m ? 0 : 58, duration: D(.5), overwrite: 'auto' });
  $('close').setAttribute('aria-label', m === 'write' ? 'Stop writing' : m ? 'Zoom out' : 'Close');
  if (!s) return;
  s.orbiting = m === 'zoom';
  if (m === 'zoom') orbitHint();
  if (was === 'zoom') { s.hold = false; run('zoomed-out'); }
  if (was === 'zoom') gsap.to(s.zoom, { z: 1, x: 0, y: 0, duration: D(.9), ease: 'power2.inOut', overwrite: true });
  if (m === 'write') gsap.to(s.U.uTree, { value: 0, duration: D(1.1), overwrite: true });
  if (was === 'write') { blowAway(); if (App.view === 'home') gsap.to(s.U.uTree, { value: 1, duration: D(1.5), ease: 'power1.inOut', overwrite: true }); }
}
App.setMode = setMode;
addEventListener('popstate', () => { if (mode && !history.state?.play) setMode('', true); });
hooks.open.push(name => { setMode('', true); body.classList.toggle('at-home', name === 'home'); });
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

/* ---------- fingers on the scene ---------- */
const down = new Map();
let pinch = null, start = null, lastTap = { t: 0 };
home.addEventListener('pointerdown', e => {
  if (e.target.closest('button') || !App.scene || body.classList.contains('finale') || document.documentElement.classList.contains('enlarged')) return;
  if (down.size && !mode && e.target.closest('.intro,.menu')) return;   // two fingers on the words enlarge the page instead
  if (mode === 'write') { if (down.size) return; down.set(e.pointerId, [e.clientX, e.clientY]); App.scene.inkUp(); run('ink', 'down'); pen(e); return; }
  App.scene.hold = false;
  down.set(e.pointerId, [e.clientX, e.clientY]); App.scene.gripped = true;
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
  const dx = e.clientX - p[0], dy = e.clientY - p[1];
  p[0] = e.clientX; p[1] = e.clientY;
  if (start) start.far = Math.max(start.far, Math.hypot(e.clientX - start.x, e.clientY - start.y));
  if (pinch && down.size === 2) {
    const [a, b] = [...down.values()], z = pinch.from.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d;
    s.pinch(pinch.from, pinch.x, pinch.y, z, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    if (s.zoom.z > 1.12) setMode('zoom');
  } else if (mode === 'zoom') { s.pinch({ ...s.zoom }, e.clientX, e.clientY - dy, s.zoom.z, e.clientX, e.clientY); s.orbit(dx / Math.min(innerWidth, 700)); if (Math.abs(dx) > 2) turned = true; }   // up and down moves, sideways turns everything round the cross
});
function up(e) {
  if (!down.delete(e.pointerId) || !App.scene) return;
  const s = App.scene; s.gripped = down.size > 0;
  if (mode === 'write') { s.inkUp(); return run('ink', 'up'); }
  if (pinch) {
    if (down.size < 2) { pinch = null; body.classList.remove('hands'); if (s.zoom.z < 1.15) { if (mode === 'zoom') setMode(''); else gsap.to(s.zoom, { z: 1, x: 0, y: 0, duration: D(.5) }); } }
    return;
  }
  if (e.type === 'pointercancel' || !start) return;
  const ms = Math.max(1, e.timeStamp - start.t);
  if (start.far < 12 && ms < 350) tap(e.clientX, e.clientY);
  else if (start.far > 70 && start.far / ms > .9 && mode !== 'zoom') shake();
  start = null;
}
addEventListener('pointerup', up); addEventListener('pointercancel', up);

function tap(x, y) {
  const s = App.scene, now = performance.now(), i = s.pick(x, y);
  hideHint();
  if (i >= 0) { s.ring(i, x % 2 ? .8 : -.8); chime(i); lastTap.t = 0; if (i === s.secret) run('secret'); else if (s.nameAt(i)) run('lantern', s.nameAt(i)); return; }
  if (now - lastTap.t < 320 && Math.hypot(x - lastTap.x, y - lastTap.y) < 40) { lastTap.t = 0; return mode === 'zoom' ? setMode('') : zoomTo(x, y); }
  lastTap = { t: now, x, y };
  s.burst(x, y);
}
function zoomTo(x, y) {
  const s = App.scene, from = { ...s.zoom }, k = { z: from.z };
  setMode('zoom');
  gsap.to(k, { z: 2.4, duration: D(.9), ease: 'power2.inOut', onUpdate: () => { if (mode === 'zoom') s.pinch(from, x, y, k.z, x, y); } });
}

/* Closer in, one line says that the view turns, until someone has turned it. The arrow keys turn it too. */
let turned = false;
function orbitHint() {
  if (turned) return;
  gsap.delayedCall(D(1.2), () => { if (mode !== 'zoom' || turned || App.scene.hold) return; App.say('Drag sideways, or use the left and right arrow keys, to look all the way round'); gsap.timeline().to($('round'), { autoAlpha: 1, duration: D(.5) }).to($('round'), { autoAlpha: 0, duration: D(.5) }, 4); });
}
/* The same for a keyboard: a button comes closer, and the up and down arrows go from one named lantern to the next, and to the golden one */
$('peek').onclick = () => {
  if (!App.scene) return;
  const r = $('slot').getBoundingClientRect(); from = $('peek'); turned = true;
  zoomTo(r.left + r.width / 2, r.top + r.height / 2); App.focusOn($('close'));
  App.say('Closer in. The left and right arrow keys look all the way round. The up and down arrow keys go through the lanterns. Escape goes back');
};
let lamp = -1;
addEventListener('keydown', e => {
  if (mode !== 'zoom' || App.view !== 'home' || document.querySelector('dialog[open]') || e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const s = App.scene, all = Array.from({ length: s.lanterns + 1 }, (_, i) => i).filter(i => i === s.secret || s.nameAt(i)); e.preventDefault();
  lamp = (lamp + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length; if (!(lamp >= 0)) lamp = 0;
  const i = all[lamp], name = s.nameAt(i); s.ring(i, .8); chime(i);
  if (i === s.secret) App.tag('Open the golden lantern', () => run('secret')); else run('lantern', name);
  App.focusOn($('tag'));
});
addEventListener('keydown', e => { if (mode === 'zoom' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); turned = true; App.scene.orbit(e.key === 'ArrowLeft' ? -.08 : .08); } });

/* ---------- a quick swipe sets the lanterns swinging ---------- */
function shake() {
  hideHint(); if (reduced()) return;
  App.scene.shake(); [5, 3, 6, 2].forEach((n, i) => chime(n, i * .07, .06));
}

/* ---------- tilt the phone to look around ---------- */
let level = null;                                      // how the phone is usually being held: it follows slowly, so any way of holding it feels straight
function tilted(e) {
  if (e.gamma !== null) App.tilts = 'on';
  const s = App.scene; look.hidden = true; if (!s || e.beta === null || e.gamma === null || reduced()) return;
  const turn = (screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI / 180, g = Math.max(-60, Math.min(60, e.gamma)), b = e.beta;
  const x = g * Math.cos(turn) + b * Math.sin(turn), y = b * Math.cos(turn) - g * Math.sin(turn);
  if (!level || Math.abs(y - level[1]) > 60) level = [x, y];
  level[0] += (x - level[0]) * .006; level[1] += (y - level[1]) * .006;
  s.tilt((x - level[0]) / 22, (y - level[1]) / 26);
}
const Tilt = window.DeviceOrientationEvent, look = $('look');
if (Tilt && matchMedia('(pointer:coarse)').matches) {
  if (Tilt.requestPermission && /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)) {   // an iPhone asks first, and only after a tap
    look.hidden = reduced(); App.tilts = reduced() ? '' : 'ask';
    look.onclick = async () => { let ok = ''; try { ok = await Tilt.requestPermission(); } catch (e) {} look.hidden = true; App.tilts = ''; if (App.lost() && !App.touring) App.focusOn($('write')); run('tilt', ok); if (ok === 'granted') { addEventListener('deviceorientation', tilted); App.cheer?.('Tilt your phone', 'Look around the hilltop', 3000); } };
  } else addEventListener('deviceorientation', tilted);
}

/* ---------- one short hint ---------- */
let hinted = false;
function hideHint() { hinted = true; if ($('hint')) gsap.to($('hint'), { opacity: 0, duration: D(.4), overwrite: true }); }
if (!matchMedia('(pointer:coarse)').matches) $('hint').textContent = 'Click a lantern, or drag to turn them';
const waitReady = setInterval(() => {
  if (!App.ready) return;
  clearInterval(waitReady);
  body.classList.toggle('flat', !App.scene); if (App.scene) App.scene.onburst = boom;
  setTimeout(() => { if (!hinted && $('hint') && App.scene && App.view === 'home' && !body.classList.contains('touring')) gsap.timeline().to($('hint'), { opacity: 1, duration: D(.7) }).to($('hint'), { opacity: 0, duration: D(.7) }, 6); }, 3600);
}, 200);
}
