/* Runs first, so the page never flashes in the wrong theme. Night is the usual look. */
{
  let saved = null;
  try { saved = localStorage.getItem('tyg-theme'); } catch (e) {}
  document.documentElement.dataset.theme = saved === 'light' ? 'light' : 'dark';
  document.documentElement.classList.toggle('night', saved !== 'light');
}
