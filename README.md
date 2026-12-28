# App Name TBD — Tunisian Deal Tracker

A deal tracker for Tunisian fashion, sportswear and sneaker stores.
It runs as a website (and installable web app) and as an Android app.

The app name is a placeholder. Change it in `index.html`, `manifest.webmanifest`,
`app.js` and `data/*.js` when you pick a real name.

## What it does

- **First run**: pick from a list of Tunisian stores (Zen, Peak, Hummel, Exist, HA,
  LC Waikiki, DeFacto, Jumia Fashion, MyTek, D'stock, Barsha).
- **Deal feed**: product, store, old price and new price in TND, discount badge,
  validity dates, and a "View deal" button that opens the store page.
- **Categories**: Men, Women, Kids, Sneakers & Footwear, Sportswear, Accessories,
  and "Under 50 TND" for flash sales. Search and store filters work on top.
- **Saved**: keep deals in a wishlist.
- **Stores**: add your own website (name, URL, icon, colour, category), edit it,
  remove it, or switch tracking off.
- **Alerts**: pick a maximum price and a minimum discount. New deals that match
  send a phone notification, for example:
  `🔥 New deal at Zen! 40% off, now 149.9 TND. Valid from 20 Dec to 10 Jan.`
- **Dark mode**: follows the phone, or switch it by hand.
- **Backup**: export and import your data as a JSON file.

## Files

```
index.html              app shell (onboarding, feed, saved, stores, alerts)
styles.css              design system, light and dark
app.js                  all logic, no framework, no build step
data/seed.js            bundled sample stores and deals (works offline)
data/deals.json         the live feed, served from GitHub
sw.js                   offline cache for the web version
manifest.webmanifest    installable web app details
assets/icons/           app icons
scripts/build-feed.mjs  rebuild data/deals.json from data/seed.js
scripts/make-icons.py   redraw the icons
android/                Android project (WebView shell + background check)
```

## Run the website

```bash
python -m http.server 8000
# open http://127.0.0.1:8000
```

Or open `index.html` directly. The bundled deals work over `file://`; only the
live feed and the service worker need a server.

## The live feed

The app downloads `data/deals.json` from GitHub raw:

```
https://raw.githubusercontent.com/minkusfeeny1-art/my-project/main/data/deals.json
```

Format:

```json
{ "updated": "…", "deals": [ { "id": "zen-001", "storeId": "zen", "title": "…",
  "category": "women", "emoji": "🧥", "price": 149.9, "oldPrice": 249.9,
  "start": "2026-12-20", "end": "2027-01-10", "url": "https://…" } ] }
```

To publish a new deal, edit `data/deals.json`, push to `main`, and the app picks it
up on the next check.

## Android app

The `android/` folder holds a small Java WebView shell. It loads the web app from
`app/src/main/assets/www`, asks for `INTERNET`, `RECEIVE_BOOT_COMPLETED` and
`POST_NOTIFICATIONS`, and uses `JobScheduler` to check the feed in the background.
Build steps are in `android/README.md`.

## User data

Stores, saved deals, filters and theme live in `localStorage` under
`appname.tbd.v2`. Nothing leaves the phone. Use Export/Import to move it.

## Prices

Sample prices and dates are made up for the demo. They are close to real Tunisian
price levels, but always check the store page before you buy.
