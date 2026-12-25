/* The shared goals, the countdown to Christmas, the snowstorm and the golden bauble. */
{
const $ = id => document.getElementById(id), body = document.body;
const { hooks, D, reduced } = App;
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const many = n => `${n} ${n === 1 ? 'wish' : 'wishes'}`;

/* ---------- a short message in the middle of the screen ---------- */
let cheerTimer;
App.cheer = (title, text = '', ms = 6000) => {
  const c = $('cheer'); clearTimeout(cheerTimer);
  c.children[0].textContent = title; c.children[1].textContent = text;
  gsap.fromTo(c, { y: 24 }, { y: 0, autoAlpha: 1, duration: D(.7), ease: 'power3.out', overwrite: true });
  cheerTimer = setTimeout(hideCheer, ms);
};
function hideCheer() { clearTimeout(cheerTimer); gsap.to($('cheer'), { autoAlpha: 0, y: -14, duration: D(.6), overwrite: true }); }

/* ---------- celebrations wait their turn until the tree is in view ---------- */
const queue = []; let restUntil = 0;
const treeInView = () => App.ready && App.view === 'home' && !body.classList.contains('free') && !document.hidden && !document.querySelector('dialog[open]');
const free = () => treeInView() && !body.classList.contains('touring');
function pump() { if (queue.length && free() && performance.now() > restUntil) { restUntil = performance.now() + 7500; queue.shift()(); } }
function volley(n, gap = .55) { for (let i = 0; i < n; i++) gsap.delayedCall(i * gap, () => { if (treeInView()) App.scene?.firework(); }); }
function flash(k = 1) { const s = App.scene; if (s && !reduced()) gsap.timeline().to(s.U.uFlash, { value: k, duration: .5 }).to(s.U.uFlash, { value: 0, duration: 2.2 }); }

/* ---------- shared goals ---------- */
/* `next` finishes "2 more ..."; `show` turns the effect on */
const to = (u, value, s, ease = 'power1.inOut') => gsap.to(u, { value, duration: D(s), ease, overwrite: true });
const GOALS = [
  { at: 5, name: 'The star blazes', next: 'for a blazing star', show: (U, on) => to(U.uStar, on, 2.5) },
  { at: 10, name: 'Five great lights shine', next: 'for five great lights', show: (U, on) => { const a = U.uDone.value; a.forEach((_, i) => gsap.to(a, { [i]: on, duration: D(1.2), delay: D(on ? i * .35 : 0), overwrite: 'auto' })); } },
  { at: 15, name: 'A gold ribbon winds round the tree', next: 'for a ribbon of gold', show: (U, on) => to(U.uRibbon, on, 4.5) },
  { at: 20, name: 'Gifts land under the tree', next: 'for gifts under the tree', show: (U, on) => to(U.uGifts, on, 2.4, 'none') },
  { at: 25, name: 'Northern lights fill the sky', next: 'for the northern lights', show: (U, on) => to(U.uAurora, on, 5) },
  { at: 30, name: 'Fireworks over the tree', next: 'for fireworks', show: (U, on) => { works = !!on; } },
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
let wanted = 0, seen = store.get('tyg-goal');
function count(n, sure) {
  const l = level(n), next = GOALS[l], left = next && next.at - n;
  $('goal-n').textContent = next ? `${n} of ${next.at} wishes` : `${many(n)} together`;
  $('goal-next').textContent = next ? `${left} more ${next.next}` : 'Every goal reached';
  $('goal').setAttribute('aria-label', next ? `Shared goal. ${n} of ${next.at} wishes. ${left} more ${next.next}. See all goals.` : `Every shared goal reached, with ${many(n)}. See all goals.`);
  document.querySelectorAll('#goal .track i').forEach((e, i) => e.style.setProperty('--f', Math.max(0, Math.min(1, (n - (GOALS[i - 1]?.at || 0)) / 5))));
  [...$('goal-list').children].forEach((li, i) => {
    li.className = i < l ? 'done' : i === l ? 'next' : '';
    li.children[2].textContent = i < l ? 'Reached' : i === l ? `${many(left)} to go` : '';
  });
  if (!sure) return;                                   // an old list kept on the phone never sets off a celebration
  const was = seen === null ? l : Math.min(+seen, GOALS.length);
  if (l > was) queue.push(() => celebrate(level(App.count)));
  if (l !== +seen || seen === null) { seen = l; store.set('tyg-goal', l); }
  wanted = l > was ? wanted || was : queue.length ? wanted : l;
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
  const url = location.origin + location.pathname, text = `${many(App.count)} on the TYG Christmas tree so far. Add yours and help us reach the next goal!`;
  try {
    if (navigator.share) return await navigator.share({ title: 'TYG Christmas', text, url });
    await navigator.clipboard.writeText(url); $('goal-invite').textContent = 'Link copied';
    setTimeout(() => { $('goal-invite').textContent = 'Invite a friend'; }, 2500);
  } catch (e) { if (e.name !== 'AbortError') $('goal-invite').textContent = 'Copy the link from the address bar'; }
};

/* ---------- the countdown, by the clock on the phone ---------- */
const pad = n => String(n).padStart(2, '0');
let before = null;                                     // whether Christmas had not yet come at the last tick
function tick() {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth(), d = now.getDate(), box = $('until');
  const left = Math.ceil((new Date(y, 11, 25) - now) / 1000), here = m === 11 && d >= 25 || m === 0 && d <= 6;
  box.hidden = !(m === 11 || here);
  if (here) box.textContent = m === 11 && d === 25 ? 'It’s Christmas Day!' : 'Merry Christmas, TYG';
  else if (m === 11) {
    const days = Math.floor(left / 86400), t = `${pad(Math.floor(left / 3600) % 24)}:${pad(Math.floor(left / 60) % 60)}:${pad(left % 60)}`;
    box.textContent = `Christmas in ${days ? `${days} ${days === 1 ? 'day' : 'days'} ` : ''}${t}`;
  }
  const xmas = m === 11 && d === 25;
  if (xmas && (before || store.get('tyg-midnight') !== String(y)) && !queue.midnight) { queue.midnight = true; queue.unshift(() => midnight(y)); }
  before = !here && m === 11;
  if (App.scene && App.ready && here && !queue.midnight && !goldOn) { goldOn = true; to(App.scene.U.uGold, 1, 4); }
}
let goldOn = false;
function midnight(y) {
  store.set('tyg-midnight', y); queue.midnight = false; before = false; goldOn = true;
  const s = App.scene;
  App.fanfare(); setTimeout(App.fanfare, 1100);
  App.cheer('Merry Christmas, TYG!', 'It’s Christmas Day', 7000);
  if (!s) return;
  flash(1.4); to(s.U.uGold, 1, 3);
  if (!reduced()) {
    const [x, y0] = s.starAt; s.firework(x, y0, 3, 3); s.firework(x, y0, 2.1, 0);
    gsap.fromTo(s.U.uStar, { value: 1.8 }, { value: lit > 0 ? 1 : 0, duration: 7, ease: 'power1.in' });
    gsap.delayedCall(.9, () => volley(9, .6));
  }
}

/* ---------- snowstorm: the snowflake button waits for one shake of the phone ---------- */
/* '' is off, 'waiting' is ready for a shake, 'blowing' is the storm itself. The button stays lit until it is off again. */
let storm = '', jolts = [], prev = null, noShake;
function setStorm(now) {
  storm = now; clearTimeout(noShake);
  const b = $('storm'); b.setAttribute('aria-pressed', !!now);
  b.setAttribute('aria-label', now === 'waiting' ? 'Cancel the snowstorm' : now ? 'Snowstorm' : 'Start a snowstorm');
}
function snowstorm() {
  const s = App.scene; if (!s) return setStorm('');
  if (storm) hideCheer();                              // the words asking for a shake
  setStorm('blowing'); App.coverInSnow();
  if (reduced()) return setStorm('');
  s.spin(2.4);
  [7, 5, 6, 3, 4, 1].forEach((n, i) => App.chime(n, i * .16, .07));
  gsap.timeline({ onComplete: setStorm, onCompleteParams: [''] }).to(s.U.uStorm, { value: 1, duration: 1.1, ease: 'power2.out' }).to(s.U.uStorm, { value: 0, duration: 3.2, ease: 'power1.in' }, 4.2);
}
addEventListener('devicemotion', e => {                // Android sends this straight away, an iPhone only after the question below
  const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
  if (prev && storm === 'waiting') {
    const t = performance.now(), j = Math.abs(a.x - prev[0]) + Math.abs(a.y - prev[1]) + Math.abs(a.z - prev[2]);
    if (j > 16) { jolts = jolts.filter(q => t - q < 900); jolts.push(t); if (jolts.length >= 4 && treeInView()) snowstorm(); }
  }
  prev = [a.x, a.y, a.z];
});
$('storm').onclick = async () => {
  if (storm === 'blowing') return;
  if (storm) { setStorm(''); return App.cheer('Snowstorm cancelled', '', 2000); }
  if (!matchMedia('(pointer:coarse)').matches) return snowstorm();   // a computer can't be shaken
  jolts = []; prev = null; setStorm('waiting');
  let answer = 'granted';
  try { answer = await window.DeviceMotionEvent?.requestPermission?.() ?? answer; } catch (e) { answer = 'denied'; }
  if (storm !== 'waiting') return;
  if (answer !== 'granted') { setStorm(''); return App.cheer('Shaking is not allowed yet', 'Close this page fully, open it again and allow motion', 5000); }
  App.cheer('Now shake your phone', 'One good shake starts the snowstorm', 60000);   // stays until the shake, a second press, or another page
  noShake = setTimeout(() => { if (storm === 'waiting' && !prev) snowstorm(); }, 2500);   // no motion sensor on this device
};

const stopWaiting = () => { if (storm === 'waiting') { setStorm(''); hideCheer(); } };
hooks.open.push(stopWaiting); hooks.mode.push(m => { if (m) stopWaiting(); });

/* ---------- the golden bauble ---------- */
hooks.secret.push(() => {
  App.fanfare(); flash(1);
  $('gold-text').textContent = window.TYG.goldenMessage;
  setTimeout(() => { if (!document.querySelector('dialog[open]')) $('gold').showModal(); }, reduced() ? 0 : 900);
});

/* ---------- once a second ---------- */
let sec = 0;
tick();
setInterval(() => {
  tick(); if (!App.ready) return;
  if (!queue.length && lit !== wanted) light(wanted);
  pump();
  if (works && ++sec % 6 === 0 && treeInView()) volley(2, .7);
}, 1000);
}
