// Build the feed file from the bundled seed data.
// Run: node scripts/build-feed.mjs
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const seedPath = root + "/data/seed.js";

const sandbox = { window: {} };
new Function("window", readFileSync(seedPath, "utf8"))(sandbox.window);

const feed = {
  updated: new Date().toISOString(),
  source: "App Name TBD",
  stores: sandbox.window.SEED_STORES,
  deals: sandbox.window.SEED_DEALS
};

writeFileSync(root + "/data/deals.json", JSON.stringify(feed, null, 2) + "\n", "utf8");
console.log("Wrote data/deals.json with " + feed.deals.length + " deals.");
