/* Installing to the home screen, and keeping the site usable offline. */
{
const b = document.getElementById('install'), how = document.getElementById('how');
let ask = null;
const ua = navigator.userAgent;
const installed = matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
const iphone = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), android = /Android/.test(ua);
document.getElementById('how-iphone').hidden = !iphone; document.getElementById('how-android').hidden = iphone;
/* iPhones have no install box, and Chrome only offers one after a tap and about 30 seconds, so until then show the steps */
if ((iphone || android) && !installed) b.hidden = false;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (!installed) b.hidden = false; });
addEventListener('appinstalled', () => { b.hidden = true; });
/* Resolves when the person has finished with the install box or the steps */
App.install = async () => {
  if (!ask) { how.showModal(); return new Promise(r => how.addEventListener('close', r, { once: true })); }
  const box = ask; ask = null;
  box.prompt(); const r = await box.userChoice; if (r.outcome === 'accepted') b.hidden = true;
};
b.onclick = () => { if (!App.touring) App.install(); };
/* The offline copy waits until the site is open, so that it never slows the opening down */
if ('serviceWorker' in navigator) { const w = setInterval(() => { if (!App.ready) return; clearInterval(w); navigator.serviceWorker.register(document.documentElement.dataset.at ? '../sw.js' : 'sw.js').catch(e => console.warn('Offline use is off:', e.message)); }, 500); }
}
