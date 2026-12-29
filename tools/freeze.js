/* Gives an occasion that is over its own copy of shared/, so later changes to the site never alter the memory.
   Run: node tools/freeze.js easter-2027        Then raise VERSION in sw.js.
   vendor/, fonts/, icons/ and js/now.js are still used from the site itself, so never overwrite a library or a font: add a new version under a new name. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), folder = (process.argv[2] || '').replace(/\/$/, ''), at = path.join(ROOT, folder), file = path.join(at, 'index.html');
if (!folder || !fs.existsSync(file)) throw new Error('Run it like this: node tools/freeze.js easter-2027');
const page = fs.readFileSync(file, 'utf8');
if (!page.includes('"../shared/')) throw new Error(folder + '/ already has its own copy');
fs.cpSync(path.join(ROOT, 'shared'), path.join(at, 'shared'), { recursive: true });
const css = path.join(at, 'shared/css/site.css');
fs.writeFileSync(css, fs.readFileSync(css, 'utf8').replaceAll('../../fonts/', '../../../fonts/'));
fs.writeFileSync(file, page.replaceAll('"../shared/', '"shared/'));
console.log(folder + '/ now has its own copy of shared/');
