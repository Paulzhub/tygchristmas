/* Checks the files without opening a browser. Run: node tests/files.js [a commit to compare with, such as origin/main] */
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' });
let bad = 0; const ok = (yes, name) => { if (!yes) { bad++; console.log('FAIL', name); } };
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), has = f => fs.existsSync(path.join(ROOT, f));
const files = git('ls-files', '-co', '--exclude-standard').split('\n').filter(f => f && has(f));

/* Every script can be read, and every file that a page or a style asks for is there */
for (const f of files.filter(f => f.endsWith('.js'))) { try { new vm.Script(read(f), { filename: f }); } catch (e) { ok(false, `${f}: ${e.message}`); } }
const local = (from, to) => path.posix.normalize(path.posix.join(path.posix.dirname(from), to.replace(/[?#].*/, ''))).replace(/^\.\/?$/, '');
for (const f of files.filter(f => /(^|\/)index\.html$/.test(f)))
  for (const [, to] of read(f).matchAll(/\s(?:src|href|data-src)="([^":#]+)"/g)) { const at = local(f, to); ok(to.endsWith('/') ? has(at + '/index.html') || at === '' || at === '../' : has(at), `${f} asks for ${to}`); }
for (const f of files.filter(f => f.endsWith('.css'))) for (const [, to] of read(f).matchAll(/url\(([^)"':]+)\)/g)) ok(has(local(f, to)), `${f} asks for ${to}`);
for (const i of JSON.parse(read('manifest.webmanifest')).icons) ok(has(i.src), `the manifest asks for ${i.src}`);

/* The list of occasions agrees with the folders */
const site = {}; vm.runInNewContext(read('js/now.js'), site);
const listed = site.OCCASIONS.map(o => o.at), SITE = 'https://paulzhub.github.io/tygchristmas/';
for (const f of files) { const m = f.match(/^([a-z-]+-\d{4}\/)index\.html$/); if (m) ok(listed.includes(m[1]), `${m[1]} is missing from the list in js/now.js`); }
for (const o of site.OCCASIONS) {
  const name = o.at.slice(0, -1);
  ok(has(o.at + 'index.html') && has(o.at + 'cover.jpg'), `${o.at} needs an index.html and a cover.jpg`); if (!has(o.at + 'index.html')) continue;
  ok(o.name && [o.from, o.day].every(d => /^\d{4}-\d\d-\d\d$/.test(d)) && o.from <= o.day, `${o.at}: the name and dates in js/now.js`);
  const page = read(o.at + 'index.html'), w = { window: {} }; vm.runInNewContext(read(o.at + 'js/config.js'), w);
  ok(w.window.SITE.event === name, `${o.at}js/config.js: event should be ${name}`);
  if (page.includes('js/now.js')) ok(page.includes(`data-at="${o.at}"`), `${o.at}index.html: data-at should be ${o.at}`);
  const picture = page.match(/property="og:image" content="([^"]+)"/)?.[1] || '';
  ok(picture.startsWith(SITE + o.at) && has(picture.slice(SITE.length)), `${o.at}index.html: the picture of the link preview should be in its own folder`);
}

/* Every page has all its app icons. The app's own (manifest.webmanifest) follow the page that is on: see tools/preview.js */
for (const at of ['', ...site.OCCASIONS.map(o => o.at)]) {
  const icon = has(at + 'index.html') && read(at + 'index.html').match(/rel="icon" href="(?:\.\.\/)?icons\/([a-z0-9-]+)-192\.png"/)?.[1];
  for (const size of ['192', '512', 'maskable-512', 'apple-touch']) ok(icon && has(`icons/${icon}-${size}.png`), `${at || 'the TYG page'} needs icons/${icon || '...'}-${size}.png: run node tools/icons.js`);
}

/* The rule for phone numbers and links is the same in the script of the sheet and on the pages that take wishes */
const rule = f => { const s = read(f), i = s.indexOf('const DIGIT'); return s.slice(i, s.indexOf('\n', s.indexOf('function contact', i))); };
for (const f of files.filter(f => f.endsWith('js/wishes.js') && !f.startsWith('christmas-2026/') && read(f).includes('const DIGIT'))) if (!/^[a-z-]+-\d{4}\/shared/.test(f)) ok(rule(f) === rule('google-sheet/Code.gs'), `${f}: contact details are checked differently in google-sheet/Code.gs`);

/* Phones keep the version they have until the number in sw.js changes */
const than = process.argv[2];
if (than) {
  const changed = git('diff', '--name-only', than).split('\n').concat(git('ls-files', '-o', '--exclude-standard').split('\n')).filter(f => f && !/^([A-Z]+\.md|LICENSE.*|\.|tests\/|tools\/|google-sheet\/)|(^|\/)share[^/]*\.jpg$|(^|\/)OFL.*\.txt$/.test(f));
  const number = s => +(s.match(/VERSION = (\d+)/) || s.match(/tyg-(?:christmas-)?(\d+)/) || [])[1];
  if (changed.length) ok(number(read('sw.js')) > number(git('show', than + ':sw.js')), `raise VERSION in sw.js, because these changed: ${changed.slice(0, 5).join(', ')}`);
}
/* HANDOVER.md is used to update Paulz's other sites, so it must keep up with every version */
if (has('HANDOVER.md')) { const v = read('sw.js').match(/VERSION = (\d+)/)[1], h = read('HANDOVER.md'); ok(h.includes(`**Matches version ${v} of this site**`) && h.includes(`\n| ${v} | `), `HANDOVER.md does not have version ${v} yet: add it to the log and to the line "Matches version"`); }
console.log(bad ? `${bad} problems` : `The files are fine: ${files.length} checked`); process.exitCode = bad ? 1 : 0;
