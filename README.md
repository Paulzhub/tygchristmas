# The Youth Gathering

The Youth Gathering's own site. Between occasions the home page is the **TYG page**, where anyone can leave a message. For each occasion through the year (festivals, anniversaries, birthdays) the home page opens that occasion's own page. An occasion ends after 2 days, the day itself and the day after. The home page is then the TYG page again, and the occasion is kept, whole, under **Memories**.

It is a static site with no build step, made for GitHub Pages: **Settings > Pages > Deploy from a branch > main, / (root)**.

Based on puletkhonehsonlepah version 19, commit 0590486.

## Try it on a computer

Run `python3 -m http.server` in this folder and open `http://localhost:8000`. It talks to TYG's real sheet unless `sheetUrl` in `shared/js/sheet.js` is empty. On localhost with no `sheetUrl`, wishes are kept only in that browser.

## Where wishes are saved

GitHub Pages cannot store anything, so wishes go to a private Google Sheet through a small script, `google-sheet/Code.gs`.

- Messages from the TYG page go to the tab **Friends 2027** (`event` in `js/config.js`).
- Every occasion has its own tab. The site sends the occasion's name with every request (`event` in its own `js/config.js`), and the script makes the tab when the first wish arrives: `new-year-2027` becomes **New Year 2027**. The occasion must be listed in the tab **Occasions**.
- The tab **Occasions** says what the script accepts. Each row has the occasion's name (`words-with-dashes-2027`), its last day (new wishes stop when that day ends in India, empty means no end) and a tick for taking wishes. Changes there work within about a minute, with no new version of the script.
- **To pause new wishes and hearts**, untick the occasion in that tab. Everything already there can still be read.
- At most 30 wishes a minute and 150 an hour are taken, over all occasions together.
- What counts as a phone number, email address or link is written twice, in `google-sheet/Code.gs` and in `shared/js/wishes.js` (and in `new-year-2027/js/wishes.js`). Keep them the same.
- The script remembers each tab, so it still finds one that was renamed. If a tab that was in use is deleted, the script answers with an error instead of an empty list. The site then says the wishes did not load, and phones keep the copies they have. Bring the tab back with **File > Version history** in the sheet. Only if it was deleted on purpose, run `forgetDeletedTabs` once in the script editor.
- To remove a wish, delete its row. It leaves the site within about a minute. People can delete their own wish from the phone that sent it.
- After changing the script, run `setup` once, then use **Deploy > Manage deployments > Edit > New version**, so the address stays the same.

## Backups, and moving to another sheet

- The sheet is the only full copy of the wishes. After each occasion, download it with **File > Download > Microsoft Excel** and keep the file private: the Key column lets anyone delete wishes. Never put wishes in this repository, which is public and keeps its history.
- When filling a new sheet from a copy, keep every column. Without ID and Key, people can no longer delete their own wishes.
- Fill the new sheet and deploy its script first. Only then put the script's new address in `shared/js/sheet.js`, and in **every** past occasion's folder: its own `shared/js/sheet.js`, or `js/config.js` in `new-year-2027/` and `christmas-2026/`. A phone that reaches an empty sheet replaces its saved copy with an empty one.

## How the folders fit together

- `shared/` is the site itself: the scene, the pages, the wishes and the layout. The TYG page uses it, and so does every new occasion. Fix or improve something there once and both have it.
- `js/` and `css/` at the top hold what is only the TYG page's: its words, its colours and the list of occasions.
- Each occasion has a folder with only its own words, colours, pictures and effects.
- An occasion that is over gets its own copy of `shared/`, so later changes never alter a memory. `new-year-2027/` and `christmas-2026/` were made before `shared/` and have always had a full copy.
- Memories use `vendor/`, `fonts/`, `icons/` and `js/now.js` from the site itself. Never overwrite a library or a font. Add a new version under a new name. New app icons need new names too, because phones that have the app only look for a new icon when its address changes.
- Don't move `index.html`, `sw.js`, `manifest.webmanifest` or an occasion's folder. Links people have shared and installed apps use those addresses.

## Adding a new occasion

1. Run `node tools/new-occasion.js easter-2027 "Easter 2027" 2027-03-28`. It makes the folder, with the TYG page's colours, the shared goals and the fireworks button.
2. Change it for the occasion: the words in `js/config.js` and `index.html`, and the colours in `css/look.css` and `js/look.js`. Anything special goes in its own scripts, added to its `index.html`. For an opening with numbers, a countdown or a finale, copy from `js/opening.js` and `js/goals.js` in `new-year-2027/` (see `App.party` in `shared/js/goals.js` and the opening in `shared/js/app.js`). A new `event` shows the walkthrough once to everyone again, so check that its words in `shared/js/tour.js` fit. No candle button.
3. Add two pictures to the folder: `cover.jpg` (860 x 740) for Memories and `share.jpg` (1200 x 630) for the link preview.
4. Add it to the top of the list in `js/now.js` with its name, the date it may first show and its day. It ends by itself after 2 days. Add `days` only when an occasion should last longer or shorter. Memories, the offline copy and the link preview all follow this list.
5. Run `node tools/icons.js easter-2027`. It draws the app icons from the occasion's own scene. The `theme-color` line in its `index.html` is the colour behind the icon while the app opens.
6. In the Google Sheet, add a row for it to the tab **Occasions**, with the same last day as in `js/now.js`. Without it the page says wishes are not open yet.
7. Raise `VERSION` in `sw.js`. Do this with every change to the site, however small: phones keep the version they have until it changes.

When it is over, run `node tools/freeze.js easter-2027` before the next change to `shared/`, and raise `VERSION`.

## Tests

Every pull request is checked on GitHub (`.github/workflows/tests.yml`). To run the checks on a computer with Node:

- `node tests/files.js origin/main` checks that every file a page asks for is there, that the list of occasions agrees with the folders, and that `VERSION` was raised.
- `node tests/sheet.js` runs `google-sheet/Code.gs` against a made-up sheet.
- `node tests/site.js` uses every page on simulated phones: dark, light, reduced motion and offline. It also makes a new occasion and turns it into a memory, in a copy of the site. The first time, run `npm ci` and `npx playwright install chromium` in `tests/`. For one check, add part of its name, such as `node tests/site.js Christmas`.

The tests use made-up wishes and never reach the real Google Sheet.

### The link preview

The preview an app like WhatsApp shows for the site's address follows the occasion that is on. A small job on GitHub (`.github/workflows/preview.yml`) runs `tools/preview.js` just after midnight in India and after every change to `main`, and copies the title, words and picture (`og:` lines) from the occasion's `index.html` into the home page's. So each occasion has its own `og:` lines, and its picture is `share.jpg` in its folder.

- `main` must be the repository's default branch, or the nightly run does not happen.
- GitHub stops nightly runs after 60 days without any change to the repository, so every run also turns itself on again. If it ever stops, turn it on under **Actions > Link preview**.
- Previews already sent in a chat don't change, and apps may keep an old one for a while.

### The app icon and loading screen

The same job switches the installed app's icon and loading colour (`manifest.webmanifest`) to those of the page that is on: the occasion's, or the TYG page's between occasions. They come from the `rel="icon"` and `theme-color` lines of that page's `index.html`.

- The phone decides when to show it. Chrome on Android may first ask the person, under **Review app update** in its menu.
- An iPhone keeps the icon it was added with. To change it, remove the app and add it again.

To see a change of page before its day, move the clock of a test browser.

## Getting wishes written, delivered and found

Keep these for a new occasion too:

- The walkthrough ends on leaving a wish. Its words are in `shared/js/tour.js`.
- "Tell <name>" shares a short note with the link. The note is in `tellThem` in `shared/js/wishes.js`, and what it calls the wish is `mine` in the occasion's `js/config.js`.
- `shared/js/names.js` decides whose wish is whose. It ignores titles such as Pu and Pi; add others to its list.
- The close-up and the writing each add a step to the browser history, so the phone's Back button closes them and stays on the site.

## Keeping it usable for everyone

Keep these when changing a page or copying it for a new occasion:

- `App.say('…')` speaks to a screen reader. Use it for anything only shown by the scene.
- `App.focusOn(element)` puts a keyboard or screen reader somewhere sensible after a page changes or a button goes away.
- The Pause button beside the hill stops the scene. Check `App.resting()` before starting a new effect, so it also stays off with reduced motion.
- The home page scrolls by itself (`tall`) when it does not fit the screen. Two fingers on the words enlarge the page, and on the hilltop they bring the scene closer.
- Fireworks must stay under 3 flashes a second.

## Keeping it quick and light

Keep these for a new occasion too:

- The site opens from the files already on the phone (`sw.js`), so it opens on a bad signal. A new version is fetched while the site is open and shows on the visit after. Wishes are always loaded live.
- Scripts are marked `defer`, so they download together. `three.min.js` is `async`: the site must open without it. `js/now.js` and `shared/js/theme.js` have neither, because they run before the page shows.
- The offline copy is made after the opening (`shared/js/install.js`). It holds the TYG page and the newest occasion, with every script and style their `index.html` asks for. A past occasion is kept once it is opened, until the next version.
- The scene is drawn about 30 times a second behind another page and twice a second while it is paused. If you add something to the scene that moves by itself, without a GSAP tween, add it to `moving` in `shared/js/scene.js`.

## Files

| File | Controls |
| --- | --- |
| `index.html` | the text and structure of the TYG page |
| `js/now.js` | the one list of occasions: which is on, from when, and when it ends |
| `js/config.js`, `js/look.js`, `css/look.css` | the TYG page's words, and its colours |
| `js/home.js` | the valley's lamps, always lit on the TYG page |
| `shared/css/site.css` | type and layout |
| `shared/js/sheet.js` | the sheet's address |
| `shared/js/app.js` | loading, themes and page changes |
| `shared/js/scene.js` | the cross, hills, sky, named lanterns and dust |
| `shared/js/paper.js` | the lit paper of a lantern |
| `shared/js/touch.js` | touch play on the home page, and chimes |
| `shared/js/wishes.js` | the form, lighting a lantern, and reading wishes |
| `shared/js/store.js` | saving, loading and deleting wishes |
| `shared/js/cheer.js` | short messages and the golden lantern |
| `shared/js/goals.js` | shared goals and the fireworks button, for occasions |
| `shared/js/memories.js` | the page of past occasions |
| `shared/js/ink.js` | saving or sharing a finger-written name |
| `shared/js/card.js` | sharing a wish as a picture |
| `shared/js/lanterns.js` | the sky of wish lanterns |
| `shared/js/tour.js` | the walkthrough, shown on the first visit of every occasion |
| `shared/js/install.js`, `sw.js` | installing to a phone, and opening offline |
| `new-year-2027/` | New Year 2027, with its own opening (`js/opening.js`), goals, countdown and fireworks (`js/goals.js`) |
| `christmas-2026/` | Christmas 2026, kept as a memory |
| `tools/icons.js` | drawing the app icons of an occasion or the TYG page |
| `tools/new-occasion.js`, `tools/freeze.js` | making an occasion's folder, and giving it its own copy when it is over |
| `tools/preview.js`, `tools/tyg-preview.html` | the link preview, and its words between occasions |
| `tests/` | the checks |
| `google-sheet/Code.gs` | the script that runs in the Google Sheet |

Libraries in `vendor/`: three.js r160 (MIT) and GSAP 3.15 (GSAP standard licence). Fonts in `fonts/`: Marcellus and Hind (SIL Open Font License, in the same folder).
