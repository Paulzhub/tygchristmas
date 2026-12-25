# TYG Christmas

A Christmas wish site for The Youth Gathering. Visitors leave a wish for one friend or for everyone, and a bauble with the sender's name lights up on the tree.

It is a static site with no build step, made for GitHub Pages: **Settings > Pages > Deploy from a branch > main, / (root)**.

## Try it on a computer

Run `python3 -m http.server` in this folder and open `http://localhost:8000`. On localhost, with no `sheetUrl` set, wishes are kept only in that browser.

## Where wishes are saved

GitHub Pages cannot store anything, so wishes go to a private Google Sheet through a small script.

1. Make a new Google Sheet, then open **Extensions > Apps Script**.
2. Replace what is there with `google-sheet/Code.gs`, and save.
3. Choose `setup` next to **Run**, press **Run**, and allow access. A **Wishes** tab appears in the sheet.
4. **Deploy > New deployment > Web app**. Execute as: **Me**. Who has access: **Anyone**. Press **Deploy**.
5. Put the web app URL in `sheetUrl` in `js/config.js`.

People can delete their own wish from the phone that sent it: each wish carries a secret key, kept on that phone and in the sheet's Key column. To remove any wish yourself, delete its row in the sheet. It leaves the site within about a minute. Hearts are counted in the Hearts column. The heart buttons stay hidden until the sheet runs a script that has them. After changing the script, use **Deploy > Manage deployments > Edit > New version**, so the URL stays the same.

## Files

| File | Controls |
| --- | --- |
| `index.html` | text and page structure |
| `css/site.css` | colours, type and layout |
| `js/app.js` | loading, themes and page changes |
| `js/nativity.js`, `art/` | the nativity on the loading screen: figures from particles, star and rays |
| `js/scene.js` | tree, named baubles, star, dust and snow |
| `js/tree-touch.js` | touch play on the home page, and chimes |
| `js/wishes.js` | the form, lighting a bauble, and reading wishes |
| `js/store.js` | saving, loading and deleting wishes |
| `js/config.js` | the sheet's address, and the golden bauble's message |
| `js/goals.js` | shared goals, Christmas countdown, snowstorm and golden bauble |
| `js/ink.js` | saving or sharing a finger-written name |
| `js/card.js` | sharing a wish as a picture |
| `js/candle.js` | candlelight mode |
| `js/lanterns.js` | the sky of wish lanterns |
| `js/tour.js` | the walkthrough on a first visit |
| `google-sheet/Code.gs` | the script that runs in the Google Sheet |
| `js/install.js`, `sw.js` | installing to a phone, and opening offline |

Libraries in `vendor/`: three.js r160 (MIT) and GSAP 3.15 (GSAP standard licence). Fonts in `fonts/`: Marcellus and Hind (SIL Open Font License).
