/* For an occasion: the shared goals, and fireworks whenever someone asks for them. The TYG page does not use this file. */
{
const $ = id => document.getElementById(id), body = document.body;
const W = window.SITE.words;
const { hooks, D, reduced, resting } = App;
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const many = n => `${n} ${n === 1 ? W.one : W.many}`;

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
  $('goal-n').textContent = next ? `${n} of ${next.at} ${W.many}` : `${many(n)} together`;
  $('goal-next').textContent = next ? `${left} more ${next.next}` : 'Every goal reached';
  $('goal').setAttribute('aria-label', next ? `Shared goal. ${n} of ${next.at} ${W.many}. ${left} more ${next.next}. See all goals.` : `Every shared goal reached, with ${many(n)}. See all goals.`);
  if (unknown) {
    $('goal-n').textContent = 'Shared goal'; $('goal-next').textContent = down ? `The ${W.many} could not load` : `Loading the ${W.many}`;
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
  App.cheer(`${g.at} ${W.many}! ${g.name}`, n ? `Next goal: ${n.at} ${W.many} ${n.next}` : 'We reached every goal together');
}
hooks.count.push(count); count(App.count, false);

$('goal').onclick = () => { if (App.ready && App.view === 'home') $('goals').showModal(); };
$('goal-wish').onclick = () => { $('goals').close(); App.open('wish', document.querySelector('.go.main')); };
$('goal-tour').onclick = () => { $('goals').close(); App.tour?.(); };
$('goal-invite').onclick = async () => {
  const url = new URL('../', location.href).href, text = `${many(App.count)} for ${window.SITE.title} so far. Add yours and help us reach the next goal!`;
  try {
    if (navigator.share) return await navigator.share({ title: window.SITE.title, text, url });
    await navigator.clipboard.writeText(url); $('goal-invite').textContent = 'Link copied';
    setTimeout(() => { $('goal-invite').textContent = 'Invite a friend'; }, 2500);
  } catch (e) { if (e.name !== 'AbortError') $('goal-invite').textContent = 'Copy the link from the address bar'; }
};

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

/* For an occasion's own celebration, such as a countdown: put it at the front of `queue` and it runs once the hilltop is in view.
   new-year-2027/js/goals.js has a countdown and a finale to copy from. */
App.party = { queue, volley, flash, wait: ms => { restUntil = performance.now() + ms; } };

/* ---------- once a second ---------- */
let sec = 0;
setInterval(() => {
  if (!App.ready) return;
  if (!queue.length && lit !== wanted) light(wanted);
  pump();
  if (works && ++sec % 6 === 0 && inView()) volley(2, .7);
}, 1000);
}
