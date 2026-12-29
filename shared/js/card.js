/* A wish as a picture to share: the cross at night with the words below it, sized for a phone status or story.
   It is drawn here on the phone and is never uploaded. The names on the lanterns are left out. */
{
const C = window.LOOK.card;
const $ = id => document.getElementById(id), W = 1080, H = 1920, view = $('pic-view'), box = $('pic');
const PAD = 84, SIDE = 64, BOTTOM = 1690;
let file = null;

/* Lines that fit the width. A word too long for one line is cut between letters. */
function wrap(g, text, wide) {
  const letters = s => window.Intl?.Segmenter ? Array.from(new Intl.Segmenter().segment(s), p => p.segment) : Array.from(s), out = [];
  for (const row of text.split('\n')) {
    let line = '';
    for (const word of row.split(' ')) {
      const longer = line ? line + ' ' + word : word;
      if (g.measureText(longer).width <= wide) { line = longer; continue; }
      if (line) out.push(line);
      line = '';
      for (const l of letters(word)) { if (line && g.measureText(line + l).width > wide) { out.push(line); line = ''; } line += l; }
    }
    out.push(line);
  }
  return out;
}
function cut(g, text, wide) { if (g.measureText(text).width <= wide) return text; const a = Array.from(text); while (a.length && g.measureText(a.join('') + '…').width > wide) a.pop(); return a.join('') + '…'; }

async function paint(w) {
  await Promise.all(['400 60px Marcellus', '400 30px Hind', '500 34px Hind', '600 44px Hind'].map(f => document.fonts.load(f))).catch(() => {});
  const g = view.getContext('2d'), wide = W - (SIDE + PAD) * 2, SERIF = 'Marcellus, "Noto Sans Devanagari", Georgia, serif';
  view.width = W; view.height = H;
  App.picture.backdrop(g, W, H, App.picture.seeded(23));
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;

  let px = 66, lines, lead; const face = () => { g.font = `400 ${px}px ${SERIF}`; lead = Math.round(px * 1.34); lines = wrap(g, w.text, wide); };
  face(); while (px > 26 && lines.length * lead > 640) { px -= 2; face(); }
  const most = Math.floor(800 / lead); if (lines.length > most) { lines.length = most; lines[most - 1] += '…'; }
  const tall = PAD - 14 + 44 + 48 + lines.length * lead + 40 + 74 + PAD - 30, top = BOTTOM - tall;

  const area = { left: 60, top: 270, width: W - 120, height: top - 270 - 20 };
  try { App.scene?.portrait(W, H, area, c => g.drawImage(c, 0, 0, W, H)); } catch (e) { console.warn('No scene in the picture:', e.message); }

  g.save(); g.shadowColor = '#000a'; g.shadowBlur = 60; g.shadowOffsetY = 18; g.fillStyle = C.back;
  g.beginPath(); g.roundRect ? g.roundRect(SIDE, top, W - SIDE * 2, tall, 40) : g.rect(SIDE, top, W - SIDE * 2, tall); g.fill(); g.restore();
  g.strokeStyle = C.edge; g.lineWidth = 2; g.stroke();

  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const x = SIDE + PAD; let y = top + PAD + 16;
  g.fillStyle = C.name; g.font = '500 36px Hind, sans-serif'; g.fillText(cut(g, w.to ? `For ${w.to}` : 'For everyone', wide), x, y);
  y += 48; g.fillStyle = '#f5f1e9'; g.font = `400 ${px}px ${SERIF}`;
  for (const l of lines) { y += lead; g.fillText(l, x, y - lead * .22); }
  y += 40; g.fillStyle = C.rule; g.fillRect(x, y, wide, 2);
  g.fillStyle = '#f5f1e9'; g.font = '600 42px Hind, sans-serif'; g.fillText(cut(g, w.from, wide), x, y + 66);

  g.textAlign = 'center'; g.shadowColor = C.shade; g.shadowBlur = 24;
  g.fillStyle = C.title; g.font = '400 50px Marcellus, Georgia, serif'; g.fillText(window.SITE.title, W / 2, 226);
  g.fillStyle = C.soft; g.font = '400 34px Hind, sans-serif'; g.fillText(window.SITE.closing, W / 2, BOTTOM + 78);
  g.shadowBlur = 0; g.shadowColor = 'transparent';
  return new Promise((ok, no) => view.toBlob(b => b ? ok(new File([b], `${window.SITE.file}-${window.SITE.words.one}.jpg`, { type: 'image/jpeg' })) : no(new Error('No picture')), 'image/jpeg', .93));
}
const usable = on => { $('pic-share').disabled = $('pic-save').disabled = !on; };
/* The picture is ready before Share can be tapped: phones only open the share menu straight after a tap */
App.shareCard = async w => {
  file = null; usable(false); view.width = W; view.height = H; box.showModal(); box.scrollTop = 0;
  try { const f = await paint(w); if (box.open) { file = f; usable(true); $('pic-share').focus({ preventScroll: true }); } }
  catch (e) { box.close(); App.cheer('The picture was not made', 'Please try again', 3500); }
};
$('pic-share').onclick = () => { if (file) App.picture.share(file); };
$('pic-save').onclick = () => { if (file) { App.picture.save(file); box.close(); } };
}
