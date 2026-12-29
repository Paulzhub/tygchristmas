/* The walkthrough on the first visit of every occasion: install the app, come closer and look round, tilt the phone, set off fireworks, write a name, leave a wish.
   Each step lights up the real control, and doing the thing moves it on. */
{
const $ = id => document.getElementById(id), body = document.body, spot = $('spot'), card = $('tour');
const { hooks, D } = App, touch = matchMedia('(pointer:coarse)').matches;
if ($('sub') && !touch && !App.over) $('sub').textContent = 'Double-click to come closer';
const KEY = 'tyg-tour-' + window.SITE.event;   // a new occasion shows it again
const seen = () => { try { return localStorage.getItem(KEY); } catch (e) { return '1'; } };
const STEPS = {
  install: { on: 'install', title: 'Install the app', text: 'Tap the lit button to put TYG on your home screen, so it opens like an app.' },
  zoom: { on: 'slot', title: touch ? 'Pinch to come closer' : 'Double-click to come closer', text: touch ? 'Try it now. Spread two fingers on the hilltop, or tap it twice. Then drag sideways to look all the way round.' : 'Try it now. Double-click anywhere on the hilltop, then drag sideways to look all the way round.' },
  tilt: { get on() { return App.tilts === 'ask' ? 'look' : 'slot'; }, title: 'Tilt your phone', get text() { return App.tilts === 'ask' ? 'Tap the lit button and choose Allow. Then lean your phone from side to side to look around.' : 'Try it now. Lean your phone gently from side to side, and the hilltop moves with you.'; } },
  fireworks: { on: 'fireworks', title: 'Set off fireworks', text: 'Tap the lit button to light up the sky over the lake.' },
  write: { on: 'write', title: 'Write a name with your finger', text: 'Tap the lit pencil, then write a friend’s name in gold dust.' },
  share: { on: 'share-ink', title: 'Send it to them', text: 'Tap Share to send your picture, or Save to keep it. Tap the cross when you’re finished.' },
  wish: { on: 'leave', title: 'Now leave a ' + window.SITE.words.one, text: 'This is what the site is for. Write to one friend or to everyone, and your name goes up on a lantern.', next: 'Leave a ' + window.SITE.words.one, skip: 'Later' },
};
let list = [], n = -1, target = null, busy = false, timer;
App.touring = false;
const step = () => STEPS[list[n]];
const others = () => [...document.querySelectorAll('.intro,.menu>*,#theme,#still,#peek,#tools>button')].filter(e => e !== target);

function place() {
  if (!App.touring || !target) return;
  const r = target.getBoundingClientRect(), pad = target.id === 'slot' ? 0 : 7, round = target.id === 'slot' ? 22 : target.id === 'leave' ? 20 : 40;
  spot.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px;border-radius:${round}px`;
  const room = innerWidth - r.right - 36, beside = target.id === 'leave' && innerWidth > innerHeight && room >= 250;   // a phone held sideways: next to the button, not over it
  card.style.width = beside ? Math.min(340, room) + 'px' : '';
  const h = card.offsetHeight, w = card.offsetWidth, below = r.bottom + 18, fits = below + h < innerHeight - 12;
  const side = !fits && r.top - h - 18 < 12;            // no room above or below: sit in the middle of the lower edge
  card.style.top = Math.max(12, side ? innerHeight - h - 16 : fits ? below : r.top - h - 18) + 'px';
  card.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + 'px';
  if (beside) { card.style.left = r.right + 22 + 'px'; card.style.top = Math.max(12, Math.min(innerHeight - h - 12, r.top + r.height / 2 - h / 2)) + 'px'; }
}
function show(i) {
  n = i; busy = false; clearTimeout(timer);
  if (n >= list.length) return end();
  const s = step(), main = list.filter(k => k !== 'share');
  target = $(s.on);
  $('tour-n').textContent = list[n] === 'share' ? '' : `${main.indexOf(list[n]) + 1} of ${main.length}`;
  $('tour-title').textContent = s.title; $('tour-text').textContent = s.text;
  $('tour-next').textContent = s.next || 'Next'; $('tour-skip').textContent = s.skip || 'Skip';
  document.querySelectorAll('[data-off]').forEach(e => { e.inert = false; delete e.dataset.off; });
  others().forEach(e => { e.inert = true; e.dataset.off = ''; });
  place();
  gsap.to([spot, card], { autoAlpha: 1, duration: D(.5), overwrite: true });
  if (document.activeElement !== document.body) document.activeElement.blur();
  App.focusOn($('tour-title'));
}
const hide = () => gsap.to([spot, card], { autoAlpha: 0, duration: D(.3), overwrite: true });
function start() {
  if (App.touring || App.view !== 'home') return;
  list = [!$('install').hidden && 'install', App.scene && 'zoom', App.scene && App.tilts && 'tilt', App.scene && $('fireworks') && !matchMedia('(prefers-reduced-motion:reduce)').matches && 'fireworks', App.scene && 'write', !App.over && 'wish'].filter(Boolean);
  if (!list.length) return;
  App.touring = true; body.classList.add('touring'); App.setMode(''); show(0);
}
function end() {
  if (!App.touring) return;
  App.touring = false; body.classList.remove('touring'); target = null; n = -1; clearTimeout(timer); hide();
  document.querySelectorAll('[data-off]').forEach(e => { e.inert = false; delete e.dataset.off; });
  if (App.view === 'home' && !body.classList.contains('free')) { document.activeElement.blur(); App.focusOn(App.haven()); }
  try { localStorage.setItem(KEY, '1'); } catch (e) {}
  setTimeout(() => App.giftsWaiting?.(), 1500);
}
App.tour = start;
$('tour-skip').onclick = end;
$('tour-next').onclick = () => {
  if (busy) return;
  if (list[n] === 'wish') { const b = target; end(); return b.click(); }
  const to = n + 1; App.setMode(''); show(to);
};

/* Only the lit control and the card can be used while a step is showing */
const allowed = e => {
  if (!App.touring || e.target.closest?.('#tour,dialog')) return true;
  if (list[n] === 'zoom') return !e.target.closest('button') || e.target.closest('#close');
  if (body.classList.contains('writing')) return true;
  return target?.contains(e.target);
};
for (const t of ['pointerdown', 'click']) addEventListener(t, e => { if (!allowed(e)) { e.stopPropagation(); e.preventDefault(); } }, true);
addEventListener('keydown', e => { if (e.key === 'Escape' && App.touring && !document.querySelector('dialog[open]')) end(); });

$('install').addEventListener('click', async () => {
  if (!App.touring || busy) return;
  busy = true; hide(); await App.install();
  if (App.touring && list[n] === 'install') show(n + 1);
});
hooks.mode.push((m, was) => {
  if (!App.touring) return;
  if (list[n] === 'zoom') {
    if (m === 'zoom') { busy = true; hide(); linger(5500); }
    else if (was === 'zoom') { clearTimeout(timer); timer = setTimeout(() => { if (App.touring) show(n + 1); }, D(1) * 1000); }
  } else if (list[n] === 'write' && m === 'write') { busy = true; hide(); }
  else if (was === 'write') { clearTimeout(timer); timer = setTimeout(() => { if (App.touring) show(n + 1); }, D(1) * 1000); }
});
/* While they are looking round, the walkthrough waits; it goes on a moment after the last touch */
const linger = ms => { clearTimeout(timer); timer = setTimeout(() => App.setMode(''), ms); };
const looking = () => App.touring && busy && list[n] === 'zoom' && body.classList.contains('free');
addEventListener('pointerdown', () => { if (looking()) clearTimeout(timer); });
addEventListener('pointerup', () => { if (looking()) linger(3500); });
const onward = (k, ms) => { busy = true; hide(); clearTimeout(timer); timer = setTimeout(() => { if (App.touring && list[n] === k) show(n + 1); }, ms); };
$('fireworks')?.addEventListener('click', () => { if (App.touring && !busy && list[n] === 'fireworks') onward('fireworks', 4500); });
hooks.tilt.push(ok => { if (App.touring && list[n] === 'tilt') onward('tilt', ok === 'granted' ? 5000 : 300); });
hooks.ink.push(what => {
  if (!App.touring) return;
  if (what === 'down') clearTimeout(timer);
  else if (what === 'up' && list[n] === 'write') { clearTimeout(timer); timer = setTimeout(() => { if (App.touring && body.classList.contains('writing')) { list.splice(n + 1, 0, 'share'); show(n + 1); } }, 1500); }
  if (what === 'down' && list[n] === 'share') hide();  // they went on writing: get out of the way
});
hooks.open.push(name => { if (name !== 'home') end(); });
addEventListener('resize', () => requestAnimationFrame(place));

const first = setInterval(() => {
  if (!App.ready) return;
  if (seen() || App.over) return clearInterval(first);
  if (App.view === 'home' && !document.querySelector('dialog[open]')) { clearInterval(first); setTimeout(start, 500); }
}, 200);
}
