/* Makes the folder of a new occasion from TYG page. It holds only what is the occasion's own: its words, colours, pictures and effects.
   Everything else comes from shared/.
   Run: node tools/new-occasion.js easter-2027 "Easter 2027" 2027-03-28
   Then follow "Adding a new occasion" in README.md. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), [folder, name, day] = process.argv.slice(2);
if (!/^[a-z]+(-[a-z]+)*-\d{4}$/.test(folder || '') || !name || !/^\d{4}-\d\d-\d\d$/.test(day || '')) throw new Error('Run it like this: node tools/new-occasion.js easter-2027 "Easter 2027" 2027-03-28');
const to = path.join(ROOT, folder), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
if (fs.existsSync(to)) throw new Error(folder + '/ is already there');
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('The TYG page no longer has: ' + a); return s.replace(a, () => b); };
const wishes = s => s.replace(/\bmessage(s?)\b/g, (m, many) => many ? 'wishes' : 'wish').replace(/\bMessage(s?)\b/g, (m, many) => many ? 'Wishes' : 'Wish');
const title = 'The Youth Gathering', site = 'https://paulzhub.github.io/tygchristmas/';

let page = wishes(read('index.html'));
page = page.replace(/(href|src)="(manifest|icons\/|fonts\/|vendor\/|shared\/|js\/now\.js)/g, '$1="../$2');
for (const [tag, text] of [['name="description"', `Leave ${name} wishes for a friend in The Youth Gathering, and read the ones left for you.`], ['property="og:title"', `${title} ${name}`],
  ['property="og:description"', `Leave ${name} wishes for a friend in The Youth Gathering.`], ['property="og:url"', `${site}${folder}/`], ['property="og:image"', `${site}${folder}/share.jpg`]])
  page = page.replace(new RegExp(`<meta ${tag} content="[^"]*">`), () => `<meta ${tag} content="${text}">`);
page = swap(swap(page, 'icons/tyg-192', `icons/${folder}-192`), 'icons/tyg-apple-touch', `icons/${folder}-apple-touch`);
page = swap(page, '<html lang="en"', `<html lang="en" data-at="${folder}/"`);
page = swap(page, `<title>${title}</title>`, `<title>${title} ${name}</title>`);
page = swap(page, `<h1>${title}</h1>`, `<h1>${title} <span>${name}</span></h1>
    <p id="sub">Pinch to come closer</p>
    <a id="back" class="pill" href="../">Back to today</a>`);
page = swap(page, '    <button type="button" id="sound"', `    <button type="button" id="fireworks" class="round" aria-label="Send up fireworks" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v4.500M12 16.500V21M3 12h4.500M16.500 12H21M5.600 5.600l3.200 3.200M15.200 15.200l3.200 3.200M18.400 5.600l-3.200 3.200M8.800 15.200l-3.200 3.200"/></svg></button>
    <button type="button" id="sound"`);
page = swap(page, '  <div class="menu">\n', `  <div class="menu">
    <button type="button" class="goal" id="goal" aria-haspopup="dialog">
      <span class="now"><b id="goal-n">Shared goal</b><span id="goal-next">See how it works</span></span>
      <span class="track" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
    </button>
`);
page = swap(page, '<dialog id="gold"', `<dialog id="goals" aria-labelledby="goals-title">
  <h2 id="goals-title" tabindex="-1" autofocus>Light the valley together</h2>
  <p>Every wish from anyone in TYG counts. Each time we reach a goal, something new appears for everyone.</p>
  <ol id="goal-list"></ol>
  <p class="soft">To get there, leave a wish and ask a friend to leave one too. There is also one golden lantern among the others. Can you find it?</p>
  <button type="button" class="cta" id="goal-wish">Leave a wish</button>
  <div class="pair"><button type="button" class="pill" id="goal-invite">Invite a friend</button><button type="button" class="pill" id="goal-tour">Show me around</button></div>
  <form method="dialog"><button class="round shut" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button></form>
</dialog>

<dialog id="gold"`);
page = swap(page, '<script src="js/home.js" defer></script>', '<script src="../shared/js/goals.js" defer></script>');

const config = `/* The words of ${name}, and its tab in the sheet. The sheet's address is in shared/js/sheet.js. */
window.SITE = {
  /* Its wishes go to their own tab in the sheet: ${folder} is kept in "${name}". The tab "Occasions" must list it too. */
  event: '${folder}',
  /* What the site calls a wish here: one of them, many of them, and the one in "I left you ..." */
  words: { one: 'wish', many: 'wishes', mine: 'a wish for ${name}' },
  /* The top and bottom line of a picture people share, and the start of its file name */
  title: '${title} ${name}', closing: 'With love from all of us at TYG', file: 'tyg-${folder}',
  /* What people read when they find the golden lantern. Change the words between the quotes. */
  goldenMessage: 'You found it! You are loved and you belong here.',
};
`;
for (const d of ['css', 'js']) fs.mkdirSync(path.join(to, d), { recursive: true });
const write = (f, s) => fs.writeFileSync(path.join(to, f), s);
write('index.html', page); write('js/config.js', config); write('js/look.js', read('js/look.js')); write('css/look.css', read('css/look.css'));
console.log(`${folder}/ is made, with the TYG page's colours for now. Still to do:
- css/look.css and js/look.js: its colours, and the theme-color line in index.html, which is also the app's loading colour
- js/config.js and index.html: read the words through
- cover.jpg (860 x 740, for Memories) and share.jpg (1200 x 630, for the link preview)
- js/now.js: add to the top of the list
  { at: '${folder}/', name: '${name}', from: '(the date it may first show)', day: '${day}' },
- node tools/icons.js ${folder}: draws its app icons, once its colours are right and it is in the list
- sw.js: raise VERSION
- the Google Sheet: a row in the tab Occasions`);
