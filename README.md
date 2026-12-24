# TYG Christmas

A Christmas wish site for The Youth Gathering. Visitors leave a wish for one friend or for everyone, and a bauble with the sender's name lights up on the tree.

It is a static site with no build step, made for GitHub Pages: **Settings > Pages > Deploy from a branch > main, / (root)**.

## Try it on a computer

Run `python3 -m http.server` in this folder and open `http://localhost:8000`. On localhost, with no `wixClientId` set, wishes are kept only in that browser.

## Where wishes are saved

GitHub Pages cannot store anything, so wishes go to a Wix CMS collection. `js/config.js` holds its public client id. The collection needs three text fields (`from`, `to`, `text`) and these permissions: anyone can read and add, only admins can change or delete. While the id is empty, the form says wishes are not open yet.

To remove a wish, delete its row in the Wix dashboard. It leaves the site at the next refresh.

## Files

| File | Controls |
| --- | --- |
| `index.html` | text and page structure |
| `css/site.css` | colours, type and layout |
| `js/app.js` | loading, themes and page changes |
| `js/scene.js` | tree, named baubles, star, dust and snow |
| `js/tree-touch.js` | touch play on the home page, and chimes |
| `js/wishes.js` | the form, lighting a bauble, and reading wishes |
| `js/store.js` | saving and loading wishes |
| `js/install.js`, `sw.js` | installing to a phone, and opening offline |

Libraries in `vendor/`: three.js r160 (MIT) and GSAP 3.15 (GSAP standard licence). Fonts in `fonts/`: Marcellus and Hind (SIL Open Font License).
