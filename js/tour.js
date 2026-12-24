/* The walkthrough on a first visit: install the app, pinch into the tree, write a name.
   Each step lights up the real control, and doing the thing moves it on. */
{
const $ = id => document.getElementById(id), body = document.body, spot = $('spot'), card = $('tour');
const { hooks, D } = App, touch = matchMedia('(pointer:coarse)').matches;
if (!touch) $('sub').textContent = 'Double-click to zoom into the tree';
const seen = () => { try { return localStorage.getItem('tyg-tour'); } catch (e) { return '1'; } };
const STEPS = {
  install: { on: 'install', title: 'Install the app', text: 'Tap the lit button to put TYG Christmas on your home screen, so it opens like an app.' },
  zoom: { on: 'slot', title: touch ? 'Pinch to zoom into the tree' : 'Double-click to zoom into the tree', text: touch ? 'Try it now. Spread two fingers on the tree, or tap it twice.' : 'Try it now. Double-click anywhere on the tree.' },
  write: { on: 'write', title: 'Write a name with your finger', text: 'Tap the lit pencil, then write a friend’s name in copper dust.' },
  share: { on: 'share-ink', title: 'Send it to them', text: 'Tap Share to send your picture, or Save to keep it. Tap the cross when you’re finished.' },
};
let list = [], n = -1, target = null, busy = false, timer;
App.touring = false;
const step = () => STEPS[list[n]];
const others = () => [...document.querySelectorAll('.menu,#theme,#tools>button')].filter(e => e !== target);

function place() {
  if (!App.touring || !target) return;
  const r = target.getBoundingClientRect(), pad = target.id === 'slot' ? 0 : 7, round = target.id === 'slot' ? 22 : 40;
  spot.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px;border-radius:${round}px`;
  const h = card.offsetHeight, w = card.offsetWidth, below = r.bottom + 18, fits = below + h < innerHeight - 12;
  const side = !fits && r.top - h - 18 < 12;            // no room above or below: sit in the middle of the lower edge
  card.style.top = Math.max(12, side ? innerHeight - h - 16 : fits ? below : r.top - h - 18) + 'px';
  card.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + 'px';
}
function show(i) {
  n = i; busy = false; clearTimeout(timer);
  if (n >= list.length) return end();
  const s = step(), main = list.filter(k => k !== 'share');
  target = $(s.on);
  $('tour-n').textContent = list[n] === 'share' ? '' : `${n + 1} of ${main.length}`;
  $('tour-title').textContent = s.title; $('tour-text').textContent = s.text;
  const last = list[n] === 'write' || list[n] === 'share';
  $('tour-next').textContent = last ? 'Done' : 'Next'; $('tour-skip').hidden = last;
  document.querySelectorAll('[data-off]').forEach(e => { e.inert = false; delete e.dataset.off; });
  others().forEach(e => { e.inert = true; e.dataset.off = ''; });
  place();
  gsap.to([spot, card], { autoAlpha: 1, duration: D(.5), overwrite: true });
  $('tour-title').focus({ preventScroll: true });
}
const hide = () => gsap.to([spot, card], { autoAlpha: 0, duration: D(.3), overwrite: true });
function start() {
  if (App.touring || App.view !== 'home') return;
  list = [!$('install').hidden && 'install', App.scene && 'zoom', App.scene && 'write'].filter(Boolean);
  if (!list.length) return;
  App.touring = true; body.classList.add('touring'); App.setMode(''); show(0);
}
function end() {
  if (!App.touring) return;
  App.touring = false; body.classList.remove('touring'); target = null; n = -1; clearTimeout(timer); hide();
  document.querySelectorAll('[data-off]').forEach(e => { e.inert = false; delete e.dataset.off; });
  try { localStorage.setItem('tyg-tour', '1'); } catch (e) {}
  setTimeout(() => App.giftsWaiting?.(), 1500);
}
App.tour = start;
$('tour-skip').onclick = end;
$('tour-next').onclick = () => { if (busy) return; if (list[n] === 'zoom') App.setMode(''); if (list[n] === 'write' || list[n] === 'share') end(); else show(n + 1); };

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
    if (m === 'zoom') { busy = true; hide(); timer = setTimeout(() => { App.setMode(''); }, 3200); }
    else if (was === 'zoom') { clearTimeout(timer); timer = setTimeout(() => { if (App.touring) show(n + 1); }, D(1) * 1000); }
  } else if (list[n] === 'write' && m === 'write') { busy = true; hide(); }
  else if (was === 'write') end();
});
hooks.ink.push(what => {
  if (!App.touring) return;
  if (what === 'down') clearTimeout(timer);
  else if (what === 'up' && list[n] === 'write') { clearTimeout(timer); timer = setTimeout(() => { if (App.touring && body.classList.contains('writing')) { list.push('share'); show(n + 1); } }, 1500); }
  if (what === 'down' && list[n] === 'share') hide();  // they went on writing: get out of the way
});
hooks.open.push(name => { if (name !== 'home') end(); });
addEventListener('resize', () => requestAnimationFrame(place));

const first = setInterval(() => {
  if (!App.ready) return;
  if (seen()) return clearInterval(first);
  if (App.view === 'home' && !document.querySelector('dialog[open]')) { clearInterval(first); setTimeout(start, 500); }
}, 200);
}
