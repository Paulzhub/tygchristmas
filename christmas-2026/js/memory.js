/* This page is a memory: the site as it was at Christmas 2026. It can be read, but it takes no new wishes. */
/* The offline copy waits until the site is open, so that it never slows the opening down */
if ('serviceWorker' in navigator) { const w = setInterval(() => { if (!App.ready) return; clearInterval(w); navigator.serviceWorker.register('../sw.js').catch(e => console.warn('Offline use is off:', e.message)); }, 500); }
