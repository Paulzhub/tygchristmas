/* Loading, themes and moving between the pages: home, the wish form, the wishes, the lanterns and the memories. */
{
const LOOK = window.LOOK;                            // the colours of this page, from its own js/look.js
const $ = id => document.getElementById(id);
const root = document.documentElement, body = document.body, over = root.classList.contains('memory');   // over: this occasion has ended, see js/now.js
const still = matchMedia('(prefers-reduced-motion:reduce)');
const reduced = () => still.matches;
let paused = false; try { paused = localStorage.getItem('tyg-still') === '1'; } catch (e) {}
const resting = () => paused || reduced();             // the scene keeps still: asked for with its Pause button, or by the phone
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
  document.querySelector('meta[name=theme-color]').content = LOOK.bar[n ? 0 : 1];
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
  if (scene && !resting()) gsap.timeline().to(scene.U.uFlash, { value: .9, duration: .5 }).to(scene.U.uFlash, { value: 0, duration: 1.6 });
  try {
    if (reduced()) apply();
    else if (document.startViewTransition) await document.startViewTransition(apply).finished;
    else {
      const w = document.createElement('div');
      w.id = 'wipe'; w.style.background = LOOK.wipe[next === 'dark' ? 0 : 1];
      body.append(w);
      await w.animate({ opacity: [0, 1] }, { duration: 450, easing: 'ease-in-out' }).finished;
      apply();
      await w.animate({ opacity: [1, 0] }, { duration: 650, easing: 'ease-in-out', fill: 'forwards' }).finished;
      w.remove();
    }
  } catch (e) { if (root.dataset.theme !== next) apply(); }
  switching = false;
};

/* ---------- for screen readers and keyboards ---------- */
/* Say something aloud without showing it. Things said together are joined, so none is lost. */
let words = [], sayTimer;
function say(text) {
  if (text) words.push(text);
  clearTimeout(sayTimer);
  sayTimer = setTimeout(() => { const s = words.join('. '); words = []; $('say').textContent = $('say').textContent === s ? s + '\u00a0' : s; }, 150);
}
/* Put the reader's place on something that may still be on its way in. Gives up if they have moved on themselves. */
let place = 0;
function focusOn(e, ms = 2500) {
  const id = ++place, end = performance.now() + ms, from = document.activeElement;
  const go = () => {
    if (id !== place || !e?.isConnected) return;
    const at = document.activeElement;
    if (at !== from && at !== body && at !== e) return;
    e.focus({ preventScroll: true });
    if (document.activeElement !== e && performance.now() < end) setTimeout(go, 50);
  };
  go();
}
const shows = e => e?.isConnected && !e.disabled && !e.closest('[inert]') && e.checkVisibility?.({ visibilityProperty: true }) !== false;
/* Where the reader belongs when what they were on has gone */
function haven() {
  if (view === 'wish') return $('sent').hidden ? $('wish-title') : $('sent').querySelector('h2');
  if (view === 'wishes') return $('deck').hidden ? $('empty').querySelector('h2') : $('deck');
  if (view === 'lanterns') return $('lan-top').querySelector('h2');
  if (view === 'memories') return $('mem-title');
  if (body.classList.contains('free')) return $('close');
  return el.home.contains(opener) && shows(opener) ? opener : [...document.querySelectorAll('.go')].find(b => getComputedStyle(b).display !== 'none');
}
const lost = () => { const a = document.activeElement; return !a || a === body || !shows(a); };
document.querySelectorAll('dialog').forEach(d => d.addEventListener('close', () => setTimeout(() => { if (lost() && !document.querySelector('dialog[open]')) focusOn(haven()); }, 60)));

/* ---------- pausing the scene ---------- */
function paintStill() { $('still').classList.toggle('on', paused); $('still').setAttribute('aria-label', paused ? 'Play the moving scene' : 'Pause the moving scene'); }
$('still').onclick = () => { paused = !paused; try { localStorage.setItem('tyg-still', paused ? '1' : '0'); } catch (e) {} paintStill(); };
paintStill();

/* ---------- pages ---------- */
let view = 'home', tl = null, opener = null, ready = false;
const el = { home: $('home'), wish: $('wish'), wishes: $('wishes'), lanterns: $('lanterns'), memories: $('memories') };
const parts = {
  home: () => [...document.querySelectorAll('.intro,.goal,.go')],
  wish: () => [$('panel')],
  wishes: () => [$('find'), $('tell'), $('deck'), $('empty'), $('deckbar')],
  lanterns: () => [$('lan-top'), $('lan-bar')],
  memories: () => [$('mem-in')],
};
const hooks = {}, TITLE = document.title;
const run = (k, ...a) => hooks[k]?.forEach(f => f(...a));
for (const k of ['open', 'settle', 'frame', 'lantern', 'zoomed-out', 'mode', 'ink', 'count', 'secret', 'tilt']) hooks[k] = [];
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
  if (b === 'memories') { el.memories.scrollTop = 0; el.memories.querySelectorAll('img[data-src]').forEach(i => { i.src = i.dataset.src; i.removeAttribute('data-src'); }); }   // the pictures load only when they are wanted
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
  if (location.hash !== h && !(name === 'home' && !location.hash)) try { a === 'home' && !history.state?.play ? location.hash = h : location.replace(h); } catch (e) {}
}
function settle(name) {
  if (view !== name) return;
  document.title = TITLE + (name === 'home' ? '' : ': ' + el[name].querySelector('h2').textContent);
  if (name === 'home') focusOn(haven());
  if (name === 'lanterns' || name === 'memories') focusOn(haven());
  if (name === 'wish' && scene) scene.garland(formRest());
  if (scene) scene.light = name !== 'home';
  run('settle', name);
}
const fromHash = () => { const h = location.hash.slice(1); return h in el && !(over && (h === 'wish' || h === 'memories')) ? h : 'home'; };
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
  if (last && view === 'home' && !body.classList.contains('hands') && !body.classList.contains('free')) scene?.spin((e.clientX - last[0]) * (held ? .018 : reduced() ? 0 : .003));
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

// the space for the cross changes when a line of words above it comes or goes
if (window.ResizeObserver) new ResizeObserver(() => scene?.resize(slotRect())).observe($('slot'));
/* A very short screen, or larger text: when the home page needs more room than there is, it scrolls */
function room() {
  const h = el.home, intro = h.querySelector('.intro'), menu = h.querySelector('.menu');
  const was = h.classList.contains('tall'); h.classList.remove('tall');
  const c = getComputedStyle(h), side = c.display === 'grid', need = parseFloat(c.paddingTop) + intro.offsetHeight + (side ? parseFloat(c.rowGap) || 0 : 24) + menu.offsetHeight + parseFloat(c.paddingBottom);
  const wide = [...h.querySelectorAll('.menu b')].some(b => b.scrollWidth > b.clientWidth + 1 && b.clientWidth);
  const tall = need > h.clientHeight + 1 || wide;
  h.classList.toggle('tall', tall); body.classList.toggle('tight', tall);
  if (tall !== was) { h.scrollTop = 0; scene?.resize(slotRect()); }
}
room(); addEventListener('resize', room); document.fonts.ready.then(room);
if (window.ResizeObserver) { const o = new ResizeObserver(room); o.observe(el.home.querySelector('.intro')); o.observe(el.home.querySelector('.menu')); }
/* Two fingers on the words enlarge the page. While it is enlarged, a finger moves the page and not the scene. */
window.visualViewport?.addEventListener('resize', () => root.classList.toggle('enlarged', visualViewport.scale > 1.02));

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
/* An occasion can have an opening of its own: add its js/opening.js (see new-year-2027/), `years` in js/config.js, `data-opening` on <html> and the Skip button.
   Gold dust gathers into 2026 with paper lanterns behind it, and its last figure turns to 7. Then the year rises away
   and the lanterns float up to their places as light comes up behind the cross.
   Returns a timeline whose "leave" is the moment the page may arrive. */
function turning() {
  const n = scene.years(), o = n.opening, N = n.U, S = scene.U, t = gsap.timeline({ paused: true }), slow = 'sine.inOut';
  const to = (u, value, duration, at, ease = slow) => t.to(u, { value, duration, ease }, at);
  t.end = () => n.remove();
  S.uNight.value = 1; S.uTree.value = 0;
  o.k = 1; S.uBack.value = .38;
  if (reduced()) {                                     // the new year and its lanterns, held still
    N.uClock.value = 9; N.uTurn.value = 1; S.uLit.value = 1;
    to(S.uShow, 1, .01, 0); t.addLabel('leave', 2.4); t.call(t.end, null, 2.4); to(S.uTree, 1, .01, 2.4);
    return t;
  }
  S.uPaper.value = 0;
  to(S.uShow, 1, 1.2, 0); t.fromTo(N.uClock, { value: 0 }, { value: 2.6, duration: 2.6, ease: 'none' }, .1);
  to(S.uPaper, 1, 2, 2); t.fromTo(o, { up: 0 }, { up: 1, duration: 9.2, ease: 'none' }, 0);
  to(N.uTurn, 1, 1.5, 2.9); to(N.uGlow, 1, .8, 3.7); to(N.uGlow, 0, 1.2, 4.6);
  t.addLabel('leave', 5.6);
  t.fromTo(N.uGone, { value: 0 }, { value: 2.6, duration: 2.6, ease: 'none' }, 5.6); to(S.uBack, 0, 1.6, 5.6);
  t.to(o, { k: 0, duration: 3.6, ease: 'none' }, 5.8); to(S.uTree, 1, 2.2, 6); to(S.uLit, 1, 2.6, 6.4);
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
        scene = window.makeScene($('gl'), resting);
        scene.resize(slotRect()); scene.garland(formRest());
        paintTheme(); scene.render(.016);
      }
    } catch (e) { console.warn('3D background is off:', e.message); scene = null; }
    bump(.2);
  });
  await Promise.all([fonts, three]); bump(.2);
  scene?.resize(slotRect());
  if (scene && window.makeYears) try { show = turning(); scene.render(.016); } catch (e) { console.warn('The opening is off:', e.message); show = null; scene.endOpening(); paintTheme(); }
  if (!show) await wait(Math.max(0, (reduced() ? 700 : 2200) - (performance.now() - started)));
  /* Drawing uses battery, so it is done only as often as it shows: about 30 times a second behind another page, and twice a second
     while the scene is resting (paused, or reduced motion). Any touch, key, tween or moving thing brings it back to full speed at once. */
  let owed = 0, stirred = performance.now();
  const stir = () => { stirred = performance.now(); };
  for (const x of ['pointerdown', 'pointermove', 'touchmove', 'wheel', 'keydown', 'input', 'resize']) addEventListener(x, stir, { capture: true, passive: true });
  const asleep = () => ready && resting() && !scene.moving && performance.now() - stirred > 4000 && !gsap.globalTimeline.getChildren().some(t => t.isActive());
  gsap.ticker.add((t, ms) => {
    run('frame', t);
    if (!scene || document.hidden) return;
    owed += ms;
    if (owed < ((scene.idle = asleep()) ? 500 : scene.light ? 30 : 0)) return;
    scene.render(owed / 1000); owed = 0;
  });
  if (show) {
    body.classList.add('opening');
    const skip = $('open-skip');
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

  const first = fromHash(), o = gsap.timeline(), late = show ? .5 : 0;   // the numbers go first, then the page arrives
  o.to('.word', { letterSpacing: '.16em', opacity: 0, duration: D(.9), ease: 'power2.in' }, D(.5))
    .to('.hair', { scaleX: 0, opacity: 0, duration: D(.6) }, D(.6))
    .add(() => { body.classList.remove('loading'); }, D(1.1 + late))
    .to('#loader', { opacity: 0, duration: D(1.2) }, D(1.1 + late))
    .fromTo(parts.home(), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: D(1), stagger: D(.1) }, D(1.9 + late));
  if ($('greet') && first === 'home') {                               // the greeting shares the title's place, so nothing waits for it
    gsap.set('.intro h1,#sub,#until', { opacity: 0 });
    o.fromTo('#greet', { opacity: 0, letterSpacing: '.08em' }, { opacity: 1, letterSpacing: '0em', duration: D(1.2) }, D(1.9 + late));
    gsap.timeline({ delay: D(5.4 + late) }).to('#greet', { opacity: 0, y: -14, duration: D(.8) }).fromTo('.intro h1,#sub,#until', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: D(.9), stagger: D(.1) }, '>-.25');
  } else if ($('greet')) gsap.set('#greet', { opacity: 0 });
  if (show) o.to(scene.U.uNight, { value: isNight() ? 1 : 0, duration: D(1.2) }, D(1.1 + late));
  else if (scene) o.to(scene.U.uShow, { value: 1, duration: D(1.8), ease: 'power1.inOut' }, D(1))
    .to(scene.U.uLit, { value: 1, duration: D(2.6), ease: 'power1.inOut' }, D(1.7))
    .fromTo(scene.U.uPaper, { value: 0 }, { value: 1, duration: D(2.8), ease: 'power1.inOut' }, D(1.4));   // the lanterns light up one after another
  o.add(() => { if (show) { show.kill(); show.end(); body.classList.remove('opening'); } $('loader').remove(); ready = true; if (first !== 'home') open(first); }, D(3.4 + late * .3));
}
gsap.set($('theme'), { x: 58 });
gsap.set($('close'), { scale: .4, rotation: -90 });
window.App = {
  get scene() { return scene; }, get view() { return view; }, get ready() { return ready; },
  say, focusOn, haven, lost, resting, count: 0, over, finding: false, setMode() {}, open, hooks, run, reduced, D,
};
start();
}
