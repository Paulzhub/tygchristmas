/* Only on the TYG page: the lamps in the valley are always lit. */
{
const { D } = App;
const lamps = setInterval(() => {
  if (!App.ready) return;
  clearInterval(lamps); if (!App.scene) return;
  const { uValley, uStar } = App.scene.U;
  gsap.to(uValley, { value: 1, duration: D(4), ease: 'power1.inOut' }); gsap.to(uStar, { value: .55, duration: D(2.5), ease: 'power1.inOut' });
}, 200);
}
