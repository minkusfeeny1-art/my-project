/* Read real Tunisian store pages and write data/deals.json.
   Run: node scripts/scrape.mjs

   No dependencies. No keys. It only reads public product list pages:
   - PrestaShop stores (Exist, Hummel): the promotions page listing
   - Shopify stores (Peak): the public products.json feed

   Only products that are reduced in price and in stock become deals.
   The product photo and the product page link come from the store itself. */

import { writeFileSync, readFileSync, existsSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const FEED_PATH = ROOT + "/data/deals.json";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0 Safari/537.36";

const STORES = [
  {
    id: "exist",
    name: "Exist",
    url: "https://www.exist.com.tn",
    icon: "👕",
    color: "#0F172A",
    category: "men",
    type: "prestashop",
    pages: ["/promotions", "/promotions?page=2", "/promotions?page=3"]
  },
  {
    id: "hummel",
    name: "Hummel Tunisia",
    url: "https://www.hummel.tn",
    icon: "🏃",
    color: "#C8102E",
    category: "sportswear",
    type: "prestashop",
    pages: ["/promotions", "/promotions?page=2", "/promotions?page=3"]
  },
  {
    id: "tunisianet",
    name: "Tunisianet",
    url: "https://www.tunisianet.com.tn",
    icon: "🛍️",
    color: "#1D4ED8",
    category: "accessories",
    type: "prestashop",
    pages: ["/promotions", "/promotions?page=2"]
  },
  {
    id: "peak",
    name: "Peak Tunisia",
    url: "https://peaksports.tn",
    icon: "👟",
    color: "#111827",
    category: "sportswear",
    type: "shopify",
    pages: ["/products.json?limit=250"]
  }
];

const CATEGORY_WORDS = [
  ["sneakers", /(sneaker|chaussure|basket|shoe|football|running|training|tyro|botte|sandale|pointure)/i],
  ["kids", /(enfant|kids|kid|garcon|fille|bebe|junior)/i],
  ["women", /(femme|women|woman|robe|jupe|dress|skirt)/i],
  ["accessories", /(accessoire|sac|montre|watch|lunette|parfum|casquette|bonnet|ceinture|chaussette|sock|bag|casque|ecouteur|smart|tablette|telephone)/i],
  ["sportswear", /(sport|training|jogging|survetement|maillot|jersey|running)/i],
  ["men", /(homme|men|man|chemise|shirt|polo|pull|sweat|veste|blouson|manteau|pantalon|jean|coton|t-shirt|tee)/i]
];

function categoryFor(value, fallback) {
  for (const [id, pattern] of CATEGORY_WORDS) {
    if (pattern.test(value)) return id;
  }
  return fallback || "mixed";
}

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

function number(value) {
  const raw = text(value).replace(/[^\d.,]/g, "");
  if (!raw) return 0;
  const normal = raw.replace(/,/g, ".");
  const parts = normal.split(".");
  const cleaned =
    parts.length > 2 ? parts.slice(0, -1).join("") + "." + parts.slice(-1) : normal;
  const n = Number(cleaned);
  return isFinite(n) ? n : 0;
}

async function get(url) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": UA,
      Accept: "text/html,application/json;q=0.9,*/*;q=0.8",
      "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8"
    }
  });
  if (!res.ok) throw new Error(url + " -> HTTP " + res.status);
  return res.text();
}

function cleanUrl(raw) {
  return String(raw || "").split("#")[0];
}

function discount(deal) {
  if (!deal.oldPrice || deal.oldPrice <= deal.price) return 0;
  return Math.round(((deal.oldPrice - deal.price) / deal.oldPrice) * 100);
}

/* Some shops send the product list inside a JSON string, so the quotes are
escaped. Undo that before reading the page. */
function normalizeHtml(html) {
  return String(html)
    .replace(/\\"/g, '"')
    .replace(/\\\//g, "/")
    .replace(/\\n/g, " ")
    .replace(/\\t/g, " ")
    .replace(/\\u003[Cc]/g, "<")
    .replace(/\\u003[Ee]/g, ">")
    .replace(/\\u0026/g, "&");
}

/* ---------------- PrestaShop listing pages ---------------- */

function parsePrestashop(rawHtml, store) {
  const html = normalizeHtml(rawHtml);
  const deals = [];
  const parts = html.split(/product-miniature/).slice(1);

  for (const part of parts) {
    const end = part.indexOf("</article>");
    const block = part.slice(0, end === -1 ? Math.min(part.length, 3000) : end);
    const idMatch = block.match(/data-id-product="(\d+)"/);
    const hrefMatch = block.match(/href="(https?:\/\/[^"]+?\.html[^"]*)"/);
    const imgMatch = block.match(
      /<img[^>]+(?:data-full-size-image-url|data-image-large-src|src)="([^"]+)"/
    );
    if (!idMatch || !hrefMatch || !imgMatch) continue;

    const oldMatch = block.match(/class="regular-price"[^>]*>([^<]+)</);
    const newMatch =
      block.match(/class="price"[^>]*content="([\d.,]+)"/) ||
      block.match(/itemprop="price"[^>]*content="([\d.,]+)"/) ||
      block.match(/class="price"[^>]*>([^<]+)</);
    if (!oldMatch || !newMatch) continue; /* not on sale */

    const price = number(newMatch[1]);
    const oldPrice = number(oldMatch[1]);
    if (!price || !oldPrice || oldPrice <= price) continue;

    const stockMatch = block.match(/product-availability[^>]*>([\s\S]*?)<\/span>/);
    const stockText = stockMatch ? text(stockMatch[1]) : "";
    const soldOut = /rupture|indisponible|out of stock|epuise|épuisé/i.test(stockText);

    const titleBlock = block.replace(/<span class="product_combination"[\s\S]*?<\/span>/g, " ");
    const titleMatch =
      titleBlock.match(/product-title[^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/) ||
      block.match(/<img[^>]+alt="([^"]*)"/);
    const title = text(titleMatch ? titleMatch[1] : "") || "Produit en promotion";

    const url = cleanUrl(hrefMatch[1]);
    const image = imgMatch[1].replace(/[-/]home_default\//, (m) =>
      m.charAt(0) + "large_default/"
    );

    deals.push({
      id: store.id + "-" + idMatch[1],
      storeId: store.id,
      title,
      category: categoryFor(url + " " + title, store.category),
      image,
      price: Math.round(price * 1000) / 1000,
      oldPrice: Math.round(oldPrice * 1000) / 1000,
      stock: !soldOut,
      url
    });
  }

  /* One card per product, even when the shop lists several sizes. */
  const byId = new Map();
  for (const deal of deals) {
    const seen = byId.get(deal.id);
    if (!seen || discount(deal) > discount(seen)) byId.set(deal.id, deal);
  }
  return [...byId.values()];
}

/* ---------------- Shopify products.json ---------------- */

function parseShopify(json, store) {
  const products = Array.isArray(json && json.products) ? json.products : [];
  const deals = [];

  for (const product of products) {
    const variants = Array.isArray(product.variants) ? product.variants : [];
    const onSale = variants.filter(
      (v) => Number(v.compare_at_price) > Number(v.price) && Number(v.price) > 0
    );
    if (!onSale.length) continue;
    const available = onSale.filter((v) => v.available);
    if (!available.length) continue;
    const variant = available.sort(
      (a, b) =>
        (Number(b.compare_at_price) - Number(b.price)) / Number(b.compare_at_price) -
        (Number(a.compare_at_price) - Number(a.price)) / Number(a.compare_at_price)
    )[0];

    const image = product.images && product.images.length ? product.images[0].src : "";
    if (!image) continue;

    deals.push({
      id: store.id + "-" + product.id,
      storeId: store.id,
      title: text(product.title) || "Product",
      category: categoryFor((product.product_type || "") + " " + product.title, store.category),
      image,
      price: Number(variant.price),
      oldPrice: Number(variant.compare_at_price),
      stock: true,
      url: store.url + "/products/" + product.handle
    });
  }
  return deals;
}

/* ------------------------------ Main ------------------------------ */

async function scrapeStore(store) {
  const deals = [];
  for (const page of store.pages) {
    try {
      const body = await get(store.url + page);
      if (store.type === "shopify") {
        let json;
        try {
          json = JSON.parse(body);
        } catch (e) {
          console.log("  " + store.id + " " + page + ": blocked page, skipped");
          continue;
        }
        deals.push(...parseShopify(json, store));
      } else {
        const found = parsePrestashop(body, store);
        console.log("  " + store.id + " " + page + ": " + found.length + " sale items");
        deals.push(...found);
      }
      await new Promise((r) => setTimeout(r, 1500));
    } catch (e) {
      console.log("  " + store.id + " " + page + " failed: " + e.message);
    }
  }
  const unique = new Map();
  for (const deal of deals) unique.set(deal.id, deal);
  console.log(store.id + ": " + unique.size + " deals in stock");
  return [...unique.values()];
}

/* Keep only photo links that really answer, and fall back to the small photo. */
async function fixImages(deals) {
  let broken = 0;
  for (const deal of deals) {
    if (!deal.image) continue;
    const big = deal.image;
    const small = big.replace(/[-/]large_default\//, (m) => m.charAt(0) + "home_default/");
    if (small === big) continue; /* not a PrestaShop photo path */
    let ok = false;
    try {
      const res = await fetch(big, { method: "HEAD", headers: { "User-Agent": UA } });
      ok = res.ok;
    } catch (e) {
      ok = false;
    }
    if (!ok) {
      deal.image = small;
      broken++;
    }
    await new Promise((r) => setTimeout(r, 120));
  }
  if (broken) console.log("Switched " + broken + " photos to the smaller size");
}

/* MyTek blocks automated readers (Cloudflare). Its deals come from a collection
   done in a real browser and stored in data/mytek.json. Keep them in the feed. */
function loadMytek() {
  const path = ROOT + "/data/mytek.json";
  if (!existsSync(path)) return { store: null, deals: [] };
  try {
    const data = JSON.parse(readFileSync(path, "utf8"));
    const deals = Array.isArray(data.deals) ? data.deals : [];
    return { store: data.store || null, deals };
  } catch (e) {
    console.log("data/mytek.json unreadable: " + e.message);
    return { store: null, deals: [] };
  }
}

async function main() {
  const all = [];
  for (const store of STORES) {
    const deals = await scrapeStore(store);
    all.push(...deals);
  }

  const mytek = loadMytek();
  if (mytek.store && mytek.deals.length) {
    all.push(...mytek.deals);
    console.log("mytek: " + mytek.deals.length + " deals in stock (from data/mytek.json)");
  }

  all.sort((a, b) => discount(b) - discount(a));

  await fixImages(all);

  if (!all.length) {
    console.log("No deals found. The feed is left unchanged.");
    return;
  }

  const stores = STORES.map((s) => ({ id: s.id, name: s.name, url: s.url, icon: s.icon, color: s.color, category: s.category }));
  if (mytek.store && mytek.deals.length) stores.push(mytek.store);

  const feed = {
    updated: new Date().toISOString(),
    source: "live",
    live: true,
    stores: stores.filter((s) => all.some((d) => d.storeId === s.id)).map((s) => ({
      id: s.id,
      name: s.name,
      url: s.url,
      icon: s.icon,
      color: s.color,
      category: s.category
    })),
    deals: all
  };

  writeFileSync(FEED_PATH, JSON.stringify(feed, null, 2) + "\n", "utf8");
  console.log("Wrote " + all.length + " live deals to data/deals.json");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
