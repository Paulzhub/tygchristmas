/* Comparing first names the way people use them: "Pu Lun" finds a wish for "Lun", accents do not matter, and a near miss offers the name that was meant. */
{
const TITLES = new Set(['pu', 'pi', 'pa', 'nu', 'u', 'hepu', 'hepi', 'uncle', 'aunt', 'aunty', 'auntie', 'grandpa', 'grandma', 'mr', 'mrs', 'ms', 'dr', 'rev']);
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLocaleLowerCase().replace(/[.,]/g, ' ').trim().replace(/\s+/g, ' ');
function read(s) { const whole = fold(s), parts = whole.split(' '), title = parts.length > 1 && TITLES.has(parts[0]) ? parts.shift() : ''; return { whole, title, parts, name: parts.join(' ') }; }
const clash = (a, b) => a.title && b.title && a.title !== b.title;   // Pu Lal and Pi Lal are two people
/* How many letters have to change to turn one name into the other. A doubled letter counts as one. */
function apart(a, b) {
  a = a.replace(/(.)\1+/gu, '$1'); b = b.replace(/(.)\1+/gu, '$1');
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); row = next; }
  return row[b.length];
}
window.Names = {
  /* Whether a wish written to `to` is for the person who calls themselves `me` */
  same(to, me) { const a = read(to), b = read(me); return !!b.name && !clash(a, b) && (a.name === b.name || a.parts.includes(b.name)); },
  /* Whether what was typed so far fits the name */
  fits(name, typed) { const a = read(name), b = read(typed); return !!b.name && (a.whole.startsWith(b.whole) || !clash(a, b) && (a.name.startsWith(b.name) || a.parts.some(p => p.startsWith(b.name)))); },
  /* Up to four other names that are close to what was typed, nearest first */
  near(typed, names) {
    const q = read(typed), most = q.name.length < 3 ? 0 : q.name.length < 6 ? 1 : 2, seen = new Set(), out = [];
    for (const n of names) {
      const a = read(n); if (!a.whole || seen.has(a.whole) || this.fits(n, typed)) continue;
      seen.add(a.whole);
      const d = Math.min(...[a.name, ...a.parts].map(p => apart(p, q.name))); if (d <= most) out.push([d, n.trim()]);
    }
    return out.sort((x, y) => x[0] - y[0]).slice(0, 4).map(x => x[1]);
  },
};
}
