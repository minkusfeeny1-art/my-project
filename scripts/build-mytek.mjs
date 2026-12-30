/* Turn the MyTek cards collected in the real browser (scripts/mytek-raw.json)
   into clean deals in data/mytek.json.
   Run: node scripts/build-mytek.mjs

   Only cards that show a reduction, a real photo and the stock text
   "En stock" are kept. scrape.mjs merges data/mytek.json into the feed. */

import { readFileSync, writeFileSync, existsSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const RAW_PATH = ROOT + "/scripts/mytek-raw.json";
const OUT_PATH = ROOT + "/data/mytek.json";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0 Safari/537.36";

export const MYTEK_STORE = {
  id: "mytek",
  name: "MyTek",
  url: "https://www.mytek.tn",
  icon: "⌚",
  color: "#2563EB",
  category: "accessories"
};

function text(value) {
  return String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function price(value) {
  const raw = text(value)
    .replace(/\s/g, "")
    .replace(/DT/gi, "")
    .replace(/[^\d.,]/g, "");
  if (!raw) return 0;
  const normal = raw.replace(/,/g, ".");
  const parts = normal.split(".");
  const cleaned =
    parts.length > 2 ? parts.slice(0, -1).join("") + "." + parts.slice(-1) : normal;
  const n = Number(cleaned);
  return isFinite(n) ? Math.round(n * 1000) / 1000 : 0;
}

function slug(url) {
  try {
    return new URL(url).pathname.replace(/^\/+|\/+$/g, "").replace(/\.html$/i, "");
  } catch (e) {
    return "";
  }
}

function build(raw) {
  const byId = new Map();
  for (const cards of Object.values(raw.pages || {})) {
    for (const card of cards || []) {
      if (!card || !card.url || !card.image) continue;
      if (/mytek\.tn/i.test(card.url) === false) continue;
      if (!/^https:\/\/mk-media\.mytek\.tn\//.test(card.image)) continue;
      if (!/en stock/i.test(card.stock || "")) continue;
      const p = price(card.priceText);
      const old = price(card.oldText);
      if (!p || !old || old <= p) continue;
      const id = slug(card.url);
      if (!id) continue;
      const deal = {
        id: "mytek-" + id,
        storeId: MYTEK_STORE.id,
        title: text(card.title) || "Produit MyTek",
        category: MYTEK_STORE.category,
        image: card.image,
        price: p,
        oldPrice: old,
        stock: true,
        url: card.url.split("#")[0]
      };
      const seen = byId.get(deal.id);
      if (!seen || deal.oldPrice - deal.price > seen.oldPrice - seen.price) {
        byId.set(deal.id, deal);
      }
    }
  }
  return [...byId.values()];
}

async function checkImages(deals) {
  let broken = 0;
  for (const deal of deals) {
    let ok = false;
    try {
      const res = await fetch(deal.image, { method: "HEAD", headers: { "User-Agent": UA } });
      ok = res.ok;
    } catch (e) {
      ok = false;
    }
    if (!ok) {
      deal.image = "";
      broken++;
    }
    await new Promise((r) => setTimeout(r, 60));
  }
  return broken;
}

async function main() {
  if (!existsSync(RAW_PATH)) {
    console.log("No scripts/mytek-raw.json. Nothing to do.");
    return;
  }
  const raw = JSON.parse(readFileSync(RAW_PATH, "utf8"));
  const deals = build(raw);
  const broken = await checkImages(deals);
  const good = deals.filter((d) => d.image);
  good.sort((a, b) => (b.oldPrice - b.price) / b.oldPrice - (a.oldPrice - a.price) / a.oldPrice);
  writeFileSync(
    OUT_PATH,
    JSON.stringify({ updated: new Date().toISOString(), store: MYTEK_STORE, deals: good }, null, 2) + "\n",
    "utf8"
  );
  console.log(
    "MyTek: " + good.length + " deals in stock with a real photo" +
      (broken ? " (" + broken + " dropped: photo does not answer)" : "")
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
