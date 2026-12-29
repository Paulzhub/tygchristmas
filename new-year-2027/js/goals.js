/* The shared goals, the countdown to the new year, the fireworks and the golden lantern. */
{
const $ = id => document.getElementById(id), body = document.body;
const { hooks, D, reduced, resting } = App;
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const many = n => `${n} ${n === 1 ? 'wish' : 'wishes'}`;

/* ---------- a short message in the middle of the screen ---------- */
let cheerTimer;
App.cheer = (title, text = '', ms = 6000) => {
  const c = $('cheer'); clearTimeout(cheerTimer);
  App.say(text ? `${title}. ${text}` : title); c.children[0].textContent = title; c.children[1].textContent = text;
  gsap.fromTo(c, { y: 24 }, { y: 0, autoAlpha: 1, duration: D(.7), ease: 'power3.out', overwrite: true });
  cheerTimer = setTimeout(hideCheer, ms);
};
function hideCheer() { clearTimeout(cheerTimer); gsap.to($('cheer'), { autoAlpha: 0, y: -14, duration: D(.6), overwrite: true }); }

/* ---------- celebrations wait their turn until the hilltop is in view ---------- */
const queue = []; let restUntil = 0;
const inView = () => App.ready && App.view === 'home' && !body.classList.contains('free') && !document.hidden && !document.querySelector('dialog[open]');
const free = () => inView() && !body.classList.contains('touring');
function pump() { if (queue.length && free() && performance.now() > restUntil) { restUntil = performance.now() + 7500; queue.shift()(); } }
function volley(n, gap = .55) { for (let i = 0; i < n; i++) gsap.delayedCall(i * gap, () => { if (inView()) App.scene?.firework(); }); }
function flash(k = 1) { const s = App.scene; if (s && !resting()) gsap.timeline().to(s.U.uFlash, { value: k, duration: .5 }).to(s.U.uFlash, { value: 0, duration: 2.2 }); }

/* ---------- shared goals ---------- */
/* `next` finishes "2 more ..."; `show` turns the effect on */
const to = (u, value, s, ease = 'power1.inOut') => gsap.to(u, { value, duration: D(s), ease, overwrite: true });
const GOALS = [
  { at: 3, name: 'Light breaks behind the cross', next: 'for light behind the cross', show: (U, on) => to(U.uStar, on, 2.5) },
  { at: 6, name: 'Five great lights shine', next: 'for five great lights', show: (U, on) => { const a = U.uDone.value; a.forEach((_, i) => gsap.to(a, { [i]: on, duration: D(1.2), delay: D(on ? i * .35 : 0), overwrite: 'auto' })); } },
  { at: 9, name: 'A path of light climbs the hill', next: 'for a path of light', show: (U, on) => to(U.uPath, on, 4.5) },
  { at: 12, name: 'Lamps light the whole valley', next: 'to light the valley', show: (U, on) => to(U.uValley, on, 4) },
  { at: 16, name: 'Northern lights fill the sky', next: 'for the northern lights', show: (U, on) => to(U.uAurora, on, 5) },
  { at: 20, name: 'Fireworks over the valley', next: 'for fireworks', show: (U, on) => { works = !!on; } },
];
let works = false, lit = 0;
const level = n => GOALS.filter(g => n >= g.at).length;
function light(l) {
  if (!App.scene || l === lit) return;
  GOALS.forEach((g, i) => { if ((i < l) !== (i < lit)) g.show(App.scene.U, i < l ? 1 : 0); });
  lit = l;
}
$('goal-list').append(...GOALS.map(g => {
  const li = document.createElement('li'), n = document.createElement('b'), t = document.createElement('span'), s = document.createElement('small');
  n.textContent = g.at; t.textContent = g.name; li.append(n, t, s); return li;
}));
let wanted = 0, seen = store.get('tyg-goal-' + window.SITE.event);
function count(n, sure, down) {
  const unknown = !n && !sure;                         // no list yet, so 0 would be a guess
  const l = level(n), next = GOALS[l], left = next && next.at - n;
  $('goal-n').textContent = next ? `${n} of ${next.at} wishes` : `${many(n)} together`;
  $('goal-next').textContent = next ? `${left} more ${next.next}` : 'Every goal reached';
  $('goal').setAttribute('aria-label', next ? `Shared goal. ${n} of ${next.at} wishes. ${left} more ${next.next}. See all goals.` : `Every shared goal reached, with ${many(n)}. See all goals.`);
  if (unknown) {
    $('goal-n').textContent = 'Shared goal'; $('goal-next').textContent = down ? 'The wishes could not load' : 'Loading the wishes';
    $('goal').setAttribute('aria-label', `Shared goal. ${$('goal-next').textContent}. See all goals.`);
  }
  document.querySelectorAll('#goal .track i').forEach((e, i) => e.style.setProperty('--f', Math.max(0, Math.min(1, (n - (GOALS[i - 1]?.at || 0)) / (GOALS[i].at - (GOALS[i - 1]?.at || 0))))));
  [...$('goal-list').children].forEach((li, i) => {
    li.className = i < l ? 'done' : i === l ? 'next' : '';
    li.children[2].textContent = unknown ? '' : i < l ? 'Reached' : i === l ? `${many(left)} to go` : '';
  });
  if (!sure) return;                                   // an old list kept on the phone never sets off a celebration
  const was = seen === null ? l : Math.min(+seen, GOALS.length);
  if (l > was && !App.over) queue.push(() => celebrate(level(App.count)));
  if (l !== +seen || seen === null) { seen = l; store.set('tyg-goal-' + window.SITE.event, l); }
  wanted = l > was && !App.over ? wanted || was : queue.length ? wanted : l;
}
function celebrate(l) {
  wanted = l; if (!l) return;
  const g = GOALS[l - 1], n = GOALS[l];
  App.fanfare(); flash(1); volley(4); light(l);
  App.cheer(`${g.at} wishes! ${g.name}`, n ? `Next goal: ${n.at} wishes ${n.next}` : 'We reached every goal together');
}
hooks.count.push(count); count(App.count, false);

$('goal').onclick = () => { if (App.ready && App.view === 'home') $('goals').showModal(); };
$('goal-wish').onclick = () => { $('goals').close(); App.open('wish', document.querySelector('.go.main')); };
$('goal-tour').onclick = () => { $('goals').close(); App.tour?.(); };
$('goal-invite').onclick = async () => {
  const url = new URL('../', location.href).href, text = `${many(App.count)} for the TYG New Year 2027 so far. Add yours and help us reach the next goal!`;
  try {
    if (navigator.share) return await navigator.share({ title: 'TYG New Year 2027', text, url });
    await navigator.clipboard.writeText(url); $('goal-invite').textContent = 'Link copied';
    setTimeout(() => { $('goal-invite').textContent = 'Invite a friend'; }, 2500);
  } catch (e) { if (e.name !== 'AbortError') $('goal-invite').textContent = 'Copy the link from the address bar'; }
};

/* ---------- the countdown, by the clock on the phone ---------- */
const pad = n => String(n).padStart(2, '0'), TURN = new Date(...window.SITE.turns), YEAR = window.SITE.years[1];
const SEEN = 'tyg-turned';
let before = null, goldOn = false;                     // before: whether the new year had not yet come at the last tick
function tick() {
  const left = Math.ceil((TURN - Date.now()) / 1000), here = left <= 0, box = $('until');
  box.hidden = App.over;
  if (here) box.textContent = 'Happy New Year, TYG';
  else {
    const days = Math.floor(left / 86400), t = `${pad(Math.floor(left / 3600) % 24)}:${pad(Math.floor(left / 60) % 60)}:${pad(left % 60)}`;
    box.textContent = `${YEAR} in ${days ? `${days} ${days === 1 ? 'day' : 'days'} ` : ''}${t}`;
  }
  // at midnight, and once for anyone who first opens the site on New Year's Day or the day after
  if (here && !App.over && left > -172800 && (before || store.get(SEEN) !== YEAR) && !queue.midnight) { queue.midnight = true; queue.unshift(midnight); }
  before = !here;
  if (App.scene && App.ready && here && !queue.midnight && !goldOn) { goldOn = true; to(App.scene.U.uGold, 1, 4); }
}
function midnight() {
  store.set(SEEN, YEAR); queue.midnight = false; before = false; goldOn = true;
  const s = App.scene;
  App.fanfare(); setTimeout(App.fanfare, 1100);
  App.cheer('Happy New Year, TYG!', `Welcome, ${YEAR}`, 9000);
  if (!s) return;
  restUntil = performance.now() + 20000;
  flash(1.4); to(s.U.uGold, 1, 3);
  if (!resting()) {
    const [x, y] = s.crossAt; s.firework(x, y + .6, 3, 0); s.firework(x, y + .6, 2.1, 1);
    gsap.fromTo(s.U.uStar, { value: 1.8 }, { value: lit > 0 ? 1 : 0, duration: 7, ease: 'power1.in' });
    gsap.delayedCall(.9, () => volley(24, .55));
    finale(s);
  }
}
/* The page steps aside, the lanterns all rise, the view opens out over the lake, and gold sparks write the new year */
function finale(s) {
  const f = s.finale(), N = f.U, soft = 'sine.inOut', t = gsap.timeline({ onComplete: end });
  let over = false;
  function end() { if (over) return; over = true; t.kill(); f.end(); body.classList.remove('finale'); hooks.open.splice(hooks.open.indexOf(end), 1); removeEventListener('pointerdown', hurry); gsap.to(s.zoom, { z: 1, x: 0, y: 0, duration: 1.2, ease: 'power2.inOut', overwrite: true }); }
  const hurry = () => { if (t.time() > 1.5) t.timeScale(4); };          // a tap brings the page back sooner
  body.classList.add('finale'); hooks.open.push(end); addEventListener('pointerdown', hurry);
  gsap.killTweensOf(s.zoom);
  t.to(s.zoom, { ...f.view, duration: 4.5, ease: 'power2.inOut' }, 0).to(f.lift, { k: 1, duration: 13, ease: soft }, .6)
    .fromTo(N.uClock, { value: 0 }, { value: 2.6, duration: 3.4, ease: 'none' }, 2.2).to(N.uGlow, { value: 1, duration: 1.2 }, 5).to(N.uGlow, { value: 0, duration: 1.5 }, 7)
    .fromTo(N.uGone, { value: 0 }, { value: 2.6, duration: 3, ease: 'none' }, 10.6)
    .to(s.zoom, { z: 1, x: 0, y: 0, duration: 4, ease: 'power2.inOut' }, 11.4).add(() => body.classList.remove('finale'), 13.6);
}

/* ---------- fireworks whenever someone asks for them ---------- */
let bursting = false;
function setBurst(on) { bursting = on; $('fireworks').setAttribute('aria-pressed', on); }
$('fireworks').onclick = () => {
  if (bursting || !App.scene) return;
  if (resting()) return App.cheer('Fireworks are resting', reduced() ? 'Your phone is set to reduce motion' : 'Press play beside the hill first', 5000);
  setBurst(true); flash(.5);
  [7, 5, 6, 3, 4, 1].forEach((n, i) => App.chime(n, i * .3, .07));
  volley(7, .5); gsap.delayedCall(5.5, setBurst, [false]);
};

/* ---------- the golden lantern ---------- */
hooks.secret.push(() => {
  App.fanfare(); flash(1);
  $('gold-text').textContent = window.SITE.goldenMessage;
  setTimeout(() => { if (!document.querySelector('dialog[open]')) $('gold').showModal(); }, reduced() ? 0 : 900);
});

/* ---------- once a second ---------- */
let sec = 0;
if (App.over) $('sub').textContent = 'A memory from January 2027';
tick();
setInterval(() => {
  tick(); if (!App.ready) return;
  if (!queue.length && lit !== wanted) light(wanted);
  pump();
  if (works && ++sec % 6 === 0 && inView()) volley(2, .7);
}, 1000);
}
