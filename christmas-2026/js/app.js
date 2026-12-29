/* Loading, themes and moving between the three pages: home, the wish form and the wishes. */
{
const $ = id => document.getElementById(id);
const root = document.documentElement, body = document.body;
const still = matchMedia('(prefers-reduced-motion:reduce)');
const reduced = () => still.matches;
const D = s => reduced() ? .01 : s;                    // every animation length goes through here
const IO = 'power2.inOut', OUT = 'power3.out';
gsap.defaults({ ease: IO });

/* ---------- theme ---------- */
const isNight = () => root.dataset.theme !== 'light';
let scene = null, switching = false;
function paintTheme(smooth) {
  const n = isNight();
  root.classList.toggle('night', n);
  $('theme').setAttribute('aria-label', n ? 'Switch to light theme' : 'Switch to dark theme');
  document.querySelector('meta[name=theme-color]').content = n ? '#14060d' : '#ecdcd8';
  if (scene) gsap.to(scene.U.uNight, { value: n ? 1 : 0, duration: smooth ? D(.8) : 0 });
}
$('theme').onclick = async () => {
  if (switching) return;
  switching = true;
  const next = isNight() ? 'light' : 'dark';
  const apply = () => {
    root.dataset.theme = next;
    try { localStorage.setItem('tyg-theme', next); } catch (e) {}
    paintTheme(false);
  };
  const b = $('theme').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
  root.style.setProperty('--x', x + 'px'); root.style.setProperty('--y', y + 'px');
  root.style.setProperty('--far', Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.65 + 'px');
  if (scene && !reduced()) gsap.timeline().to(scene.U.uFlash, { value: .9, duration: .5 }).to(scene.U.uFlash, { value: 0, duration: 1.6 });
  try {
    if (reduced()) apply();
    else if (document.startViewTransition) await document.startViewTransition(apply).finished;
    else {
      const w = document.createElement('div');
      w.id = 'wipe'; w.style.background = next === 'dark' ? '#220b16' : '#f6ebe7';
      body.append(w);
      await w.animate({ opacity: [0, 1] }, { duration: 450, easing: 'ease-in-out' }).finished;
      apply();
      await w.animate({ opacity: [1, 0] }, { duration: 650, easing: 'ease-in-out', fill: 'forwards' }).finished;
      w.remove();
    }
  } catch (e) { if (root.dataset.theme !== next) apply(); }
  switching = false;
};

/* ---------- pages ---------- */
let view = 'home', tl = null, opener = null, ready = false;
const el = { home: $('home'), wish: $('wish'), wishes: $('wishes'), lanterns: $('lanterns') };
const parts = {
  home: () => [...document.querySelectorAll('.intro,.goal,.go')],
  wish: () => [$('panel')],
  wishes: () => [$('find'), $('tell'), $('deck'), $('empty'), $('deckbar')],
  lanterns: () => [$('lan-top'), $('lan-bar')],
};
const hooks = {};
const run = (k, ...a) => hooks[k]?.forEach(f => f(...a));
for (const k of ['open', 'settle', 'frame', 'bauble', 'zoomed-out', 'mode', 'ink', 'count', 'secret', 'candle']) hooks[k] = [];
const slotRect = () => $('slot').getBoundingClientRect();
/* Where the form sits when no animation is moving it, kept inside the screen for the dust */
function formRest() {
  const p = $('panel'), w = p.offsetWidth, left = (innerWidth - w) / 2, top = Math.max(84, p.offsetTop - el.wish.scrollTop);
  return { left, right: left + w, top, bottom: Math.min(innerHeight - 14, top + p.offsetHeight) };
}
function open(name, from) {
  if (name === view) return;
  run('open', name, view);
  const a = view, b = name, away = b !== 'home', old = parts[a](), at = D(.45), now = parts[b]();
  view = name;
  tl?.kill();
  if (from) opener = from;
  if (b === 'wish') el.wish.scrollTop = 0;
  for (const k in el) { el[k].inert = k !== b; if (k !== a && k !== b) gsap.set(el[k], { visibility: 'hidden' }); }
  tl = gsap.timeline({ onComplete: () => reduced() ? setTimeout(settle, 60, name) : settle(name) });   // with no motion, wait for the page to show
  if (scene) {
    const o = { duration: D(1.5), ease: 'power1.inOut' };
    if (b === 'wish') scene.garland(formRest());
    tl.to(scene.U.uTree, { value: away ? 0 : 1, ...o }, 0).to(scene.U.uFrame, { value: b === 'wish' ? 1 : 0, ...o }, 0);
    scene.light = b === 'wish';
  }
  // leave
  if (a === 'home') tl.to(old, { y: -46, opacity: 0, duration: D(.5), stagger: D(.06) }, 0);
  else if (a === 'wish') {
    const g = opener?.isConnected && !away ? opener.getBoundingClientRect() : null, p = formRest();
    tl.to(old, { opacity: 0, scale: .6, y: g ? (g.top + g.height / 2 - (p.top + p.bottom) / 2) * .6 : 60, duration: D(.65) }, 0);
  } else tl.to(old, { opacity: 0, y: 90, duration: D(.55) }, 0);
  tl.set(el[a], { visibility: 'hidden' }, '>');
  // arrive
  tl.set(el[b], { visibility: 'visible' }, at);
  if (b === 'home') tl.fromTo(now, { y: 46, opacity: 0, scale: 1 }, { y: 0, opacity: 1, duration: D(.8), stagger: D(.08) }, at);
  else if (b !== 'wish') tl.fromTo(now, { y: 120, opacity: 0 }, { y: 0, opacity: 1, duration: D(.95), stagger: D(.1), ease: 'power3.inOut', clearProps: 'transform,opacity' }, at);
  else {                                               // the form grows out of the button that was tapped
    const g = from?.getBoundingClientRect(), p = formRest();
    tl.fromTo(now, { y: g ? g.top + g.height / 2 - (p.top + p.bottom) / 2 : 80, scale: .7, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: D(.95), ease: 'power3.inOut', clearProps: 'transform,opacity' }, at - D(.15));
  }
  tl.to($('close'), { autoAlpha: away ? 1 : 0, scale: away ? 1 : .4, rotation: away ? 0 : -90, duration: D(.6) }, away ? at : 0)
    .to($('theme'), { x: away ? 0 : 58, duration: D(.6) }, away ? at : 0);
  const h = '#' + name;
  if (location.hash !== h && !(name === 'home' && !location.hash)) try { a === 'home' ? location.hash = h : location.replace(h); } catch (e) {}
}
function settle(name) {
  if (view !== name) return;
  if (name === 'home') opener?.focus({ preventScroll: true });
  if (name === 'wish' && scene) scene.garland(formRest());
  if (scene) scene.light = name !== 'home';           // drawn half as often behind another page
  run('settle', name);
}
const fromHash = () => { const h = location.hash.slice(1); return h in el && h !== 'wish' ? h : 'home'; };
addEventListener('hashchange', () => { if (ready) open(fromHash()); });

document.querySelectorAll('.go').forEach(b => {
  b.onclick = () => {
    if (view !== 'home' || !ready) return;
    const r = b.getBoundingClientRect();
    scene?.burst(r.left + r.width / 2, r.top + r.height / 2);
    b.classList.add('hit');
    setTimeout(() => b.classList.remove('hit'), 900);
    App.finding = b.dataset.go === 'find';
    open(App.finding ? 'wishes' : b.dataset.go, b);
  };
});
const goBack = () => { if (view === 'home') App.setMode(''); else open('home'); };
$('close').onclick = goBack;
addEventListener('keydown', e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]') && !body.classList.contains('touring')) goBack(); });

/* Buttons sink a little when pressed */
document.querySelectorAll('.go,.round,.cta,.pill').forEach(b => {
  const to = (s, e) => gsap.to(b, { scale: s, duration: D(.35), ease: e, overwrite: 'auto' });
  b.addEventListener('pointerdown', () => to(.94, OUT));
  for (const x of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(x, () => to(1, IO));
});

/* ---------- touch, mouse and wheel move the particles ---------- */
let last = null;
addEventListener('pointermove', e => {
  scene?.point(e.clientX, e.clientY, true);
  const held = e.pointerType !== 'mouse' || e.buttons;
  if (last && view === 'home' && !body.classList.contains('hands')) scene?.spin((e.clientX - last[0]) * (held ? .018 : .003));
  last = [e.clientX, e.clientY];
}, { passive: true });
addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; scene?.point(e.clientX, e.clientY, true); if (view !== 'home' && !e.target.closest('button,input,textarea,label')) scene?.burst(e.clientX, e.clientY); }, { passive: true });
const lift = e => { if (e.pointerType !== 'mouse' || e.type !== 'pointerup') { scene?.point(0, 0, false); last = null; } };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
document.addEventListener('pointerleave', lift);
// while a finger scrolls the browser sends touch events only
addEventListener('touchmove', e => { if (view !== 'home') scene?.point(e.touches[0].clientX, e.touches[0].clientY, true); }, { passive: true });
for (const x of ['touchend', 'touchcancel']) addEventListener(x, () => scene?.point(0, 0, false), { passive: true });
addEventListener('wheel', e => scene?.spin(e.deltaY * .006), { passive: true });

// the space for the tree changes when a line of words above it comes or goes
if (window.ResizeObserver) new ResizeObserver(() => scene?.resize(slotRect())).observe($('slot'));
let rt;
addEventListener('resize', () => {
  scene?.resize(slotRect());
  clearTimeout(rt);
  rt = setTimeout(() => { if (scene && view === 'wish') scene.garland(formRest()); }, 150);
});

/* ---------- loading screen ---------- */
let done = 0;
const started = performance.now();
const bump = n => { done += n; root.style.setProperty('--p', Math.min(1, done)); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const threeReady = new Promise(r => {
  if (window.THREE) return r();
  $('three-js').addEventListener('load', r); $('three-js').addEventListener('error', r);
});
/* The picture for the nativity. Without it, or on a very slow connection, the site opens without the scene. */
const picture = src => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
const cribArt = Promise.race([
  Promise.all([picture('art/nativity.webp'), picture('art/nativity-order.png')]).then(([p, o]) => ({ picture: p, order: o })),
  wait(12000),
]).catch(() => null);

/* The opening: the tree and cross, the star, the figures one group at a time, then its light coming down to the manger.
   Returns a timeline that ends as everything drifts apart and the tree and star glide to their places at home. */
function nativity(art) {
  const n = scene.nativity(art), N = n.U, S = scene.U, o = scene.opening, t = gsap.timeline({ paused: true }), slow = 'sine.inOut';
  const to = (u, value, duration, at, ease = slow) => t.to(u, { value, duration, ease }, at);
  S.uNight.value = 1; S.uTree.value = 0;
  if (reduced()) {                                     // the finished scene, held still
    N.uClock.value = 60; N.uBeam.value = 1.5; N.uGlow.value = N.uStarOn.value = o.cross = o.star = 1; S.uTree.value = S.uLit.value = 1;
    to(S.uShow, 1, .01, 0); t.addLabel('leave', 5); t.set({}, {}, 5.01);
    return t;
  }
  const start = 1.5, end = start + n.ends, rays = end - 1.1, land = rays + 3.6, leave = land + 2.6;
  to(S.uShow, 1, 1.6, 0); to(S.uTree, 1, 2.4, 0); to(S.uLit, 1, 2.6, .9); t.to(o, { cross: 1, duration: 1.4, ease: slow }, 1.3);
  t.to(o, { star: 1, duration: 1.6, ease: slow }, 1.6); to(N.uStarOn, 1, 2.6, 1.8);
  t.fromTo(N.uClock, { value: 0 }, { value: leave + 6, duration: leave + 6, ease: 'none' }, 0);
  to(N.uBeam, 1.5, 4.6, rays); to(N.uGlow, 1, 3, land - 1.2); to(N.uNear, 1.07, leave - rays + 1, rays);
  t.addLabel('leave', leave);
  t.fromTo(N.uGone, { value: 0 }, { value: 3.2, duration: 3.2, ease: 'none' }, leave); to(N.uGlow, 0, 1.6, leave + .1); to(N.uRays, 0, 1.5, leave + .1); to(N.uStarOn, 0, 1.8, leave + .9);
  t.to(o, { k: 0, duration: 2.1, ease: slow }, leave + 1.2);
  return t;
}

async function start() {
  paintTheme(); bump(.15);
  gsap.from('.word', { opacity: 0, y: 14, duration: D(1), ease: OUT });
  const fonts = Promise.race([Promise.all(['400 40px Marcellus', '400 17px Hind', '500 17px Hind', '600 17px Hind'].map(f => document.fonts.load(f))), wait(4000)]).catch(() => {}).then(() => bump(.2));
  let show = null;
  const three = Promise.race([threeReady, wait(15000)]).then(async () => {
    bump(.25);
    await wait(60);
    try {
      if (window.THREE) {
        scene = window.makeScene($('gl'), reduced);
        scene.resize(slotRect()); scene.garland(formRest());
        paintTheme(); scene.render(.016);
      }
    } catch (e) { console.warn('3D background is off:', e.message); scene = null; }
    bump(.2);
  });
  const [, , art] = await Promise.all([fonts, three, cribArt.then(a => { bump(.2); return a; })]);
  scene?.resize(slotRect());
  if (scene && art) try { show = nativity(art); scene.render(.016); } catch (e) { console.warn('The nativity is off:', e.message); scene.endNativity(); scene.U.uTree.value = 1; paintTheme(); }
  if (!show) await wait(Math.max(0, (reduced() ? 700 : 2200) - (performance.now() - started)));
  let odd = false;
  gsap.ticker.add((t, ms) => {
    run('frame', t);
    if (!scene || document.hidden) return;
    if (scene.light && (odd = !odd)) return;
    scene.render(ms / 1000 * (scene.light ? 2 : 1));
  });
  if (show) {
    body.classList.add('crib');
    const skip = $('crib-skip');
    skip.hidden = false; gsap.from(skip, { opacity: 0, duration: D(.8), delay: D(.3) });
    skip.addEventListener('pointerdown', () => {       // if Skip goes away mid-tap, the tap must not press the button that takes its place
      const stop = e => { if (e.target !== skip) { e.stopPropagation(); e.preventDefault(); } };
      addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 700);
    });
    await new Promise(done => {
      show.call(done, null, 'leave');
      skip.onclick = () => { skip.onclick = null; if (show.time() < show.labels.leave) show.tweenTo('leave', { duration: D(1), ease: IO, onComplete: () => { done(); show.play(); } }); };
      show.play();
    });
    gsap.to(skip, { autoAlpha: 0, duration: D(.4) });
  }

  const first = fromHash(), o = gsap.timeline(), late = show ? 1.5 : 0;   // the figures go first, then the page arrives
  o.to('.word', { letterSpacing: '.16em', opacity: 0, duration: D(.9), ease: 'power2.in' }, D(.5))
    .to('.hair', { scaleX: 0, opacity: 0, duration: D(.6) }, D(.6))
    .add(() => { body.classList.remove('loading'); }, D(1.1 + late))
    .to('#loader', { opacity: 0, duration: D(1.2) }, D(1.1 + late))
    .fromTo(parts.home(), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: D(1), stagger: D(.1) }, D(1.9 + late));
  if (first === 'home') {                               // the greeting shares the title's place, so nothing waits for it
    gsap.set('.intro h1,#sub,#until', { opacity: 0 });
    o.fromTo('#greet', { opacity: 0, letterSpacing: '.08em' }, { opacity: 1, letterSpacing: '0em', duration: D(1.2) }, D(1.9 + late));
    gsap.timeline({ delay: D(5.4 + late) }).to('#greet', { opacity: 0, y: -14, duration: D(.8) }).fromTo('.intro h1,#sub,#until', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: D(.9), stagger: D(.1) }, '>-.25');
  } else gsap.set('#greet', { opacity: 0 });
  if (show) o.to(scene.U.uNight, { value: isNight() ? 1 : 0, duration: D(1.2) }, D(1.1 + late));
  else if (scene) o.to(scene.U.uShow, { value: 1, duration: D(1.8), ease: 'power1.inOut' }, D(1))
    .to(scene.U.uLit, { value: 1, duration: D(2.6), ease: 'power1.inOut' }, D(1.7));
  o.add(() => { if (show) { show.kill(); scene.endNativity(); body.classList.remove('crib'); } $('loader').remove(); ready = true; if (first !== 'home') open(first); }, D(3.4 + late * .3));
}
gsap.set($('theme'), { x: 58 });
gsap.set($('close'), { scale: .4, rotation: -90 });
window.App = {
  get scene() { return scene; }, get view() { return view; }, get ready() { return ready; },
  count: 0, finding: false, setMode() {}, open, hooks, run, reduced, D,
};
start();
}
