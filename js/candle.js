/* Candlelight: the tree dims and one candle lights the screen. A finger moves the flame like moving air,
   a quick swipe puts it out, and a tap lights it again. The candle itself is drawn in scene.js. */
{
const $ = id => document.getElementById(id), { hooks, D, reduced } = App, bar = $('candlebar');
let on = false, lit = true, lean = 0, speed = 0, wind = 0, start = null, last = null, lock = null;

function tell(text, ms = 6500) {                       // the words fade, so the candle can stay on its own
  bar.textContent = text;
  gsap.killTweensOf(bar); gsap.timeline().to(bar, { autoAlpha: 1, duration: D(.8) }).to(bar, { autoAlpha: 0, duration: D(1.2) }, ms / 1000);
}
async function awake() {                               // keep the screen on while the candle burns
  try { if (on && !document.hidden) { const l = await navigator.wakeLock?.request('screen'); if (on) lock = l; else l?.release(); } } catch (e) {}
}
document.addEventListener('visibilitychange', awake);

function light() { lit = true; App.scene.U.uOut.value = 99; gsap.to(App.scene.U.uFlame, { value: 1, duration: D(1.4), ease: 'back.out(1.6)', overwrite: true }); App.chime(5); App.chime(7, .2); }
function putOut(push) {
  lit = false; speed += push * 9;
  gsap.to(App.scene.U.uFlame, { value: 0, duration: D(.32), ease: 'power2.in', overwrite: true });
  App.scene.U.uOut.value = reduced() ? 99 : 0;
  tell('Tap to light it again');
}
$('candle').onclick = () => { if (App.scene && App.view === 'home') App.setMode('candle'); };
hooks.mode.push((m, was) => {
  const U = App.scene?.U; if (!U) return;
  if (m === 'candle') {
    on = true; lit = true; lean = speed = wind = 0; U.uFlame.value = 0; U.uOut.value = 99;
    gsap.to(U.uCandle, { value: 1, duration: D(1.8), ease: 'power1.inOut', overwrite: true });
    gsap.delayedCall(D(1.1), () => { if (on) light(); });
    tell('Touch the flame to move it. Swipe to put it out.', 7500); awake();
  } else if (was === 'candle') {
    on = false; lock?.release().catch(() => {}); lock = null;
    gsap.killTweensOf(bar); gsap.to(bar, { autoAlpha: 0, duration: D(.4) });
    gsap.to(U.uCandle, { value: 0, duration: D(1.3), ease: 'power1.inOut', overwrite: true });
  }
});
hooks.candle.push((what, x, y, t) => {
  if (what === 'down') { start = { x, y, t, far: 0 }; last = { x, y, t }; return; }
  if (!start) return;
  start.far = Math.max(start.far, Math.hypot(x - start.x, y - start.y));
  if (what === 'move') {
    // moving air: stronger near the flame, and it follows the finger
    const ms = Math.max(4, t - last.t), v = (x - last.x) / ms, near = Math.exp(-(((x - innerWidth / 2) / 150) ** 2 + ((y - innerHeight * .57) / 190) ** 2));
    wind = Math.max(-1.5, Math.min(1.5, wind * .6 + v * 2.2 * (.25 + near) + Math.sign(innerWidth / 2 - x) * near * .10));
    last = { x, y, t };
    return;
  }
  const ms = Math.max(1, t - start.t), quick = start.far > 70 && start.far / ms > .7, tap = start.far < 14 && ms < 500, push = Math.sign(x - start.x) || 1;
  start = null;
  if (lit && quick) putOut(push); else if (!lit && tap) light();
});
let then = 0;
hooks.frame.push(t => {
  const dt = Math.min(.04, t - then); then = t;
  if (!App.scene || App.scene.U.uCandle.value < .002) return;
  speed += ((wind - lean) * 46 - speed * 5.5) * dt; lean = Math.max(-1.5, Math.min(1.5, lean + speed * dt)); wind *= Math.exp(-dt * 4.5);
  App.scene.U.uLean.value = reduced() ? 0 : lean;
});
}
