/* Sample data for App Name TBD.
   Gives the app realistic Tunisian store and deal data on first run.
   The same deals also live in data/deals.json, the file the app downloads
   as its live feed from GitHub. */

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
  { id: "barsha", name: "Barsha", url: "https://barsha.com.tn", icon: "🧥", color: "#DB2777", category: "mixed" }
];

window.SEED_DEALS = [
  { id: "zen-001", storeId: "zen", title: "Manteau long en laine mélangée", category: "women", emoji: "🧥", price: 149.9, oldPrice: 249.9, start: "2026-12-20", end: "2027-01-10", url: "https://zen.com.tn/fr/tn/1441-promotion-femme" },
  { id: "zen-002", storeId: "zen", title: "Mini style days — kids outfit set", category: "kids", emoji: "🧒", price: 44.9, oldPrice: 64.9, start: "2026-12-11", end: "2026-12-31", url: "https://zen.com.tn/fr/tn/175-nouveautes-enfant" },
  { id: "zen-003", storeId: "zen", title: "Sweat-shirt col rond homme", category: "men", emoji: "👕", price: 62.9, oldPrice: 89.9, start: "2026-12-24", end: "2027-01-15", url: "https://zen.com.tn" },
  { id: "peak-001", storeId: "peak", title: "Running shoes Taichi 3.0", category: "sneakers", emoji: "👟", price: 129.0, oldPrice: 189.0, start: "2026-12-26", end: "2027-01-08", url: "https://peaksports.tn" },
  { id: "peak-002", storeId: "peak", title: "Training hoodie winter edition", category: "sportswear", emoji: "🧥", price: 79.0, oldPrice: 119.0, start: "2026-12-26", end: "2027-01-12", url: "https://peaksports.tn" },
  { id: "hummel-001", storeId: "hummel", title: "Handball jersey chevron pack", category: "sportswear", emoji: "🏃", price: 89.0, oldPrice: 130.0, start: "2026-12-22", end: "2027-01-05", url: "https://hummel.tn" },
  { id: "hummel-002", storeId: "hummel", title: "Indoor court sneakers", category: "sneakers", emoji: "👟", price: 145.0, oldPrice: 210.0, start: "2026-12-22", end: "2027-01-20", url: "https://hummel.tn" },
  { id: "exist-001", storeId: "exist", title: "Chemise slim fit coton stretch", category: "men", emoji: "👔", price: 54.9, oldPrice: 79.9, start: "2026-12-18", end: "2027-01-06", url: "https://exist.com.tn" },
  { id: "exist-002", storeId: "exist", title: "Blouson matelassé hiver", category: "men", emoji: "🧥", price: 119.0, oldPrice: 169.0, start: "2026-12-18", end: "2027-01-25", url: "https://exist.com.tn" },
  { id: "exist-003", storeId: "exist", title: "Sneakers casual canvas", category: "sneakers", emoji: "👟", price: 69.9, oldPrice: 99.9, start: "2026-12-27", end: "2027-01-09", url: "https://exist.com.tn" },
  { id: "exist-004", storeId: "exist", title: "Montre acier cadran noir", category: "accessories", emoji: "⌚", price: 89.9, oldPrice: 119.9, start: "2026-12-27", end: "2027-01-31", url: "https://exist.com.tn" },
  { id: "ha-001", storeId: "ha", title: "Tenue de fête femme — robe satin", category: "women", emoji: "👗", price: 139.0, oldPrice: 199.0, start: "2026-12-26", end: "2027-01-06", url: "https://ha.com.tn" },
  { id: "ha-002", storeId: "ha", title: "Sac à main cuir grainé", category: "accessories", emoji: "👜", price: 79.0, oldPrice: 119.0, start: "2026-12-26", end: "2027-01-18", url: "https://ha.com.tn" },
  { id: "ha-003", storeId: "ha", title: "Chemise homme réveillon 2027", category: "men", emoji: "👔", price: 69.0, oldPrice: 99.0, start: "2026-12-26", end: "2027-01-06", url: "https://ha.com.tn" },
  { id: "lcw-001", storeId: "lcw", title: "Winter coat girl 4–14 years", category: "kids", emoji: "🧒", price: 59.99, oldPrice: 89.99, start: "2026-12-19", end: "2027-01-14", url: "https://lcwaikiki.tn" },
  { id: "lcw-002", storeId: "lcw", title: "Basic t-shirt 3 pack men", category: "men", emoji: "👕", price: 29.99, oldPrice: 49.99, start: "2026-12-19", end: "2027-01-30", url: "https://lcwaikiki.tn" },
  { id: "lcw-003", storeId: "lcw", title: "Puffer jacket women beige", category: "women", emoji: "🧥", price: 84.99, oldPrice: 129.99, start: "2026-12-23", end: "2027-01-11", url: "https://lcwaikiki.tn" },
  { id: "defacto-001", storeId: "defacto", title: "Straight jeans high waist", category: "women", emoji: "👖", price: 45.99, oldPrice: 69.99, start: "2026-12-21", end: "2027-01-15", url: "https://defacto.com.tn" },
  { id: "defacto-002", storeId: "defacto", title: "Kids tracksuit set", category: "kids", emoji: "🧒", price: 39.99, oldPrice: 64.99, start: "2026-12-21", end: "2027-01-08", url: "https://defacto.com.tn" },
  { id: "defacto-003", storeId: "defacto", title: "Sneakers chunky sole", category: "sneakers", emoji: "👟", price: 49.99, oldPrice: 79.99, start: "2026-12-27", end: "2027-01-22", url: "https://defacto.com.tn" },
  { id: "jumia-001", storeId: "jumia", title: "Sports socks 5 pair bundle", category: "accessories", emoji: "🧦", price: 18.9, oldPrice: 29.9, start: "2026-12-25", end: "2027-01-07", url: "https://www.jumia.com.tn" },
  { id: "jumia-002", storeId: "jumia", title: "Football boots firm ground", category: "sneakers", emoji: "👟", price: 79.0, oldPrice: 139.0, start: "2026-12-25", end: "2027-01-17", url: "https://www.jumia.com.tn" },
  { id: "mytek-001", storeId: "mytek", title: "Smart watch fitness tracker", category: "accessories", emoji: "⌚", price: 159.0, oldPrice: 249.0, start: "2026-12-26", end: "2027-01-05", url: "https://www.mytek.tn" },
  { id: "mytek-002", storeId: "mytek", title: "Wireless earbuds sport", category: "accessories", emoji: "🎧", price: 89.0, oldPrice: 129.0, start: "2026-12-26", end: "2027-01-12", url: "https://www.mytek.tn" },
  { id: "dstock-001", storeId: "dstock", title: "Flash sale — men's shirts stack", category: "men", emoji: "👔", price: 25.0, oldPrice: 69.0, start: "2026-12-27", end: "2027-01-03", url: "https://dstock.com.tn" },
  { id: "dstock-002", storeId: "dstock", title: "Flash sale — women's knitwear", category: "women", emoji: "🧶", price: 35.0, oldPrice: 89.0, start: "2026-12-27", end: "2027-01-03", url: "https://dstock.com.tn" },
  { id: "barsha-001", storeId: "barsha", title: "Oversized puffer jacket unisex", category: "women", emoji: "🧥", price: 99.0, oldPrice: 159.0, start: "2026-12-23", end: "2027-01-20", url: "https://barsha.com.tn" },
  { id: "barsha-002", storeId: "barsha", title: "Cargo pants wide leg", category: "men", emoji: "👖", price: 59.0, oldPrice: 89.0, start: "2026-12-23", end: "2027-01-28", url: "https://barsha.com.tn" }
];
