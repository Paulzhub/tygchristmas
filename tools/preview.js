/* Keeps the link preview (what WhatsApp shows for the site's address) and the installed app's icon and loading colour in step with js/now.js.
   Apps that make previews don't run the site's scripts, so the words and picture must be in index.html itself.
   While an occasion is on they are copied from its own index.html, and between occasions from tools/tyg-preview.html.
   The app's icon and colour are in manifest.webmanifest. They are copied from the page that is on: its rel="icon" line and its theme-color line.
   Run by .github/workflows/preview.yml. By hand: node tools/preview.js [a date and time to try] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const now = process.argv[2] ? Date.parse(process.argv[2]) : Date.now();
if (Number.isNaN(now)) throw new Error('That is not a date');

/* Ask js/now.js itself, as the home page does, so the dates are kept in one place */
let on = '';
class Clock extends Date { static now() { return now; } }
vm.runInNewContext(read('js/now.js'), {
  Date: Clock, window: {}, setInterval() {}, location: { hash: '', replace(to) { on = to; } },
  document: { documentElement: { dataset: {}, classList: { toggle() {} } }, addEventListener() {} },
});

const source = read(on ? on + 'index.html' : 'tools/tyg-preview.html'), page = read('index.html');
let next = page;
for (const name of ['name="description"', 'property="og:title"', 'property="og:description"', 'property="og:image"']) {
  const tag = new RegExp(`<meta ${name} content="[^"]*">`), found = source.match(tag);
  if (!found || !tag.test(next)) throw new Error(`No ${name} to use for ${on || 'the TYG page'}`);
  next = next.replace(tag, () => found[0]);
}
if (next !== page) fs.writeFileSync(path.join(ROOT, 'index.html'), next);

/* The app icon, and the colour behind it while the app opens */
const open = on ? source : page, icon = open.match(/<link rel="icon" href="(?:\.\.\/)?icons\/([a-z0-9-]+)-192\.png"/)?.[1], colour = open.match(/<meta name="theme-color" content="(#[0-9a-f]{6})">/)?.[1];
if (!icon || !colour) throw new Error(`No icon or theme-color to use for ${on || 'the TYG page'}`);
const app = read('manifest.webmanifest'), nextApp = app.replace(/icons\/[a-z0-9-]+?-((?:maskable-)?\d+\.png)/g, (_, size) => `icons/${icon}-${size}`).replace(/("(?:background|theme)_color": )"[^"]*"/g, (_, key) => `${key}"${colour}"`);
for (const i of JSON.parse(nextApp).icons) if (!fs.existsSync(path.join(ROOT, i.src))) throw new Error(`${i.src} is missing: run node tools/icons.js`);
if (nextApp !== app) fs.writeFileSync(path.join(ROOT, 'manifest.webmanifest'), nextApp);
console.log(`${on || 'TYG page'}: ${next === page && nextApp === app ? 'already right' : 'changed'}`);
