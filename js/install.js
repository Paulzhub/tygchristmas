/* Installing to the home screen, and keeping the site usable offline. */
{
const b = document.getElementById('install'), how = document.getElementById('how');
let ask = null;
const installed = matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (iphone && !installed) b.hidden = false;            // Safari has no install prompt, so show the steps
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; b.hidden = false; });
addEventListener('appinstalled', () => { b.hidden = true; });
b.onclick = async () => {
  if (!ask) return how.showModal();
  ask.prompt(); const r = await ask.userChoice; ask = null; if (r.outcome === 'accepted') b.hidden = true;
};
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('Offline use is off:', e.message));
}
