/* App Name TBD — deal tracker logic.
   Plain JavaScript, no framework, no build step.
   Runs in a normal browser and inside the Android WebView shell. */

(function () {
  "use strict";

  var FEED_URL =
    "https://raw.githubusercontent.com/minkusfeeny1-art/my-project/main/data/deals.json";
  var STORAGE_KEY = "appname.tbd.v2";
  var ACCOUNTS_KEY = "appname.tbd.accounts.v1";

  var CATEGORIES = [
    { id: "all", label: "All deals" },
    { id: "men", label: "Men" },
    { id: "women", label: "Women" },
    { id: "kids", label: "Kids" },
    { id: "sneakers", label: "Sneakers" },
    { id: "sportswear", label: "Sportswear" },
    { id: "accessories", label: "Accessories" },
    { id: "flash", label: "Under 50 TND" }
  ];

  var CATEGORY_LABELS = {
    mixed: "Mixed",
    men: "Men",
    women: "Women",
    kids: "Kids",
    sneakers: "Sneakers",
    sportswear: "Sportswear",
    accessories: "Accessories"
  };

  var EMOJI_CHOICES = ["👗", "👕", "👟", "🧥", "🧒", "🏃", "👜", "⌚", "🧢", "👖", "🏷️", "🛍️", "🧦", "🎧"];
  var COLOR_CHOICES = ["#E4002B", "#C8102E", "#DB2777", "#7C3AED", "#4F46E5", "#2563EB", "#0EA5E9", "#10B981", "#F59E0B", "#F68B1E", "#111827", "#0F172A"];

  var state = null;
  var authMode = "signup";
  var editingStoreId = null;
  var draftEmoji = "🏷️";
  var draftColor = "#4F46E5";

  var el = {};
  var native =
    window.AndroidApp && typeof window.AndroidApp.openUrl === "function"
      ? window.AndroidApp
      : null;

  /* ------------------------------ State ----------------------------- */

  function defaultState() {
    return {
      version: 2,
      onboarded: false,
      guest: false,
      account: null,
      theme: "auto",
      stores: [],
      favorites: [],
      seen: [],
      feed: [],
      feedLive: false,
      lastCheck: null,
      category: "all",
      storeFilter: "all",
      search: "",
      filters: { notify: true, maxPrice: null, minDiscount: 0 }
    };
  }

  function loadState() {
    var base = defaultState();
    var raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      raw = null;
    }
    if (!raw) return base;

    var saved;
    try {
      saved = JSON.parse(raw);
    } catch (e) {
      return base;
    }
    if (!saved || typeof saved !== "object") return base;

    var merged = Object.assign(base, saved);
    merged.filters = Object.assign(defaultState().filters, saved.filters || {});
    if (!Array.isArray(merged.stores)) merged.stores = [];
    if (!Array.isArray(merged.favorites)) merged.favorites = [];
    if (!Array.isArray(merged.seen)) merged.seen = [];
    if (!Array.isArray(merged.feed)) merged.feed = [];
    merged.feedLive = merged.feedLive === true;
    if (!merged.account || typeof merged.account !== "object") merged.account = null;
    return merged;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ----------------------------- Helpers ---------------------------- */

  function $(id) {
    return document.getElementById(id);
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function priceText(value) {
    var n = Number(value);
    if (!isFinite(n)) return "—";
    var text = n.toFixed(3);
    if (text.slice(-1) === "0") text = text.slice(0, -1);
    if (text.slice(-1) === "0") text = text.slice(0, -1);
    if (text.slice(-1) === ".") text = text.slice(0, -1);
    return text + " TND";
  }

  function discountPct(deal) {
    if (!deal.oldPrice || deal.oldPrice <= deal.price) return 0;
    return Math.round(((deal.oldPrice - deal.price) / deal.oldPrice) * 100);
  }

  function parseDate(value) {
    if (!value) return null;
    var d = new Date(value + "T00:00:00");
    return isNaN(d.getTime()) ? null : d;
  }

  function shortDate(d) {
    if (!d) return "";
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  }

  function validityText(deal) {
    var start = parseDate(deal.start);
    var end = parseDate(deal.end);
    if (start && end) return "Valid " + shortDate(start) + " – " + shortDate(end);
    if (end) return "Ends " + shortDate(end);
    if (start) return "From " + shortDate(start);
    return "Limited time";
  }

  function endsSoon(deal) {
    var end = parseDate(deal.end);
    if (!end) return false;
    var days = (end.getTime() - Date.now()) / 86400000;
    return days >= 0 && days <= 3;
  }

  function storesById() {
    var map = {};
    state.stores.forEach(function (store) {
      map[store.id] = store;
    });
    return map;
  }

  function followedStores() {
    return state.stores.filter(function (s) {
      return s.enabled;
    });
  }

  /* A deal is shown only when it is in stock and inside its validity dates. */
  function isAvailable(deal) {
    if (!deal || !deal.id) return false;
    if (deal.stock === false || deal.available === false || deal.soldOut === true) return false;
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var end = parseDate(deal.end);
    if (end && end.getTime() < today.getTime()) return false;
    var start = parseDate(deal.start);
    if (start && start.getTime() > today.getTime()) return false;
    return true;
  }

  function productUrl(deal, store) {
    if (deal && deal.url) return deal.url;
    return store && store.url ? store.url : "";
  }

  function allDeals() {
    /* A live feed holds real products only, so the sample deals step aside. */
    if (state.feedLive && state.feed.length) {
      return state.feed.filter(isAvailable);
    }

    var byId = {};
    (window.SEED_DEALS || []).forEach(function (d) {
      byId[d.id] = d;
    });
    (state.feed || []).forEach(function (d) {
      if (!d || !d.id) return;
      /* Feed values win, but a missing photo or link keeps the bundled one. */
      byId[d.id] = Object.assign({}, byId[d.id] || {}, d);
    });
    return Object.keys(byId)
      .map(function (id) {
        return byId[id];
      })
      .filter(isAvailable);
  }

  function toast(message) {
    el.toast.textContent = message;
    el.toast.hidden = false;
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () {
      el.toast.hidden = true;
    }, 2600);
  }

  function openExternal(url) {
    if (!url) return;
    if (native) {
      native.openUrl(url);
      return;
    }
    window.open(url, "_blank", "noopener");
  }

  /* ----------------------------- Theme ------------------------------ */

  function applyTheme() {
    var mode = state.theme || "auto";
    var dark =
      mode === "dark" ||
      (mode === "auto" &&
        window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#0f1015" : "#4F46E5");
  }

  function cycleTheme() {
    state.theme = state.theme === "auto" ? "dark" : state.theme === "dark" ? "light" : "auto";
    saveState();
    applyTheme();
    toast(
      state.theme === "auto"
        ? "Theme follows your phone"
        : state.theme === "dark"
        ? "Dark theme on"
        : "Light theme on"
    );
  }

  /* --------------------------- Onboarding --------------------------- */

  function renderOnboarding() {
    el.onboardingStores.innerHTML = (window.SEED_STORES || [])
      .map(function (store) {
        return (
          '<button type="button" class="store-tile" data-store="' +
          esc(store.id) +
          '" aria-pressed="false">' +
          '<span class="dot" style="background:' +
          esc(store.color) +
          '">' +
          esc(store.icon) +
          "</span>" +
          '<span class="tile-name">' +
          esc(store.name) +
          "</span>" +
          '<span class="tile-check">✓</span>' +
          "</button>"
        );
      })
      .join("");

    $("onboarding-all").onclick = function () {
      el.onboardingStores.querySelectorAll(".store-tile").forEach(function (tile) {
        tile.setAttribute("aria-pressed", "true");
      });
    };

    $("onboarding-none").onclick = function () {
      el.onboardingStores.querySelectorAll(".store-tile").forEach(function (tile) {
        tile.setAttribute("aria-pressed", "false");
      });
    };

    el.onboardingStores.addEventListener("click", function (event) {
      var tile = event.target.closest(".store-tile");
      if (!tile) return;
      tile.setAttribute(
        "aria-pressed",
        tile.getAttribute("aria-pressed") === "true" ? "false" : "true"
      );
    });

    $("onboarding-start").onclick = function () {
      var selected = [];
      el.onboardingStores.querySelectorAll('.store-tile[aria-pressed="true"]').forEach(function (tile) {
        selected.push(tile.getAttribute("data-store"));
      });
      if (!selected.length) {
        toast("Pick at least one store to start");
        return;
      }
      state.stores = (window.SEED_STORES || []).map(function (store) {
        return {
          id: store.id,
          name: store.name,
          url: store.url,
          icon: store.icon,
          color: store.color,
          category: store.category || "mixed",
          custom: false,
          enabled: selected.indexOf(store.id) !== -1
        };
      });
      state.onboarded = true;
      saveState();
      el.onboarding.hidden = true;
      startApp();
    };
  }

  /* ---------------------------- Accounts ---------------------------- */

  function loadAccounts() {
    try {
      var list = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "[]");
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function saveAccounts(list) {
    try {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      return false;
    }
  }

  /* Keep the password out of plain text. The hash never leaves the device. */
  function hashPassword(email, password) {
    var text = String(email).toLowerCase() + "::" + String(password);
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      var bytes = new TextEncoder().encode(text);
      return window.crypto.subtle.digest("SHA-256", bytes).then(function (buffer) {
        return Array.prototype.map
          .call(new Uint8Array(buffer), function (b) {
            return ("0" + b.toString(16)).slice(-2);
          })
          .join("");
      });
    }
    /* file:// has no crypto.subtle; this keeps the value unreadable anyway. */
    var h = 5381;
    for (var i = 0; i < text.length; i++) {
      h = (h * 33 + text.charCodeAt(i)) | 0;
    }
    return Promise.resolve("djb2" + (h >>> 0).toString(16));
  }

  function showAuth() {
    el.main.hidden = true;
    el.onboarding.hidden = true;
    el.auth.hidden = false;
    setAuthMode("signup");
    el.authPassword.value = "";
    el.authError.hidden = true;
  }

  function setAuthMode(mode) {
    authMode = mode;
    var signup = mode === "signup";
    el.tabSignup.classList.toggle("is-active", signup);
    el.tabLogin.classList.toggle("is-active", !signup);
    el.tabSignup.setAttribute("aria-selected", signup ? "true" : "false");
    el.tabLogin.setAttribute("aria-selected", signup ? "false" : "true");
    $("auth-name-field").hidden = !signup;
    el.authSubmit.textContent = signup ? "Create my account" : "Log in";
    el.authPassword.setAttribute("autocomplete", signup ? "new-password" : "current-password");
    el.authError.hidden = true;
  }

  function authError(message) {
    el.authError.textContent = message;
    el.authError.hidden = false;
  }

  function finishAuth(account) {
    var known = loadState();
    var sameUser = known.account && known.account.id === account.id;
    state.account = { id: account.id, name: account.name, email: account.email };
    state.guest = false;
    if (!sameUser) {
      state.onboarded = false;
      state.stores = [];
      state.favorites = [];
    }
    saveState();
    el.auth.hidden = true;
    el.authPassword.value = "";
    if (state.onboarded && state.stores.length) {
      startApp();
      renderAll();
    } else {
      el.onboarding.hidden = false;
      renderOnboarding();
    }
  }

  function submitAuth(event) {
    event.preventDefault();
    var signup = authMode === "signup";
    var name = el.authName.value.trim();
    var email = el.authEmail.value.trim().toLowerCase();
    var password = el.authPassword.value;

    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      authError("Write a valid email address.");
      return;
    }
    if (password.length < 6) {
      authError("The password needs 6 letters or more.");
      return;
    }
    if (signup && name.length < 2) {
      authError("Write your name (2 letters or more).");
      return;
    }

    var accounts = loadAccounts();
    var existing = accounts.filter(function (a) {
      return a.email === email;
    })[0];

    el.authSubmit.disabled = true;
    hashPassword(email, password)
      .then(function (hash) {
        el.authSubmit.disabled = false;
        if (signup) {
          if (existing) {
            authError("This email already has an account. Use Log in.");
            return;
          }
          var account = {
            id: "u-" + Date.now().toString(36),
            name: name,
            email: email,
            hash: hash,
            createdAt: new Date().toISOString()
          };
          accounts.push(account);
          saveAccounts(accounts);
          finishAuth(account);
          toast("Welcome, " + (account.name || account.email) + "!");
          return;
        }
        if (!existing || existing.hash !== hash) {
          authError("Email or password is not correct.");
          return;
        }
        finishAuth(existing);
        toast("Welcome back, " + (existing.name || existing.email) + "!");
      })
      .catch(function () {
        el.authSubmit.disabled = false;
        authError("Something went wrong. Try again.");
      });
  }

  function logOut() {
    if (!window.confirm("Log out of this account? Your saved deals stay on this device.")) return;
    state.account = null;
    state.guest = false;
    state.onboarded = false;
    saveState();
    renderAll();
    showAuth();
  }

  /* ------------------------------ Feed ------------------------------ */

  function notify(title, body) {
    if (native && typeof native.postNotification === "function") {
      native.postNotification(title, body);
      return Promise.resolve();
    }
    if (!("Notification" in window)) return Promise.resolve();
    var ask =
      Notification.permission === "default"
        ? Notification.requestPermission()
        : Promise.resolve(Notification.permission);
    return ask.then(function (permission) {
      if (permission === "granted") {
        try {
          new Notification(title, { body: body, icon: "assets/icons/icon-192.png" });
        } catch (e) {
          /* some browsers need a service worker; ignore */
        }
      }
    });
  }

  function matchesFilters(deal) {
    var f = state.filters || {};
    if (f.maxPrice != null && f.maxPrice !== "" && Number(deal.price) > Number(f.maxPrice)) {
      return false;
    }
    if (Number(f.minDiscount) > 0 && discountPct(deal) < Number(f.minDiscount)) {
      return false;
    }
    return true;
  }

  function announceNewDeals(deals) {
    var known = state.seen || [];
    var fresh = deals.filter(function (d) {
      return known.indexOf(d.id) === -1;
    });
    if (!fresh.length) return 0;

    var map = storesById();
    var followed = followedStores().map(function (s) {
      return s.id;
    });
    var candidates = fresh.filter(function (d) {
      return followed.indexOf(d.storeId) !== -1 && isAvailable(d) && matchesFilters(d);
    });

    state.seen = known.concat(
      fresh.map(function (d) {
        return d.id;
      })
    );

    if (!state.filters.notify || !candidates.length) return 0;

    var top = candidates.sort(function (a, b) {
      return discountPct(b) - discountPct(a);
    })[0];
    var store = map[top.storeId] || { name: "a store" };
    var end = parseDate(top.end);
    var start = parseDate(top.start);
    var range =
      start && end
        ? " Valid from " + shortDate(start) + " to " + shortDate(end) + "."
        : end
        ? " Valid until " + shortDate(end) + "."
        : "";
    var body =
      top.title +
      " — " +
      (discountPct(top) > 0
        ? discountPct(top) + "% off, now " + priceText(top.price) + "."
        : priceText(top.price) + ".") +
      range +
      (candidates.length > 1 ? " +" + (candidates.length - 1) + " more deals." : "");

    notify("🔥 New deal at " + store.name + "!", body);
    return candidates.length;
  }

  /* Stores that only the live feed knows about become followable stores. */
  function addFeedStores(stores) {
    if (!Array.isArray(stores)) return;
    var known = state.stores.map(function (s) {
      return s.id;
    });
    stores.forEach(function (store) {
      if (!store || !store.id || known.indexOf(store.id) !== -1) return;
      state.stores.push({
        id: store.id,
        name: store.name || store.id,
        url: store.url || "",
        icon: store.icon || "🏷️",
        color: store.color || "#4F46E5",
        category: store.category || "mixed",
        custom: false,
        enabled: true
      });
    });
  }

  function refreshFeed(manual) {
    el.refresh.classList.add("spinning");
    var request;
    try {
      request = fetch(FEED_URL, { cache: "no-store" });
    } catch (e) {
      el.refresh.classList.remove("spinning");
      if (manual) toast("No connection — showing bundled deals");
      return Promise.resolve(false);
    }

    return request
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (json) {
        var list = Array.isArray(json) ? json : json && json.deals;
        if (!Array.isArray(list)) throw new Error("Bad feed format");
        state.feed = list;
        state.feedLive = !!(json && json.live);
        addFeedStores(json && json.stores);
        state.lastCheck = new Date().toISOString();
        var newCount = announceNewDeals(list);
        saveState();
        renderDeals();
        renderSaved();
        renderAlerts();
        if (manual) {
          toast(
            newCount
              ? newCount + " new deal" + (newCount === 1 ? "" : "s") + " found"
              : "Feed is up to date"
          );
        }
        return true;
      })
      .catch(function () {
        if (manual) toast("Could not reach the feed. Bundled deals still work.");
        return false;
      })
      .then(function (ok) {
        el.refresh.classList.remove("spinning");
        return ok;
      });
  }

  /* ---------------------------- Rendering --------------------------- */

  function renderChips() {
    el.chips.innerHTML = CATEGORIES.map(function (cat) {
      return (
        '<button type="button" class="chip' +
        (state.category === cat.id ? " is-active" : "") +
        '" data-cat="' +
        esc(cat.id) +
        '">' +
        esc(cat.label) +
        "</button>"
      );
    }).join("");

    var stores = followedStores();
    el.storeChips.innerHTML =
      '<button type="button" class="chip' +
      (state.storeFilter === "all" ? " is-active" : "") +
      '" data-store-chip="all">All stores</button>' +
      stores
        .map(function (store) {
          return (
            '<button type="button" class="chip chip-store' +
            (state.storeFilter === store.id ? " is-active" : "") +
            '" data-store-chip="' +
            esc(store.id) +
            '"><span class="dot" style="background:' +
            esc(store.color) +
            '"></span>' +
            esc(store.name) +
            "</button>"
          );
        })
        .join("");
  }

  function dealCard(deal, store, index) {
    var pct = discountPct(deal);
    var color = store && store.color ? store.color : "#4F46E5";
    var icon = deal.emoji || (store && store.icon) || "🏷️";
    var saved = state.favorites.indexOf(deal.id) !== -1;
    var badge = pct > 0 ? '<span class="discount-badge">-' + pct + "%</span>" : "";
    /* The first cards load at once, the rest when they come near the screen. */
    var eager = !index || index < 6;
    var art = deal.image
      ? '<div class="deal-art has-img">' +
        badge +
        '<img class="deal-img" ' +
        (eager ? 'src="' : 'data-src="') +
        esc(deal.image) +
        '" alt="' +
        esc(deal.title) +
        '" decoding="async" />' +
        "</div>"
      : '<div class="deal-art" style="background:linear-gradient(145deg,' +
        esc(color) +
        ",#00000055)\">" +
        badge +
        "<span>" +
        esc(icon) +
        "</span>" +
        "</div>";

    return (
      '<article class="deal-card" data-deal="' +
      esc(deal.id) +
      '">' +
      art +
      '<div class="deal-body">' +
      '<div class="deal-top">' +
      '<span class="deal-store"><span class="dot" style="background:' +
      esc(color) +
      '"></span>' +
      esc(store ? store.name : "Store") +
      "</span>" +
      "<span>·</span>" +
      "<span>" +
      esc(CATEGORY_LABELS[deal.category] || "Deal") +
      "</span>" +
      '<span class="stock-tag">In stock</span>' +
      "</div>" +
      '<h3 class="deal-title">' +
      esc(deal.title) +
      "</h3>" +
      '<div class="deal-prices">' +
      '<span class="price-new">' +
      esc(priceText(deal.price)) +
      "</span>" +
      (deal.oldPrice && deal.oldPrice > deal.price
        ? '<span class="price-old">' + esc(priceText(deal.oldPrice)) + "</span>"
        : "") +
      "</div>" +
      '<div class="deal-meta">' +
      '<span class="validity' +
      (endsSoon(deal) ? " ending" : "") +
      '">' +
      esc(endsSoon(deal) ? "Ends soon · " + validityText(deal) : validityText(deal)) +
      "</span>" +
      '<div class="deal-actions">' +
      '<button type="button" class="fav-btn' +
      (saved ? " is-on" : "") +
      '" data-fav="' +
      esc(deal.id) +
      '" aria-label="' +
      (saved ? "Remove from saved" : "Save this deal") +
      '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3 4.9 13.2a4.6 4.6 0 0 1 6.5-6.5l.6.6.6-.6a4.6 4.6 0 0 1 6.5 6.5Z"/></svg>' +
      "</button>" +
      '<button type="button" class="link-btn" data-open="' +
      esc(deal.id) +
      '">View deal</button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</article>"
    );
  }

  function filteredDeals() {
    var map = storesById();
    var followed = followedStores().map(function (s) {
      return s.id;
    });
    var term = (state.search || "").toLowerCase().trim();

    return allDeals()
      .filter(function (deal) {
        if (followed.indexOf(deal.storeId) === -1) return false;
        if (state.storeFilter !== "all" && deal.storeId !== state.storeFilter) return false;
        if (state.category === "flash") {
          if (Number(deal.price) >= 50) return false;
        } else if (state.category !== "all" && deal.category !== state.category) {
          return false;
        }
        if (term) {
          var store = map[deal.storeId];
          var hay = (
            deal.title +
            " " +
            (store ? store.name : "") +
            " " +
            (CATEGORY_LABELS[deal.category] || "")
          ).toLowerCase();
          if (hay.indexOf(term) === -1) return false;
        }
        return true;
      })
      .sort(function (a, b) {
        return discountPct(b) - discountPct(a);
      })
      .map(function (deal) {
        return { deal: deal, store: map[deal.storeId] };
      });
  }

  function renderDeals() {
    var rows = filteredDeals();
    var total = allDeals().length;
    el.dealsCount.textContent = rows.length + " of " + total + " deals";

    if (!state.stores.length) {
      el.dealsList.innerHTML =
        '<div class="empty"><span class="emoji">🏬</span><strong>No stores yet</strong>' +
        '<span class="tiny">Open Stores to follow a website.</span></div>';
      return;
    }
    if (!rows.length) {
      el.dealsList.innerHTML =
        '<div class="empty"><span class="emoji">🔍</span><strong>No deals match</strong>' +
        '<span class="tiny">Try another category, store or search word.</span></div>';
      return;
    }
    el.dealsList.innerHTML = rows
      .map(function (row, index) {
        return dealCard(row.deal, row.store, index);
      })
      .join("");
    activateImages(el.dealsList);
    loadNearScreen();
  }

  /* Load a photo now, from the real address in data-src. */
  function showPhoto(img) {
    var src = img.getAttribute("data-src");
    if (!src) return;
    img.src = src;
    img.removeAttribute("data-src");
  }

  /* Load every photo that is close to the screen. */
  function loadNearScreen() {
    var images = document.querySelectorAll(".deal-img[data-src]");
    var limit = window.innerHeight + 700;
    Array.prototype.forEach.call(images, function (img) {
      var box = img.getBoundingClientRect();
      if (box.top < limit) showPhoto(img);
    });
  }

  /* Load a product photo when its card is close to the screen. */
  function activateImages(root) {
    var images = root.querySelectorAll(".deal-img[data-src]");
    if (!images.length) return;
    if ("IntersectionObserver" in window) {
      if (!activateImages.observer) {
        activateImages.observer = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (!entry.isIntersecting) return;
              showPhoto(entry.target);
              activateImages.observer.unobserve(entry.target);
            });
          },
          { rootMargin: "500px 0px" }
        );
      }
      Array.prototype.forEach.call(images, function (img) {
        activateImages.observer.observe(img);
      });
    }
    loadNearScreen();
    if (!activateImages.bound) {
      activateImages.bound = true;
      window.addEventListener("scroll", loadNearScreen, { passive: true });
      window.addEventListener("resize", loadNearScreen, { passive: true });
    }
  }

  function renderSaved() {
    var map = storesById();
    var all = allDeals();
    var saved = state.favorites
      .map(function (id) {
        var deal = all.filter(function (d) {
          return d.id === id;
        })[0];
        return deal ? dealCard(deal, map[deal.storeId], 0) : "";
      })
      .filter(Boolean);

    el.savedList.innerHTML = saved.length
      ? saved.join("")
      : '<div class="empty"><span class="emoji">💚</span><strong>Nothing saved yet</strong>' +
        '<span class="tiny">Tap the heart on a deal to keep it here.</span></div>';

    activateImages(el.savedList);
    el.savedBadge.hidden = !saved.length;
    el.savedBadge.textContent = saved.length > 99 ? "99+" : String(saved.length);
  }

  function renderStores() {
    var rows = state.stores.map(function (store) {
      return (
        '<div class="store-row">' +
        '<span class="dot" style="background:' +
        esc(store.color) +
        '">' +
        esc(store.icon) +
        "</span>" +
        "<div>" +
        '<div class="store-name">' +
        esc(store.name) +
        '<span class="tag">' +
        esc(store.custom ? "Custom" : "Default") +
        "</span>" +
        '<span class="tag">' +
        esc(CATEGORY_LABELS[store.category] || "Mixed") +
        "</span>" +
        "</div>" +
        '<div class="store-meta">' +
        esc(store.url) +
        "</div>" +
        "</div>" +
        '<div class="store-tools">' +
        '<button type="button" class="mini-btn" data-edit="' +
        esc(store.id) +
        '" aria-label="Edit store">✎</button>' +
        '<button type="button" class="mini-btn" data-delete="' +
        esc(store.id) +
        '" aria-label="Remove store">🗑</button>' +
        '<input type="checkbox" class="switch" data-toggle="' +
        esc(store.id) +
        '" aria-label="Track this store"' +
        (store.enabled ? " checked" : "") +
        " />" +
        "</div>" +
        "</div>"
      );
    });

    el.storesList.innerHTML = rows.length
      ? rows.join("")
      : '<div class="empty"><span class="emoji">➕</span><strong>No stores</strong>' +
        '<span class="tiny">Add a website to start tracking.</span></div>';
  }

  function renderAlerts() {
    var f = state.filters;
    el.notifyToggle.checked = !!f.notify;
    el.minDiscount.value = Number(f.minDiscount) || 0;
    el.minDiscountOut.textContent = (Number(f.minDiscount) || 0) + "%";
    el.maxPrice.value = f.maxPrice == null ? "" : f.maxPrice;
    el.feedUrl.textContent = FEED_URL;
    el.dealCountKv.textContent = String(allDeals().length);
    el.lastCheck.textContent = state.lastCheck ? new Date(state.lastCheck).toLocaleString() : "Never";
    el.storageNote.textContent =
      "Saved on this device only: " +
      state.favorites.length +
      " favourite(s), " +
      state.stores.length +
      " store(s).";
    renderAccountCard();
  }

  function renderAccountCard() {
    if (!el.accountCard) return;
    var account = state.account;
    if (!account) {
      el.accountCard.innerHTML =
        '<h3 class="card-title">Account</h3>' +
        '<p class="tiny muted">You are using the app without an account. Your data stays on this device.</p>' +
        '<div class="btn-row">' +
        '<button type="button" class="btn btn-primary" id="btn-open-auth">Sign up</button>' +
        "</div>";
      return;
    }
    el.accountCard.innerHTML =
      '<h3 class="card-title">Account</h3>' +
      '<div class="account-row">' +
      '<span class="avatar">' +
      esc((account.name || account.email || "?").slice(0, 1).toUpperCase()) +
      "</span>" +
      "<div>" +
      '<div class="store-name">' +
      esc(account.name || "Member") +
      "</div>" +
      '<div class="tiny muted">' +
      esc(account.email || "") +
      "</div>" +
      "</div>" +
      "</div>" +
      '<p class="tiny muted">Signed in on this device. Your stores, saved deals and alert rules belong to this account.</p>' +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-outline" id="btn-logout">Log out</button>' +
      "</div>";
  }

  function renderAll() {
    renderChips();
    renderDeals();
    renderSaved();
    renderStores();
    renderAlerts();
  }

  /* ------------------------------ Views ----------------------------- */

  function switchView(view) {
    ["deals", "saved", "stores", "alerts"].forEach(function (name) {
      $("view-" + name).hidden = name !== view;
    });
    document.querySelectorAll(".nav-btn").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-view") === view);
    });
    el.topbar.hidden = view === "stores" || view === "alerts";
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  /* --------------------------- Store dialog ------------------------- */

  function paintPickers() {
    el.emojiPicker.innerHTML = EMOJI_CHOICES.map(function (emoji) {
      return (
        '<button type="button" class="emoji-opt' +
        (emoji === draftEmoji ? " is-on" : "") +
        '" data-emoji="' +
        esc(emoji) +
        '">' +
        esc(emoji) +
        "</button>"
      );
    }).join("");

    el.colorPicker.innerHTML = COLOR_CHOICES.map(function (color) {
      return (
        '<button type="button" class="color-opt' +
        (color === draftColor ? " is-on" : "") +
        '" data-color="' +
        esc(color) +
        '" style="background:' +
        esc(color) +
        '" aria-label="Colour ' +
        esc(color) +
        '"></button>'
      );
    }).join("");
  }

  function openStoreDialog(store) {
    editingStoreId = store ? store.id : null;
    $("store-dialog-title").textContent = store ? "Edit store" : "Add a website";
    $("store-save").textContent = store ? "Save changes" : "Add store";
    $("store-name").value = store ? store.name : "";
    $("store-url").value = store ? store.url : "";
    $("store-category").value = store ? store.category : "mixed";
    $("store-form-error").hidden = true;
    draftEmoji = store ? store.icon : "🏷️";
    draftColor = store ? store.color : "#4F46E5";
    paintPickers();
    if (typeof el.storeDialog.showModal === "function") {
      el.storeDialog.showModal();
    } else {
      el.storeDialog.setAttribute("open", "open");
    }
  }

  function closeStoreDialog() {
    if (typeof el.storeDialog.close === "function" && el.storeDialog.open) {
      el.storeDialog.close();
    } else {
      el.storeDialog.removeAttribute("open");
    }
    editingStoreId = null;
  }

  function saveStoreForm(event) {
    event.preventDefault();
    var name = $("store-name").value.trim();
    var url = $("store-url").value.trim();
    var category = $("store-category").value;
    var error = $("store-form-error");

    if (name.length < 2) {
      error.textContent = "Give the store a name (2 letters or more).";
      error.hidden = false;
      return;
    }
    if (!/^https?:\/\/.+\..+/i.test(url)) {
      error.textContent = "Use a full address that starts with https://";
      error.hidden = false;
      return;
    }

    if (editingStoreId) {
      state.stores = state.stores.map(function (store) {
        if (store.id !== editingStoreId) return store;
        return Object.assign({}, store, {
          name: name,
          url: url,
          category: category,
          icon: draftEmoji,
          color: draftColor
        });
      });
      toast("Store updated");
    } else {
      state.stores.push({
        id: "custom-" + Date.now().toString(36),
        name: name,
        url: url,
        category: category,
        icon: draftEmoji,
        color: draftColor,
        custom: true,
        enabled: true
      });
      toast("Store added");
    }

    saveState();
    closeStoreDialog();
    renderAll();
  }

  /* ------------------------- Export / import ------------------------ */

  function exportData() {
    var payload = {
      app: "App Name TBD",
      exportedAt: new Date().toISOString(),
      stores: state.stores,
      favorites: state.favorites,
      filters: state.filters,
      theme: state.theme
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    var link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "app-name-tbd-backup.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast("Backup file downloaded");
  }

  function importData(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(String(reader.result));
        if (Array.isArray(data.stores)) state.stores = data.stores;
        if (Array.isArray(data.favorites)) state.favorites = data.favorites;
        if (data.filters) state.filters = Object.assign(state.filters, data.filters);
        if (data.theme) state.theme = data.theme;
        state.onboarded = true;
        saveState();
        applyTheme();
        el.onboarding.hidden = true;
        el.main.hidden = false;
        renderAll();
        toast("Data imported");
      } catch (e) {
        toast("That file is not a valid backup");
      }
    };
    reader.readAsText(file);
  }

  function resetApp() {
    if (!window.confirm("Remove all stores, saved deals and settings from this device?")) {
      return;
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      /* ignore */
    }
    state = defaultState();
    el.main.hidden = true;
    el.onboarding.hidden = true;
    showAuth();
    toast("App reset");
  }

  /* ----------------------------- Events ----------------------------- */

  function bindEvents() {
    document.querySelectorAll(".nav-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchView(btn.getAttribute("data-view"));
      });
    });

    el.chips.addEventListener("click", function (event) {
      var chip = event.target.closest(".chip");
      if (!chip) return;
      state.category = chip.getAttribute("data-cat");
      saveState();
      renderChips();
      renderDeals();
    });

    el.storeChips.addEventListener("click", function (event) {
      var chip = event.target.closest(".chip");
      if (!chip) return;
      state.storeFilter = chip.getAttribute("data-store-chip");
      saveState();
      renderChips();
      renderDeals();
    });

    el.search.addEventListener("input", function () {
      state.search = el.search.value;
      renderDeals();
    });

    document.addEventListener("click", function (event) {
      var fav = event.target.closest("[data-fav]");
      if (fav) {
        var id = fav.getAttribute("data-fav");
        var index = state.favorites.indexOf(id);
        if (index === -1) {
          state.favorites.push(id);
          toast("Saved to your wishlist");
        } else {
          state.favorites.splice(index, 1);
          toast("Removed from saved");
        }
        saveState();
        renderSaved();
        renderDeals();
        return;
      }

      var open = event.target.closest("[data-open]");
      if (open) {
        var targetId = open.getAttribute("data-open");
        var deal = allDeals().filter(function (d) {
          return d.id === targetId;
        })[0];
        if (deal) {
          var url = productUrl(deal, storesById()[deal.storeId]);
          if (!url) {
            toast("This deal has no product link yet");
            return;
          }
          openExternal(url);
        }
        return;
      }

      var edit = event.target.closest("[data-edit]");
      if (edit) {
        var editId = edit.getAttribute("data-edit");
        var storeToEdit = state.stores.filter(function (s) {
          return s.id === editId;
        })[0];
        if (storeToEdit) openStoreDialog(storeToEdit);
        return;
      }

      var del = event.target.closest("[data-delete]");
      if (del) {
        var delId = del.getAttribute("data-delete");
        var target = state.stores.filter(function (s) {
          return s.id === delId;
        })[0];
        if (!target) return;
        if (!window.confirm("Stop tracking " + target.name + "?")) return;
        state.stores = state.stores.filter(function (s) {
          return s.id !== delId;
        });
        state.favorites = state.favorites.filter(function (fid) {
          var d = allDeals().filter(function (x) {
            return x.id === fid;
          })[0];
          return !d || d.storeId !== delId;
        });
        if (state.storeFilter === delId) state.storeFilter = "all";
        saveState();
        renderAll();
        toast("Store removed");
        return;
      }

      var emojiOpt = event.target.closest("[data-emoji]");
      if (emojiOpt) {
        draftEmoji = emojiOpt.getAttribute("data-emoji");
        paintPickers();
        return;
      }

      var colorOpt = event.target.closest("[data-color]");
      if (colorOpt) {
        draftColor = colorOpt.getAttribute("data-color");
        paintPickers();
      }
    });

    el.storesList.addEventListener("change", function (event) {
      var toggle = event.target.closest("[data-toggle]");
      if (!toggle) return;
      var id = toggle.getAttribute("data-toggle");
      state.stores = state.stores.map(function (store) {
        if (store.id !== id) return store;
        return Object.assign({}, store, { enabled: toggle.checked });
      });
      saveState();
      renderChips();
      renderDeals();
      renderStores();
      renderAlerts();
      toast(toggle.checked ? "Tracking on" : "Tracking off");
    });

    $("btn-add-store").addEventListener("click", function () {
      openStoreDialog(null);
    });
    $("store-dialog-close").addEventListener("click", closeStoreDialog);
    $("store-cancel").addEventListener("click", closeStoreDialog);
    el.storeForm.addEventListener("submit", saveStoreForm);

    el.tabSignup.addEventListener("click", function () {
      setAuthMode("signup");
    });
    el.tabLogin.addEventListener("click", function () {
      setAuthMode("login");
    });
    el.authForm.addEventListener("submit", submitAuth);
    el.authSkip.addEventListener("click", function () {
      state.guest = true;
      saveState();
      el.auth.hidden = true;
      if (state.onboarded && state.stores.length) {
        startApp();
      } else {
        el.onboarding.hidden = false;
        renderOnboarding();
      }
    });
    el.accountCard.addEventListener("click", function (event) {
      if (event.target.closest("#btn-logout")) {
        logOut();
      } else if (event.target.closest("#btn-open-auth")) {
        showAuth();
      }
    });

    /* Hide a product photo that the store no longer serves. */
    document.addEventListener(
      "error",
      function (event) {
        var img = event.target;
        if (img && img.classList && img.classList.contains("deal-img")) {
          img.classList.add("is-broken");
        }
      },
      true
    );

    el.themeBtn.addEventListener("click", cycleTheme);
    el.refresh.addEventListener("click", function () {
      refreshFeed(true);
    });

    el.notifyToggle.addEventListener("change", function () {
      state.filters.notify = el.notifyToggle.checked;
      saveState();
      if (state.filters.notify) {
        notify("Alerts are on", "You get a message when a matching deal appears.");
      }
    });

    el.maxPrice.addEventListener("input", function () {
      var value = el.maxPrice.value;
      state.filters.maxPrice = value === "" ? null : Number(value);
      saveState();
    });

    el.minDiscount.addEventListener("input", function () {
      state.filters.minDiscount = Number(el.minDiscount.value);
      el.minDiscountOut.textContent = state.filters.minDiscount + "%";
      saveState();
    });

    $("btn-test-notification").addEventListener("click", function () {
      var store = followedStores()[0] || state.stores[0] || { name: "Zen" };
      notify(
        "🔥 New deal at " + store.name + "!",
        "Up to 50% off on winter jackets — Valid from 27 Dec to 5 Jan."
      );
      toast("Test notification sent");
    });

    $("btn-export").addEventListener("click", exportData);
    $("btn-import").addEventListener("click", function () {
      $("import-file").click();
    });
    $("import-file").addEventListener("change", function (event) {
      var file = event.target.files && event.target.files[0];
      if (file) importData(file);
      event.target.value = "";
    });
    $("btn-reset").addEventListener("click", resetApp);
  }

  /* ------------------------------ Boot ------------------------------ */

  function startApp() {
    el.main.hidden = false;
    el.onboarding.hidden = true;
    el.auth.hidden = true;
    $("topbar-sub").textContent = state.account
      ? "Hi " + (state.account.name || state.account.email) + " · deals in stock"
      : "Tunisian fashion deals";
    switchView("deals");
    renderAll();
    refreshFeed(false);
  }

  function cacheElements() {
    el = {
      boot: $("boot"),
      onboarding: $("onboarding"),
      auth: $("auth"),
      authForm: $("auth-form"),
      authName: $("auth-name"),
      authEmail: $("auth-email"),
      authPassword: $("auth-password"),
      authError: $("auth-error"),
      authSubmit: $("auth-submit"),
      authSkip: $("auth-skip"),
      tabSignup: $("tab-signup"),
      tabLogin: $("tab-login"),
      accountCard: $("account-card"),
      onboardingStores: $("onboarding-stores"),
      main: $("main"),
      content: $("content"),
      topbar: document.querySelector(".topbar"),
      chips: $("category-chips"),
      storeChips: $("store-chips"),
      search: $("search"),
      dealsList: $("deals-list"),
      dealsCount: $("deals-count"),
      savedList: $("saved-list"),
      savedBadge: $("saved-badge"),
      storesList: $("stores-list"),
      notifyToggle: $("notify-toggle"),
      maxPrice: $("max-price"),
      minDiscount: $("min-discount"),
      minDiscountOut: $("min-discount-out"),
      feedUrl: $("feed-url"),
      lastCheck: $("last-check"),
      dealCountKv: $("deal-count-kv"),
      storageNote: $("storage-note"),
      themeBtn: $("btn-theme"),
      refresh: $("btn-refresh"),
      toast: $("toast"),
      storeDialog: $("store-dialog"),
      storeForm: $("store-form"),
      emojiPicker: $("emoji-picker"),
      colorPicker: $("color-picker")
    };
  }

  function init() {
    cacheElements();
    state = loadState();
    applyTheme();
    bindEvents();

    if (window.matchMedia) {
      var media = window.matchMedia("(prefers-color-scheme: dark)");
      if (media.addEventListener) {
        media.addEventListener("change", function () {
          if (state.theme === "auto") applyTheme();
        });
      }
    }

    el.boot.hidden = true;

    if (state.onboarded && state.stores.length) {
      startApp();
    } else if (state.account || state.guest) {
      el.onboarding.hidden = false;
      renderOnboarding();
    } else {
      showAuth();
    }

    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      navigator.serviceWorker.register("sw.js").catch(function () {
        /* offline caching is a bonus, not a requirement */
      });
    }
  }

  /* Hooks for the Android shell: read the alert rules and trigger a check. */
  window.AppNameTBD = {
    getSettings: function () {
      return JSON.stringify({
        feedUrl: FEED_URL,
        notify: !!state.filters.notify,
        maxPrice: state.filters.maxPrice,
        minDiscount: Number(state.filters.minDiscount) || 0,
        stores: followedStores().map(function (s) {
          return { id: s.id, name: s.name, url: s.url };
        })
      });
    },
    checkNow: function () {
      return refreshFeed(true);
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
