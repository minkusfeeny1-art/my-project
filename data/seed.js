/* Sample data for App Name TBD.
   Gives the app realistic Tunisian store and deal data on first run.
   The same deals also live in data/deals.json, the file the app downloads
   as its live feed from GitHub.

   Each deal has:
   - image: product picture inside the app (local file here, photo URL when
     the feed comes from a real store)
   - stock: false means "sold out" and the app hides the deal
   - url: the product page. "View deal" opens this page. */

window.SEED_STORES = [
  { id: "zen", name: "Zen", url: "https://zen.com.tn", icon: "👗", color: "#E4002B", category: "mixed" },
  { id: "peak", name: "Peak Tunisia", url: "https://peaksports.tn", icon: "👟", color: "#111827", category: "sportswear" },
  { id: "hummel", name: "Hummel Tunisia", url: "https://hummel.tn", icon: "🏃", color: "#C8102E", category: "sportswear" },
  { id: "exist", name: "Exist", url: "https://exist.com.tn", icon: "👕", color: "#0F172A", category: "men" },
  { id: "ha", name: "HA", url: "https://ha.com.tn", icon: "👜", color: "#7C3AED", category: "mixed" },
  { id: "lcw", name: "LC Waikiki Tunisia", url: "https://lcwaikiki.tn", icon: "🧒", color: "#0EA5E9", category: "mixed" },
  { id: "defacto", name: "DeFacto Tunisia", url: "https://defacto.com.tn", icon: "👖", color: "#F59E0B", category: "mixed" },
  { id: "jumia", name: "Jumia Fashion", url: "https://www.jumia.com.tn", icon: "🛍️", color: "#F68B1E", category: "mixed" },
  { id: "mytek", name: "MyTek", url: "https://www.mytek.tn", icon: "⌚", color: "#2563EB", category: "accessories" },
  { id: "dstock", name: "D'stock", url: "https://dstock.com.tn", icon: "🏷️", color: "#10B981", category: "mixed" },
  { id: "barsha", name: "Barsha", url: "https://barsha.com.tn", icon: "🧥", color: "#DB2777", category: "mixed" },
  { id: "tunisianet", name: "Tunisianet", url: "https://www.tunisianet.com.tn", icon: "🛍️", color: "#1D4ED8", category: "accessories" }
];

window.SEED_DEALS = [
  { id: "zen-001", storeId: "zen", title: "Manteau long en laine mélangée", category: "women", emoji: "🧥", image: "assets/products/coat.jpg", price: 149.9, oldPrice: 249.9, start: "2026-12-20", end: "2027-01-10", stock: true, url: "https://zen.com.tn/fr/tn/1441-promotion-femme" },
  { id: "zen-002", storeId: "zen", title: "Mini style days — kids outfit set", category: "kids", emoji: "🧒", image: "assets/products/kids.jpg", price: 44.9, oldPrice: 64.9, start: "2026-12-11", end: "2026-12-31", stock: true, url: "https://zen.com.tn/fr/tn/175-nouveautes-enfant" },
  { id: "zen-003", storeId: "zen", title: "Sweat-shirt col rond homme", category: "men", emoji: "👕", image: "assets/products/shirts.jpg", price: 62.9, oldPrice: 89.9, start: "2026-12-24", end: "2027-01-15", stock: true, url: "https://zen.com.tn/fr/tn/1441-promotion-homme" },
  { id: "peak-001", storeId: "peak", title: "Running shoes Taichi 3.0", category: "sneakers", emoji: "👟", image: "assets/products/sneakers.jpg", price: 129.0, oldPrice: 189.0, start: "2026-12-26", end: "2027-01-08", stock: true, url: "https://peaksports.tn/collections/shoes" },
  { id: "peak-002", storeId: "peak", title: "Training hoodie winter edition", category: "sportswear", emoji: "🧥", image: "assets/products/sportswear.jpg", price: 79.0, oldPrice: 119.0, start: "2026-12-26", end: "2027-01-12", stock: true, url: "https://peaksports.tn/collections/hoodies" },
  { id: "hummel-001", storeId: "hummel", title: "Handball jersey chevron pack", category: "sportswear", emoji: "🏃", image: "assets/products/sportswear.jpg", price: 89.0, oldPrice: 130.0, start: "2026-12-22", end: "2027-01-05", stock: true, url: "https://hummel.tn" },
  { id: "hummel-002", storeId: "hummel", title: "Indoor court sneakers", category: "sneakers", emoji: "👟", image: "assets/products/sneakers.jpg", price: 145.0, oldPrice: 210.0, start: "2026-12-22", end: "2027-01-20", stock: true, url: "https://hummel.tn" },
  { id: "exist-001", storeId: "exist", title: "Chemise slim fit coton stretch", category: "men", emoji: "👔", image: "assets/products/shirts.jpg", price: 54.9, oldPrice: 79.9, start: "2026-12-18", end: "2027-01-06", stock: true, url: "https://exist.com.tn" },
  { id: "exist-002", storeId: "exist", title: "Blouson matelassé hiver", category: "men", emoji: "🧥", image: "assets/products/coat.jpg", price: 119.0, oldPrice: 169.0, start: "2026-12-18", end: "2027-01-25", stock: true, url: "https://exist.com.tn" },
  { id: "exist-003", storeId: "exist", title: "Sneakers casual canvas", category: "sneakers", emoji: "👟", image: "assets/products/sneakers.jpg", price: 69.9, oldPrice: 99.9, start: "2026-12-27", end: "2027-01-09", stock: true, url: "https://exist.com.tn" },
  { id: "exist-004", storeId: "exist", title: "Montre acier cadran noir", category: "accessories", emoji: "⌚", image: "assets/products/accessories.jpg", price: 89.9, oldPrice: 119.9, start: "2026-12-27", end: "2027-01-31", stock: true, url: "https://exist.com.tn" },
  { id: "ha-001", storeId: "ha", title: "Tenue de fête femme — robe satin", category: "women", emoji: "👗", image: "assets/products/coat.jpg", price: 139.0, oldPrice: 199.0, start: "2026-12-26", end: "2027-01-06", stock: true, url: "https://ha.com.tn" },
  { id: "ha-002", storeId: "ha", title: "Sac à main cuir grainé", category: "accessories", emoji: "👜", image: "assets/products/accessories.jpg", price: 79.0, oldPrice: 119.0, start: "2026-12-26", end: "2027-01-18", stock: true, url: "https://ha.com.tn" },
  { id: "ha-003", storeId: "ha", title: "Chemise homme réveillon 2027", category: "men", emoji: "👔", image: "assets/products/shirts.jpg", price: 69.0, oldPrice: 99.0, start: "2026-12-26", end: "2027-01-06", stock: true, url: "https://ha.com.tn" },
  { id: "lcw-001", storeId: "lcw", title: "Winter coat girl 4–14 years", category: "kids", emoji: "🧒", image: "assets/products/kids.jpg", price: 59.99, oldPrice: 89.99, start: "2026-12-19", end: "2027-01-14", stock: true, url: "https://lcwaikiki.tn" },
  { id: "lcw-002", storeId: "lcw", title: "Basic t-shirt 3 pack men", category: "men", emoji: "👕", image: "assets/products/shirts.jpg", price: 29.99, oldPrice: 49.99, start: "2026-12-19", end: "2027-01-30", stock: true, url: "https://lcwaikiki.tn" },
  { id: "lcw-003", storeId: "lcw", title: "Puffer jacket women beige", category: "women", emoji: "🧥", image: "assets/products/coat.jpg", price: 84.99, oldPrice: 129.99, start: "2026-12-23", end: "2027-01-11", stock: true, url: "https://lcwaikiki.tn" },
  { id: "defacto-001", storeId: "defacto", title: "Straight jeans high waist", category: "women", emoji: "👖", image: "assets/products/jeans.jpg", price: 45.99, oldPrice: 69.99, start: "2026-12-21", end: "2027-01-15", stock: true, url: "https://defacto.com.tn" },
  { id: "defacto-002", storeId: "defacto", title: "Kids tracksuit set", category: "kids", emoji: "🧒", image: "assets/products/kids.jpg", price: 39.99, oldPrice: 64.99, start: "2026-12-21", end: "2027-01-08", stock: true, url: "https://defacto.com.tn" },
  { id: "defacto-003", storeId: "defacto", title: "Sneakers chunky sole", category: "sneakers", emoji: "👟", image: "assets/products/sneakers.jpg", price: 49.99, oldPrice: 79.99, start: "2026-12-27", end: "2027-01-22", stock: true, url: "https://defacto.com.tn" },
  { id: "jumia-001", storeId: "jumia", title: "Sports socks 5 pair bundle", category: "accessories", emoji: "🧦", image: "assets/products/accessories.jpg", price: 18.9, oldPrice: 29.9, start: "2026-12-25", end: "2027-01-07", stock: true, url: "https://www.jumia.com.tn" },
  { id: "jumia-002", storeId: "jumia", title: "Football boots firm ground", category: "sneakers", emoji: "👟", image: "assets/products/sneakers.jpg", price: 79.0, oldPrice: 139.0, start: "2026-12-25", end: "2027-01-17", stock: true, url: "https://www.jumia.com.tn" },
  { id: "mytek-001", storeId: "mytek", title: "Smart watch fitness tracker", category: "accessories", emoji: "⌚", image: "assets/products/accessories.jpg", price: 159.0, oldPrice: 249.0, start: "2026-12-26", end: "2027-01-05", stock: true, url: "https://www.mytek.tn" },
  { id: "mytek-002", storeId: "mytek", title: "Wireless earbuds sport", category: "accessories", emoji: "🎧", image: "assets/products/accessories.jpg", price: 89.0, oldPrice: 129.0, start: "2026-12-26", end: "2027-01-12", stock: true, url: "https://www.mytek.tn" },
  { id: "dstock-001", storeId: "dstock", title: "Flash sale — men's shirts stack", category: "men", emoji: "👔", image: "assets/products/shirts.jpg", price: 25.0, oldPrice: 69.0, start: "2026-12-27", end: "2027-01-03", stock: true, url: "https://dstock.com.tn" },
  { id: "dstock-002", storeId: "dstock", title: "Flash sale — women's knitwear", category: "women", emoji: "🧶", image: "assets/products/coat.jpg", price: 35.0, oldPrice: 89.0, start: "2026-12-27", end: "2027-01-03", stock: true, url: "https://dstock.com.tn" },
  { id: "barsha-001", storeId: "barsha", title: "Oversized puffer jacket unisex", category: "women", emoji: "🧥", image: "assets/products/coat.jpg", price: 99.0, oldPrice: 159.0, start: "2026-12-23", end: "2027-01-20", stock: true, url: "https://barsha.com.tn" },
  { id: "barsha-002", storeId: "barsha", title: "Cargo pants wide leg", category: "men", emoji: "👖", image: "assets/products/jeans.jpg", price: 59.0, oldPrice: 89.0, start: "2026-12-23", end: "2027-01-28", stock: true, url: "https://barsha.com.tn" }
];
