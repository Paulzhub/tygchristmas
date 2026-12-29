/* The wish form, the named bauble that lights up when a wish is sent, and reading the wishes. */
{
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
const contact = s => /(?:\d[\s().-]*){8,}/.test(s) || /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(s) || /https?:|www\./i.test(s);
function check() {
  const w = { from: clean(F.from.value), to: toAll() ? '' : clean(F.to.value), text: clean(F.text.value) };
  const bad = {
    from: !w.from ? 'Enter your first name.' : contact(w.from) ? 'Use only your first name here.' : '',
    to: toAll() ? '' : !w.to ? 'Enter their first name, or choose Everyone.' : contact(w.to) ? 'Use only their first name here.' : '',
    text: !w.text ? 'Write your wish.' : contact(w.text) ? 'Take out the phone number, email or link. Anyone can read this.' : '',
  };
  for (const k in bad) say(k, bad[k]);
  const first = Object.keys(bad).find(k => bad[k]);
  if (first) { $(first).focus(); return null; }
  return w;
}
const newId = () => crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
let busy = false;
function sending(on) { busy = on; $('send').disabled = on; $('send').textContent = on ? 'Sending' : 'Send the wish'; }
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (busy) return;
  $('send-err').textContent = '';
  const w = check(); if (!w) return;
  if (!Store.open) { $('send-err').textContent = 'Wishes are not open yet. Your words are kept on this phone, so try again soon.'; return; }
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
    else { $('sent-for').textContent = w.to ? `For ${w.to}, from ${w.from}.` : `For everyone, from ${w.from}.`; flip(true); }
  } catch (err) {
    $('send-err').textContent = err.why === 'busy' ? 'Many wishes are arriving at once. Yours is still here, so please try again in a minute.' : navigator.onLine ? 'Your wish was not sent. Your words are still here, so please try again.' : 'You are offline. Your words are kept here, so send them when you are back online.';
  }
  sending(false);
});
function flip(sent) { form.hidden = sent; $('sent').hidden = !sent; $('wish').scrollTop = 0; if (sent) $('sent').querySelector('h2').focus({ preventScroll: true }); }
$('see').onclick = () => { filter(''); App.open('wishes'); };
$('again').onclick = () => { flip(false); F.text.focus(); };

/* ---------- the bauble ---------- */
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
  tag(`${w.from}, your wish is on the tree`, () => readOne(w), 14000);
  const back = () => {
    clearTimeout(homeTimer); hooks['zoomed-out'].splice(hooks['zoomed-out'].indexOf(back), 1);
    t.kill(); k.on.value = 1; s.U.uFlash.value = 0;
    gsap.to(k.b, { grow: 1, front: 0, duration: D(1), ease: 'power2.inOut', overwrite: true });
  };
  hooks['zoomed-out'].push(back);
  t.add(() => { homeTimer = setTimeout(() => { if (s.hold) App.setMode(''); }, 3500); });   // touching the tree cancels this
}
/* The small button that names a wish, under the tree */
let tagTimer;
function tag(text, act, ms = 9000) {
  clearTimeout(tagTimer);
  $('tag').textContent = text;
  $('tag').onclick = act;
  gsap.to($('tag'), { autoAlpha: 1, y: 0, duration: D(.6), overwrite: true });
  tagTimer = setTimeout(hideTag, ms);
}
const readOne = w => { filter(''); jumpTo = w.id; App.open('wishes'); };
function hideTag() { gsap.to($('tag'), { autoAlpha: 0, y: 16, duration: D(.4), overwrite: true }); }
hooks.bauble.push(name => { const w = all.find(x => same(x.from, name)); if (w) tag(`Read ${name}’s wish`, () => readOne(w)); });
hooks.open.push(name => { hideTag(); if (name === 'wish') flip(false); });
hooks.settle.push(name => {
  if (name === 'home') showWaiting();
  else if (name === 'wish') $('wish-title').focus({ preventScroll: true });
  else if (name === 'wishes') { if (App.finding) $('q').focus({ preventScroll: true }); else deck.focus({ preventScroll: true }); App.finding = false; }
});
function dress() {                                     // one bauble a sender, newest first
  const s = App.scene; if (!s || s.hold || body.classList.contains('free')) return;
  const seen = new Set(), names = [];
  for (const w of all) { const k = w.from.trim().toLocaleLowerCase(); if (k && !seen.has(k)) { seen.add(k); names.push(w.from.trim()); } if (names.length >= s.baubles) break; }
  s.names(names);
}

/* ---------- gifts: a wish for you is wrapped until you open it ---------- */
const readList = k => { try { return JSON.parse(store.get(k)) || []; } catch (e) { return []; } };
const opened = new Set(readList('tyg-opened'));
let wrapped = new Set();
const isFor = (w, name) => w.to && (same(w.to, name) || w.to.trim().split(/\s+/).some(p => same(p, name)));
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
    gsap.timeline({ onComplete: () => { g.remove(); slide.classList.remove('wrapped'); c.inert = false; c.tabIndex = -1; c.focus({ preventScroll: true }); } })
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
  tag(mine.length === 1 ? `${me}, a gift is waiting for you` : `${me}, ${mine.length} gifts are waiting for you`, () => { filter(me); jumpTo = mine[0].id; App.open('wishes'); }, 12000);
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
    $('open-lantern').close(); draw(); $('say').textContent = 'Your wish was deleted';
  } catch (e) {
    $('del-err').textContent = !navigator.onLine ? 'You are offline. Try again when you are back online.' : e.why === 'key' ? 'This phone can no longer delete that wish. Ask a TYG leader to remove it.' : 'It was not deleted. Please try again.';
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
    if (mine) { b.removeAttribute('aria-pressed'); b.setAttribute('aria-label', `${many(n)} on your wish`); }
    else { b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', n ? `Love this wish. ${many(n)}` : 'Love this wish'); }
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
  } catch (e) { App.cheer(e.why === 'gone' ? 'That wish was taken down' : 'Your heart was not sent', e.why === 'gone' ? '' : navigator.onLine ? 'Please try again in a minute' : 'You are offline', 3500); }
  want.delete(id); heartsAt = performance.now(); paintHearts();
}
/* On the home page, tell the sender when their wishes were loved */
function heartsWaiting() {
  if (App.view !== 'home' || body.classList.contains('free') || body.classList.contains('touring') || waiting) return false;
  let seen = {}; try { seen = JSON.parse(store.get('tyg-hearts')) || {}; } catch (e) {}
  const mine = all.filter(w => w.hearts && Store.mine(w)), fresh = mine.filter(w => w.hearts > (seen[w.id] || 0));
  if (!fresh.length) return false;
  const n = fresh.reduce((s, w) => s + w.hearts - (seen[w.id] || 0), 0);
  store.set('tyg-hearts', JSON.stringify(Object.fromEntries(mine.map(w => [w.id, w.hearts]))));
  tag(`Your ${fresh.length === 1 ? 'wish' : 'wishes'} got ${many(n)}`, () => readOne(fresh[0]), 12000);
  return true;
}
App.wishes = { all: () => all, card: w => make(w, true) };

/* ---------- reading ---------- */
let shown = [], cards = [], index = 0, jumpTo = null, list = store.get('tyg-read') === 'list';
const date = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long' });
function acts(w) {
  const row = document.createElement('div'), put = (cls, text, act) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; b.onclick = act; row.append(b); return b; };
  row.className = 'acts';
  const h = put('heart', '', () => love(w.id, h)); h.dataset.id = w.id;
  h.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.300C6.500 16 3.300 12.900 3.300 9.200a4.600 4.600 0 0 1 8.700-2.100 4.600 4.600 0 0 1 8.700 2.100c0 3.700-3.200 6.800-8.700 11.100z"/></svg><span></span>';
  if (App.shareCard) put('text', 'Share', () => App.shareCard(w));
  if (Store.mine(w)) put('text last', 'Delete my wish', () => askDelete(w));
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
  const has = n => n.toLocaleLowerCase().split(/\s+/).some(p => p.startsWith(q.toLocaleLowerCase())) || n.toLocaleLowerCase().startsWith(q.toLocaleLowerCase());
  const mine = q ? all.filter(w => w.to && has(w.to)) : all, by = q ? all.filter(w => !(w.to && has(w.to)) && has(w.from)) : [];
  wrapped = new Set(q ? mine.filter(w => isFor(w, q) && !opened.has(w.id)).map(w => w.id) : []);
  shown = [...mine, ...by];
  deck.replaceChildren(...shown.map(w => make(w))); cards = [...deck.children];
  $('tell').textContent = q && shown.length ? [`${mine.length} for ${q}`, by.length ? `${by.length} written by ${q}` : ''].filter(Boolean).join(', ') : '';
  const none = !shown.length;
  $('empty').hidden = !none; deck.hidden = none; $('deckbar').hidden = none;
  if (none) {
    const [h, p, b] = $('empty').children;
    h.textContent = q ? `No wishes for ${q} yet` : failed ? 'The wishes did not load' : loading ? 'Loading the wishes' : 'No wishes yet';
    p.textContent = q ? 'Check the spelling.' : failed ? 'Check your internet connection, then try again.' : loading ? '' : '';
    b.textContent = failed && !q ? 'Try again' : 'Leave a wish'; b.hidden = loading && !q;
    b.onclick = () => failed && !q ? load() : App.open('wish');
  }
  $('wishes').classList.toggle('list', list);
  $('mode').textContent = list ? 'Cards' : 'List'; $('mode').setAttribute('aria-label', list ? 'View as cards' : 'View as a list');
  const at = Math.max(0, shown.findIndex(w => w.id === id));
  index = -1; go(at, false); where();
}
function filter(q) { $('q').value = q; draw(); }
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
  $('prev').disabled = i === 0; $('next').disabled = i === n - 1;
  if (!$('q').value.trim()) $('tell').textContent = `${i + 1} of ${n}`;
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
let typing; $('q').addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(draw, 160); });
$('q').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('q').blur(); } });
addEventListener('keydown', e => { if (App.view === 'wishes' && !list && e.target !== $('q') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); go(index + (e.key === 'ArrowRight' ? 1 : -1)); } });
$('to-lanterns').onclick = () => App.open('lanterns');
hooks.open.push((name, from) => {
  gsap.to($('line'), { opacity: name === 'wishes' ? 1 : 0, duration: D(.4) });
  if (name !== 'wishes') return;
  if (App.finding) $('q').value = '';
  else if (from === 'home' && !jumpTo) $('q').value = '';
  $('fresh').hidden = true;
  gsap.set($('wishes'), { visibility: 'visible' }); draw(); gsap.set($('wishes'), { visibility: 'hidden' });
  load();
});
addEventListener('resize', () => { if (App.view === 'wishes' && !list) go(index, false); });

/* ---------- loading, and new wishes while the page is open ---------- */
let loading = false;
function showCount() { $('count').textContent = all.length ? `${all.length} ${all.length === 1 ? 'wish' : 'wishes'} from TYG` : 'Everything we shared'; App.count = all.length; App.run('count', all.length, sure); }
/* The count drives the shared goals. `sure` is false until the sheet has answered. */
let sure = false;
const key = l => l.map(w => w.id + (w.can ? '+' : '')).join();
async function load(quiet) {
  if (loading || busy) return;
  loading = true; failed = false;
  const before = all, asked = performance.now(); if (!quiet && !all.length) draw();
  let next = null;
  try { next = await Store.list(); } catch (e) { failed = true; }
  loading = false; if (next) sure = true;
  if (next && (want.size || asked < heartsAt)) for (const w of next) { const o = find(w.id); if (o && w.hearts !== null) w.hearts = o.hearts ?? w.hearts; }
  else if (next) for (const w of next) { const o = find(w.id); if (o) o.hearts = w.hearts; }
  if (next) paintHearts();
  if (!next || key(next) === key(before)) { if (!all.length && App.view === 'wishes') draw(); if (next) { dress(); showCount(); heartsWaiting() || giftsWaiting(); } return; }
  if (before !== all) return;                          // a wish was sent meanwhile: the next check picks it up
  const known = new Set(all.map(w => w.id)), fresh = next.filter(w => !known.has(w.id)).length;
  all = next; showCount(); dress(); heartsWaiting() || giftsWaiting();
  if (App.view !== 'wishes') return;
  if (!quiet || !shown.length || !fresh) return draw(true);
  $('fresh').hidden = false; $('fresh').textContent = fresh === 1 ? 'Show 1 new wish' : `Show ${fresh} new wishes`;
}
$('fresh').onclick = () => { $('fresh').hidden = true; draw(); };
showCount();
const begin = setInterval(() => { if (!App.ready) return; clearInterval(begin); dress(); load(true); }, 200);
setInterval(() => { if (App.ready && !document.hidden && Store.open) load(true); }, 45000);
document.addEventListener('visibilitychange', () => { if (App.ready && !document.hidden && Store.open) load(true); });
}
