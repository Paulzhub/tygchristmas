/* The wish form, the named lantern that lights up when a wish is sent, and reading the wishes. */
{
const W = window.SITE.words, Many = W.many[0].toUpperCase() + W.many.slice(1), AT = document.documentElement.dataset.at;   // what this page calls a wish
const $ = id => document.getElementById(id), body = document.body, deck = $('deck');
const { hooks, D, reduced } = App;
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };
const same = (a, b) => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();
let all = Store.saved(), waiting = null, failed = false;

/* ---------- form ---------- */
const form = $('form'), F = form.elements, toAll = () => F.who.value === 'all';
const MAX = 240;
function syncForm() {
  $('friend').hidden = toAll();
  $('who').classList.toggle('all', toAll());
  const n = MAX - F.text.value.length;
  $('left').textContent = n; $('left').classList.toggle('low', n <= 20);
}
// an unsent wish survives a reload
try { const d = JSON.parse(store.get('tyg-draft')); if (d) { F.from.value = d.from || ''; F.to.value = d.to || ''; F.text.value = d.text || ''; F.who.value = d.all ? 'all' : 'one'; } } catch (e) {}
syncForm();
let sendId = null;                                     // stays the same while the same words are being retried
form.addEventListener('input', e => {
  sendId = null;
  syncForm();
  const err = $(e.target.id + '-err'); if (err) say(e.target.id, '');
  store.set('tyg-draft', JSON.stringify({ from: F.from.value, to: F.to.value, text: F.text.value, all: toAll() }));
});
function say(id, msg) { $(id + '-err').textContent = msg; $(id)?.setAttribute('aria-invalid', !!msg); }
const clean = s => s.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu, c => c === '\n' || c === '\u200d' || c === '\u200c' ? c : ' ').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
/* Phone numbers, email addresses and links, also when they are spelled out or split up. The same rule is in google-sheet/Code.gs. */
const DIGIT = '(?:zero|one|two|three|four|five|six|seven|eight|nine)';
const REACH = [/(?:\d[\s().-]*){8,}/, /(?:\d[\s()./\\|_*+~-]*){10,}/, new RegExp('(?:\\b' + DIGIT + '\\b[\\s,.-]*){7,}', 'i'),
  /[^\s@]+@[^\s@]+\.[a-z]{2,}/i, /\S\s*[([]\s*at\s*[)\]]\s*\S/i, /https?:|www\./i, /[a-z0-9-]\.(?:com|org|net|info|xyz)\b/i, /[a-z0-9-]\.(?:me|in|co|io|ly|gl|gg|be|app|link)\/\w/i];
const plain = s => s.normalize('NFKC').replace(/\p{Nd}/gu, c => { let n = 0, p = c.codePointAt(0); while (n < 9 && /\p{Nd}/u.test(String.fromCodePoint(p - 1))) { p--; n++; } return n; });
function contact(s) { const t = plain(s); return REACH.some(r => r.test(t)); }
function check() {
  const w = { from: clean(F.from.value), to: toAll() ? '' : clean(F.to.value), text: clean(F.text.value) };
  const bad = {
    from: !w.from ? 'Enter your first name.' : contact(w.from) ? 'Use only your first name here.' : '',
    to: toAll() ? '' : !w.to ? 'Enter their first name, or choose Everyone.' : contact(w.to) ? 'Use only their first name here.' : '',
    text: !w.text ? `Write your ${W.one}.` : contact(w.text) ? 'Take out the phone number, email or link. Anyone can read this.' : '',
  };
  for (const k in bad) say(k, bad[k]);
  const first = Object.keys(bad).find(k => bad[k]);
  if (first) { $(first).focus(); return null; }
  return w;
}
const newId = () => crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
let busy = false;
function sending(on) { busy = on; $('send').disabled = on; $('send').textContent = on ? 'Sending' : `Send the ${W.one}`; }
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (busy) return;
  $('send-err').textContent = '';
  const w = check(); if (!w) return;
  if (!Store.open) { $('send-err').textContent = Many + ' are not open yet. Your words are kept on this phone, so try again soon.'; return; }
  document.activeElement?.blur();
  sending(true);
  try {
    const saved = await Store.add({ id: sendId ??= newId(), ...w });
    sendId = null;
    all = [saved, ...all.filter(x => x.id !== saved.id)];
    store.set('tyg-me', w.from);
    F.to.value = F.text.value = ''; store.set('tyg-draft', JSON.stringify({ from: w.from })); syncForm();
    showCount();
    if (App.scene) { waiting = saved; if (App.view === 'wish') App.open('home'); else setTimeout(showWaiting, 1700); }
    else { $('sent-for').textContent = w.to ? `For ${w.to}, from ${w.from}.` : `For everyone, from ${w.from}.`; $('sent-tell').textContent = tellName(saved); $('sent-tell').onclick = () => tellThem(saved, $('sent-tell')); flip(true); }
  } catch (err) {
    $('send-err').textContent = err.why === 'event' ? Many + ' are not open yet. Your words are kept on this phone, so try again soon.' : err.why === 'closed' ? `New ${W.many} are paused just now. Your words are kept on this phone, so try again later.` : err.why === 'busy' ? `Many ${W.many} are arriving at once. Yours is still here, so please try again in a minute.` : navigator.onLine ? `Your ${W.one} was not sent. Your words are still here, so please try again.` : 'You are offline. Your words are kept here, so send them when you are back online.';
  }
  sending(false);
  if ($('send-err').textContent && App.view === 'wish') App.focusOn($('send'));
});
function flip(sent) { form.hidden = sent; $('sent').hidden = !sent; $('wish').scrollTop = 0; if (sent) App.focusOn($('sent').querySelector('h2')); }
/* A note to send in any chat app, so the person knows a wish is waiting. The link opens this occasion, also after it has become a memory. */
const tellName = w => w.to ? `Tell ${w.to}` : 'Tell TYG';
async function tellThem(w, b) {
  const url = new URL('./', location.href).href, text = w.to ? `${w.to}, I left you ${W.mine}. Open the link and tap “Find mine” to read it.` : `I left ${W.mine} for all of us. Open the link to read it.`;
  try {
    if (navigator.share) return await navigator.share({ text, url });
    await navigator.clipboard.writeText(`${text} ${url}`); b.textContent = 'Copied, now paste it in a chat';
  } catch (e) { if (e.name === 'AbortError') return; b.textContent = 'Copy the link from the address bar'; }
  App.say(b.textContent); setTimeout(() => { b.textContent = tellName(w); }, 3500);
}
$('see').onclick = () => { filter(''); App.open('wishes'); };
$('again').onclick = () => { flip(false); F.text.focus(); };

/* ---------- the lantern ---------- */
let homeTimer;
function showWaiting() { if (waiting && App.view === 'home' && !body.classList.contains('free')) { const w = waiting; waiting = null; reveal(w); } }
function reveal(w) {
  const s = App.scene;
  App.setMode('zoom'); s.hold = true;
  const k = s.lightUp(w.from), t = gsap.timeline();
  gsap.killTweensOf(s.zoom);
  t.to(s.zoom, { z: k.z, x: k.x, y: k.y, duration: D(1.6), ease: 'power2.inOut' }, 0)
    .to(k.b, { grow: 1.9, front: .55, duration: D(1.6), ease: 'power2.inOut' }, 0)
    .add(() => { App.fanfare(); s.burst(innerWidth / 2, innerHeight / 2); }, D(1.5))
    .to(k.on, { value: 1, duration: D(1.3), ease: 'power1.inOut' }, D(1.4))
    .to(s.U.uFlash, { value: .8, duration: D(.6) }, D(1.5)).to(s.U.uFlash, { value: 0, duration: D(1.6) }, '>');
  tag(`${w.from}, your lantern is in the sky`, () => readOne(w), 20000, `Your ${W.one} was sent. ${w.from}, your lantern is in the sky`, w); App.focusOn($('tag'));
  const back = () => {
    clearTimeout(homeTimer); hooks['zoomed-out'].splice(hooks['zoomed-out'].indexOf(back), 1);
    t.kill(); k.on.value = 1; s.U.uFlash.value = 0;
    gsap.to(k.b, { grow: 1, front: 0, duration: D(1), ease: 'power2.inOut', overwrite: true });
  };
  hooks['zoomed-out'].push(back);
  t.add(() => { homeTimer = setTimeout(() => { if (s.hold) App.setMode(''); }, 3500); });   // touching the scene cancels this
}
/* The small button that names a wish, under the cross. After sending, a second one above it tells the person. */
let tagTimer;
/* It stays while a keyboard is on it, and with `ms` 0 until it is used or the page changes. `aloud` is what a screen reader hears. `sent` is the wish just sent. */
function tag(text, act, ms = 20000, aloud = text, sent = null) {
  clearTimeout(tagTimer);
  $('tag').textContent = text; App.say(aloud);
  $('tag').onclick = act;
  placeTag();
  const them = $('tell-them'); gsap.killTweensOf(them); gsap.set(them, { autoAlpha: 0 });
  if (sent) { them.textContent = tellName(sent); them.onclick = () => tellThem(sent, them); gsap.to(them, { autoAlpha: 1, duration: D(.6), delay: D(2.4) }); }
  gsap.to($('tag'), { autoAlpha: 1, y: 0, duration: D(.6), overwrite: true });
  const later = () => { tagTimer = setTimeout(() => onTag() && document.activeElement.matches(':focus-visible') ? later() : hideTag(), ms); };
  if (ms) later();
}
function placeTag() {
  const r = $('slot').getBoundingClientRect(), low = !body.classList.contains('free') && App.view === 'home';   // at home it sits at the foot of the hilltop, clear of the title
  $('tag').style.cssText += low ? `;left:${r.left + 62}px;right:${innerWidth - r.right + 62}px;top:auto;bottom:${innerHeight - r.bottom + r.height * .012}px` : ';left:;right:;top:;bottom:';
  if (low) gsap.to($('hint'), { autoAlpha: 0, duration: D(.3) });
  Object.assign($('tell-them').style, { left: $('tag').style.left, right: $('tag').style.right, maxWidth: low ? r.width - 32 + 'px' : '', bottom: innerHeight - $('tag').offsetTop + 10 + 'px' });
}
App.tag = tag;
hooks.mode.push(() => { if (!waiting && !App.scene?.hold) hideTag(); else if (App.view === 'home' && +getComputedStyle($('tag')).opacity) placeTag(); });   // the close-up opens or closes under it
const readOne = w => { filter(''); jumpTo = w.id; App.open('wishes'); };
const onTag = () => [$('tag'), $('tell-them')].includes(document.activeElement);
function hideTag() {
  clearTimeout(tagTimer);
  if (onTag() && App.view === 'home') { document.activeElement.blur(); App.focusOn(App.haven()); }
  gsap.to($('tag'), { autoAlpha: 0, y: 16, duration: D(.4), overwrite: true }); gsap.to($('tell-them'), { autoAlpha: 0, duration: D(.4), overwrite: true });
}
hooks.lantern.push(name => { const w = all.find(x => same(x.from, name)); if (w) tag(`Read ${name}’s ${W.one}`, () => readOne(w)); });
hooks.open.push(name => { hideTag(); if (name === 'wish') flip(false); });
hooks.settle.push(name => {
  if (name === 'home') showWaiting();
  else if (name === 'wish') App.focusOn($('wish-title'));
  else if (name === 'wishes') { App.focusOn(App.finding ? $('q') : App.haven()); App.finding = false; }
});
function dress() {                                     // one lantern a sender, newest first
  const s = App.scene; if (!s || s.hold || body.classList.contains('free')) return;
  const seen = new Set(), names = [];
  for (const w of all) { const k = w.from.trim().toLocaleLowerCase(); if (k && !seen.has(k)) { seen.add(k); names.push(w.from.trim()); } if (names.length >= s.lanterns) break; }
  s.names(names);
}

/* ---------- gifts: a wish for you is wrapped until you open it ---------- */
const readList = k => { try { return JSON.parse(store.get(k)) || []; } catch (e) { return []; } };
const opened = new Set(readList('tyg-opened'));
let wrapped = new Set();
const isFor = (w, name) => w.to && Names.same(w.to, name);
function wrap(w, slide, c) {
  const g = document.createElement('button'), part = cls => { const n = document.createElement('i'); n.className = cls; g.append(n); return n; };
  g.type = 'button'; g.className = 'gift'; g.setAttribute('aria-label', `A gift for ${w.to}, from ${w.from}. Tap to unwrap.`);
  const left = part('paper l'), right = part('paper r'), across = part('band across'), downs = part('band down'), seal = part('seal');
  seal.textContent = 'TYG';
  const note = document.createElement('span'); note.className = 'note'; note.textContent = `For ${w.to}`;
  const hint = document.createElement('small'); hint.textContent = 'Tap to unwrap'; note.append(hint); g.append(note);
  slide.classList.add('wrapped'); c.inert = true; slide.append(g);
  g.onclick = () => {
    g.onclick = null; opened.add(w.id); store.set('tyg-opened', JSON.stringify([...opened].slice(-500))); wrapped.delete(w.id);
    const b = g.getBoundingClientRect();
    App.fanfare?.();
    gsap.timeline({ onComplete: () => { g.remove(); slide.classList.remove('wrapped'); c.inert = false; c.tabIndex = -1; App.focusOn(c); } })
      .to(note, { opacity: 0, y: 14, duration: D(.35) }, 0)
      .to(seal, { scale: 1.5, opacity: 0, rotation: 40, duration: D(.5), ease: 'power2.in' }, 0)
      .to(across, { scaleX: 0, duration: D(.55), ease: 'power2.in' }, D(.3))
      .to(downs, { scaleY: 0, duration: D(.55), ease: 'power2.in' }, D(.4))
      .add(() => App.scene?.burst(b.left + b.width / 2, b.top + b.height / 2), D(.85))
      .set(c, { visibility: 'visible' }, D(.85))
      .to(left, { rotationY: -115, opacity: 0, duration: D(1.1), ease: 'power2.inOut' }, D(.85))
      .to(right, { rotationY: 115, opacity: 0, duration: D(1.1), ease: 'power2.inOut' }, D(.85))
      .from(c, { scale: .94, duration: D(1), ease: 'power2.out', clearProps: 'transform,visibility' }, D(.9));
  };
}
/* On the home page, say when wishes are waiting for the person who uses this phone */
let told = '';
function giftsWaiting() {
  const me = store.get('tyg-me'); if (!me || App.view !== 'home' || body.classList.contains('free') || body.classList.contains('touring') || waiting) return;
  const mine = all.filter(w => isFor(w, me) && !opened.has(w.id)), k = mine.map(w => w.id).join();
  if (!mine.length || k === told) return;
  told = k;
  tag(mine.length === 1 ? `${me}, a gift is waiting for you` : `${me}, ${mine.length} gifts are waiting for you`, () => { filter(me); jumpTo = mine[0].id; App.open('wishes'); }, 0);
}
App.giftsWaiting = giftsWaiting;

/* ---------- deleting your own wish ---------- */
let doomed = null;
function askDelete(w) { doomed = w; $('del-err').textContent = ''; $('del-yes').disabled = false; $('del-yes').textContent = 'Delete it'; $('del').showModal(); }
$('del-yes').onclick = async () => {
  const w = doomed; if (!w) return;
  $('del-yes').disabled = true; $('del-yes').textContent = 'Deleting'; $('del-err').textContent = '';
  try {
    await Store.remove(w.id);
    all = all.filter(x => x.id !== w.id); showCount(); dress();
    if ($('del').open) $('del').close();
    $('open-lantern').close(); draw(); App.say(`Your ${W.one} was deleted`);
  } catch (e) {
    $('del-err').textContent = !navigator.onLine ? 'You are offline. Try again when you are back online.' : e.why === 'key' ? `This phone can no longer delete that ${W.one}. Ask a TYG leader to remove it.` : 'It was not deleted. Please try again.';
    $('del-yes').disabled = false; $('del-yes').textContent = 'Try again';
  }
};

/* ---------- hearts: one from each phone for each wish, and everyone sees the number ---------- */
let heartsAt = -1;                                     // when a heart was last being sent; a list asked for before that is out of date
const want = new Map();                                // wish id: what this phone asked for and has not yet been told about
const find = id => all.find(w => w.id === id);
const many = n => `${n} ${n === 1 ? 'heart' : 'hearts'}`;
function paintHeart(box) {
  for (const b of box.querySelectorAll('.heart')) {
    const w = find(b.dataset.id); if (!w) continue;
    const mine = Store.mine(w), on = want.has(w.id) ? want.get(w.id) : Store.loved(w.id), n = Math.max(on ? 1 : 0, (w.hearts || 0) + (want.has(w.id) ? on - Store.loved(w.id) : 0));
    b.hidden = w.hearts === null || mine && !n;        // hidden until the sheet can keep hearts
    b.disabled = mine; b.classList.toggle('on', on || mine);
    b.lastChild.textContent = n || '';
    if (mine) { b.removeAttribute('aria-pressed'); b.setAttribute('aria-label', `${many(n)} on your ${W.one}`); }
    else { b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', n ? `Love this ${W.one}. ${many(n)}` : `Love this ${W.one}`); }
    b.closest('.card').style.setProperty('--love', b.hidden ? 0 : Math.min(1, n / 6 + (n ? .25 : 0)));
  }
}
const paintHearts = () => { paintHeart(document); };
async function love(id, b) {
  const busyNow = want.has(id), on = !(busyNow ? want.get(id) : Store.loved(id));
  want.set(id, on); paintHearts();
  if (on) {
    const r = b.getBoundingClientRect();
    App.scene?.burst(r.left + r.width / 2, r.top + r.height / 2); App.chime?.(4); App.chime?.(7, .12);
    gsap.fromTo(b.firstChild, { scale: .6 }, { scale: 1, duration: D(.9), ease: 'elastic.out(1,.45)' });
    gsap.fromTo(b.closest('.card'), { '--beat': 1 }, { '--beat': 0, duration: D(1.6), ease: 'power2.out' });
  }
  if (busyNow) return;                                 // the call already on its way sends the latest choice when it returns
  try {
    for (let sent = Store.loved(id); want.get(id) !== sent;) {   // goes by what was sent, as a phone may refuse to keep it
      sent = want.get(id);
      const n = await Store.heart(id, sent), w = find(id); if (w) w.hearts = n;
    }
  } catch (e) { App.cheer(e.why === 'gone' ? `That ${W.one} was taken down` : 'Your heart was not sent', e.why === 'gone' ? '' : navigator.onLine ? 'Please try again in a minute' : 'You are offline', 3500); }
  want.delete(id); heartsAt = performance.now(); paintHearts();
}
/* On the home page, tell the sender when their wishes were loved */
function heartsWaiting() {
  if (App.view !== 'home' || body.classList.contains('free') || body.classList.contains('touring') || waiting) return false;
  let seen = {}; try { seen = JSON.parse(store.get('tyg-hearts-' + window.SITE.event)) || {}; } catch (e) {}
  const mine = all.filter(w => w.hearts && Store.mine(w)), fresh = mine.filter(w => w.hearts > (seen[w.id] || 0));
  if (!fresh.length) return false;
  const n = fresh.reduce((s, w) => s + w.hearts - (seen[w.id] || 0), 0);
  store.set('tyg-hearts-' + window.SITE.event, JSON.stringify(Object.fromEntries(mine.map(w => [w.id, w.hearts]))));
  tag(`Your ${fresh.length === 1 ? W.one : W.many} got ${many(n)}`, () => readOne(fresh[0]), 0);
  return true;
}
App.wishes = { all: () => all, card: w => make(w, true) };

/* ---------- reading ---------- */
let common = false;                                    // showing only what was written for everyone
let shown = [], cards = [], index = 0, jumpTo = null, list = store.get('tyg-read') === 'list';
const date = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long' });
function acts(w) {
  const row = document.createElement('div'), put = (cls, text, act) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; b.onclick = act; row.append(b); return b; };
  row.className = 'acts';
  const h = put('heart', '', () => love(w.id, h)); h.dataset.id = w.id;
  h.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.300C6.500 16 3.300 12.900 3.300 9.200a4.600 4.600 0 0 1 8.700-2.100 4.600 4.600 0 0 1 8.700 2.100c0 3.700-3.200 6.800-8.700 11.100z"/></svg><span></span>';
  if (App.shareCard) put('text', 'Share', () => App.shareCard(w));
  if (Store.mine(w)) {
    const t = put('text', tellName(w), () => tellThem(w, t));
    put('text last', 'Delete', () => askDelete(w)).setAttribute('aria-label', 'Delete my ' + W.one);
  }
  return row;
}
function make(w, bare) {
  const c = document.createElement('article'), add = (tag, cls, text) => { const n = document.createElement(tag); n.className = cls; n.textContent = text; c.append(n); return n; };
  c.className = 'card';
  add('p', 'for', w.to ? 'For ' + w.to : 'For everyone');
  add('p', 'words' + (w.text.length < 90 ? ' short' : ''), w.text);
  add('p', 'by', w.from);
  if (w.at) add('p', 'when', date.format(w.at));
  c.append(acts(w));
  paintHeart(c);
  if (bare) return c;
  const s = document.createElement('div'); s.className = 'slide'; s.append(c);
  if (wrapped.has(w.id)) wrap(w, s, c);
  return s;
}
function draw(keep) {
  const q = $('q').value.trim(), id = jumpTo || (keep && shown[index]?.id); jumpTo = null;
  const has = n => Names.fits(n, q), everyone = all.filter(w => !w.to);
  const mine = q ? all.filter(w => w.to && has(w.to)) : common ? everyone : all, by = q ? all.filter(w => !(w.to && has(w.to)) && has(w.from)) : [];
  wrapped = new Set(q ? mine.filter(w => isFor(w, q) && !opened.has(w.id)).map(w => w.id) : []);
  shown = [...mine, ...by];
  deck.replaceChildren(...shown.map(w => make(w))); cards = [...deck.children];
  const near = q && !mine.length ? Names.near(q, all.flatMap(w => [w.to, w.from])) : [];
  offer(near, q ? everyone.length : 0);
  $('tell').textContent = q && shown.length ? [mine.length ? `${mine.length} for ${q}` : `None for ${q} yet`, by.length ? `${by.length} written by ${q}` : ''].filter(Boolean).join(', ') : '';
  const none = !shown.length;
  $('empty').hidden = !none; deck.hidden = none; $('deckbar').hidden = none;
  if (none) {
    const [h, p, b] = $('empty').children;
    h.textContent = q ? `No ${W.many} for ${q} yet` : failed ? `The ${W.many} did not load` : loading ? 'Loading the ' + W.many : `No ${W.many} yet`;
    p.textContent = near.length ? `Did you mean ${near.length > 1 ? 'one of the names' : 'the name'} above?` : q && everyone.length ? 'What is written for everyone is for you too.' : q ? App.over ? 'Check the spelling.' : 'Check the spelling, or be the first to write one.' : failed ? 'Check your internet connection, then try again.' : loading || App.over ? '' : 'Be the first to send up a lantern.';
    b.textContent = failed && !q ? 'Try again' : 'Leave a ' + W.one; b.hidden = loading && !q;
    b.onclick = () => failed && !q ? load() : App.open('wish');
  }
  $('wishes').classList.toggle('list', list);
  $('mode').textContent = list ? 'Cards' : 'List'; $('mode').setAttribute('aria-label', list ? 'View as cards' : 'View as a list');
  const at = Math.max(0, shown.findIndex(w => w.id === id));
  index = -1; go(at, false); where();
}
/* Under a name search: close names, and what was written for everyone */
function offer(near, n) {
  const put = (text, act) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.textContent = text; b.onclick = () => { act(); (deck.hidden ? $('q') : deck).focus({ preventScroll: true }); }; return b; };
  $('also').replaceChildren(...near.map(x => put(x, () => filter(x))), ...(n ? [put(`${n} for everyone`, () => { $('q').value = ''; common = true; draw(); })] : []));
  $('also').hidden = !near.length && !n;
}
function filter(q) { common = false; $('q').value = q; draw(); }
const go = (i, smooth = true) => {
  const c = cards[Math.max(0, Math.min(cards.length - 1, i))]; if (!c) return;
  const behavior = smooth && !reduced() ? 'smooth' : 'instant';
  if (list) deck.scrollTo({ top: c.offsetTop - 8, behavior }); else deck.scrollTo({ left: c.offsetLeft, behavior });
};
function where() {
  const n = cards.length; if (!n) { gsap.set($('line'), { scaleX: 0 }); return; }
  let i;
  if (list) { const y = deck.scrollTop + 20, end = deck.scrollTop + deck.clientHeight >= deck.scrollHeight - 2; i = cards.findIndex(c => c.offsetTop + c.offsetHeight > y); if (i < 0 || end && deck.scrollTop > 0) i = n - 1; }
  else {
    const x = deck.scrollLeft / (deck.clientWidth || 1); i = Math.max(0, Math.min(n - 1, Math.round(x)));
    for (let k = Math.max(0, i - 2); k <= Math.min(n - 1, i + 2); k++) {   // neighbours turn away slightly, like pages
      const d = Math.max(-1, Math.min(1, k - x));
      cards[k].firstChild.style.transform = reduced() || !d ? '' : `perspective(1100px) rotateY(${(d * -16).toFixed(2)}deg) scale(${(1 - Math.abs(d) * .09).toFixed(3)})`;
    }
  }
  index = i;
  if (App.view === 'wishes') gsap.set($('line'), { scaleX: (i + 1) / n });
  const on = document.activeElement, last = i === n - 1;
  $('prev').disabled = i === 0; $('next').disabled = last;
  if (on === $('next') && last || on === $('prev') && !i) App.focusOn(deck);   // the button they were on has just gone out
  if (!$('q').value.trim()) $('tell').textContent = `${i + 1} of ${n}${common ? ' for everyone' : ''}`;
}
let was = 0;
deck.addEventListener('scroll', () => { const p = list ? deck.scrollTop : deck.scrollLeft, d = p - was; was = p; where(); App.scene?.spin(d * .001); App.scene?.scroll(p * .5, d); }, { passive: true });
$('prev').onclick = () => go(index - 1); $('next').onclick = () => go(index + 1);
$('mode').onclick = () => {
  const id = shown[index]?.id;
  gsap.timeline().to(deck, { opacity: 0, y: 24, duration: D(.3), ease: 'power2.in' })
    .add(() => { list = !list; store.set('tyg-read', list ? 'list' : 'cards'); jumpTo = id; draw(); })
    .to(deck, { opacity: 1, y: 0, duration: D(.5), ease: 'power2.out', clearProps: 'transform,opacity' });
};
let typing; $('q').addEventListener('input', () => { common = false; clearTimeout(typing); typing = setTimeout(draw, 160); });
$('q').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('q').blur(); } });
addEventListener('keydown', e => { if (App.view === 'wishes' && !list && e.target !== $('q') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); go(index + (e.key === 'ArrowRight' ? 1 : -1)); } });
$('to-lanterns').onclick = () => App.open('lanterns');
hooks.open.push((name, from) => {
  gsap.to($('line'), { opacity: name === 'wishes' ? 1 : 0, duration: D(.4) });
  if (name !== 'wishes') return;
  if (from === 'home') common = false;
  if (App.finding) $('q').value = '';
  else if (from === 'home' && !jumpTo) $('q').value = '';
  $('fresh').hidden = true;
  gsap.set($('wishes'), { visibility: 'visible' }); draw(); gsap.set($('wishes'), { visibility: 'hidden' });
  load();
});
addEventListener('resize', () => { if (App.view === 'wishes' && !list) go(index, false); });

/* ---------- loading, and new wishes while the page is open ---------- */
let sure = false, loading = false, down = false;                    // down: the last try did not get through
function showCount() { $('count').textContent = all.length ? `${all.length} ${all.length === 1 ? W.one : W.many}${App.over ? ' from TYG' : AT ? ' so far' : ''}` : !sure ? down ? 'Could not load' : 'Loading' : App.over ? 'Everything we shared' : 'Everything shared so far'; App.count = all.length; App.run('count', all.length, sure, down); }
/* The count drives the shared goals. `sure` is false until the sheet has answered. */
const key = l => l.map(w => w.id + (w.can ? '+' : '')).join();
async function load(quiet) {
  if (loading || busy) return;
  loading = true; failed = false;
  const before = all, asked = performance.now(); if (!quiet && !all.length) draw();
  let next = null; const was = sure;
  try { next = await Store.list(); } catch (e) { failed = true; }
  loading = false; down = !next; if (next) sure = true; else showCount();
  if (next && (want.size || asked < heartsAt)) for (const w of next) { const o = find(w.id); if (o && w.hearts !== null) w.hearts = o.hearts ?? w.hearts; }
  else if (next) for (const w of next) { const o = find(w.id); if (o) o.hearts = w.hearts; }
  if (next) paintHearts();
  if (!next || key(next) === key(before)) { if (!all.length && App.view === 'wishes') draw(); if (next) { dress(); showCount(); heartsWaiting() || giftsWaiting(); } return; }
  if (before !== all) return;                          // a wish was sent meanwhile: the next check picks it up
  const known = new Set(all.map(w => w.id)), fresh = next.filter(w => !known.has(w.id)).length;
  const live = known.size || was ? next.filter(w => !known.has(w.id) && !Store.mine(w)) : [];
  all = next; showCount(); dress(); heartsWaiting() || giftsWaiting() || arrivals(live);
  if (App.view !== 'wishes') return;
  if (!quiet || !shown.length || !fresh) return draw(true);
  $('fresh').hidden = false; $('fresh').textContent = fresh === 1 ? 'Show 1 new ' + W.one : `Show ${fresh} new ${W.many}`;
}
/* Wishes that came in while this page was open: each one's lantern rises off the lake, one after another */
function arrivals(list) {
  if (!list.length || App.view !== 'home' || document.hidden || body.classList.contains('free') || body.classList.contains('finale') || body.classList.contains('touring')) return;
  const come = list.slice(0, 5).reverse();
  come.forEach((w, i) => gsap.delayedCall(i * 1.6, () => { if (App.view === 'home' && !App.scene?.hold && App.scene?.arrive(w.from.trim())) App.chime?.(3 + i); }));
  const w = list[0]; tag(list.length === 1 ? `A new ${W.one} from ${w.from}` : `${list.length} new ${W.many}`, () => list.length === 1 ? readOne(w) : (filter(''), App.open('wishes')), 30000);
}
$('fresh').onclick = () => { $('fresh').hidden = true; draw(); App.focusOn(App.haven()); };
showCount();
const begin = setInterval(() => { if (!App.ready) return; clearInterval(begin); dress(); load(true); }, 200);
setInterval(() => { if (App.ready && !document.hidden && Store.open) load(true); }, 45000);
addEventListener('online', () => { if (App.ready && Store.open) load(true); });
document.addEventListener('visibilitychange', () => { if (App.ready && !document.hidden && Store.open) load(true); });
}
