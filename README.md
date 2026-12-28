# App Name TBD — Tunisian Deal Tracker

A deal tracker for Tunisian fashion, sportswear and sneaker stores.
It runs as a website (and installable web app) and as an Android app.

The app name is a placeholder. Change it in `index.html`, `manifest.webmanifest`,
`app.js` and `data/*.js` when you pick a real name.

## What it does

- **Account**: sign up with a name, an email and a password, or continue without
  one. The password is hashed (SHA-256) and the account stays on the device.
  The Alerts tab shows the account and a Log out button.
- **Product photos**: each deal card shows a product picture. The demo photos
  live in `assets/products/`. A real feed can send its own `image` URL.
- **In stock only**: the feed hides every deal that is sold out (`stock: false`)
  or outside its validity dates. Notifications use the same rule.
- **First run**: pick from a list of Tunisian stores (Zen, Peak, Hummel, Exist, HA,
  LC Waikiki, DeFacto, Jumia Fashion, MyTek, D'stock, Barsha).
- **Deal feed**: product photo, store, old price and new price in TND, discount
  badge, validity dates, and a "View deal" button that opens the product page
  (`deal.url`), not the store home page.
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
  "category": "women", "emoji": "🧥", "image": "https://…/photo.jpg",
  "price": 149.9, "oldPrice": 249.9, "stock": true,
  "start": "2026-12-20", "end": "2027-01-10", "url": "https://…/product" } ] }
```

`url` must be the product page. `image` is any https photo. `stock: false` hides
 the deal. A deal whose `end` date has passed is hidden too.

## Real deals

`scripts/scrape.mjs` reads public store pages and writes `data/deals.json`:

```bash
node scripts/scrape.mjs
```

It reads today:

- **Exist** — promotions pages (PrestaShop). Real photo, real price, real product link.
- **Tunisianet** — promotions pages (PrestaShop).
- **Hummel** — promotions page, when a product is reduced.
- **Peak** — Shopify `products.json`. Works from GitHub, not from every network.

Each deal keeps the store photo (`image`), the product page (`url`), the old price,
the new price and the stock state. Only products that are reduced and in stock
are written.

`.github/workflows/scrape.yml` runs the script every 6 hours on GitHub and commits
the new feed, so the app shows fresh prices without a server of your own.

Stores that answer with a Cloudflare check or block the reader (MyTek, Barsha,
Jumia, Zen, DeFacto, LC Waikiki) are not read yet.

## User account

Accounts are stored under `appname.tbd.accounts.v1` (email and password hash only).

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
