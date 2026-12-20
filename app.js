(function () {
  const R = window.CardRank;
  const L = window.StoreLocate;
  const P = window.PlainBonus;
  const WALLET_KEY = "which-card-hk-wallet";

  function loadWallet() {
    try {
      const raw = localStorage.getItem(WALLET_KEY);
      if (!raw) return R.DEFAULT_WALLET.slice();
      const ids = JSON.parse(raw);
      if (!Array.isArray(ids)) return R.DEFAULT_WALLET.slice();
      return ids.filter((id) => R.CARDS.some((c) => c.id === id));
    } catch (err) {
      return R.DEFAULT_WALLET.slice();
    }
  }

  function saveWallet() {
    try { localStorage.setItem(WALLET_KEY, JSON.stringify(state.wallet)); } catch (err) {}
  }

  function isStandalone() {
    return /WhichCardAndroid/.test(navigator.userAgent)
      || window.matchMedia("(display-mode: standalone)").matches
      || window.navigator.standalone === true;
  }

  const state = {
    tab: "home",
    screen: "home",
    query: "",
    wallet: loadWallet(),
    shop: null,
    channel: "instore",
    category: "clothes",
    amount: 500,
    detailId: null,
    result: null,
    locStatus: "idle",
    matchedShopId: null,
    matchedMeters: null,
    locationAsked: false,
    showStoreList: false,
  };

  const app = document.getElementById("app");

  function shopById(id) { return R.SHOPS.find((s) => s.id === id); }
  function cardById(id) { return R.CARDS.find((c) => c.id === id); }

  function openShop(shop) {
    state.shop = shop;
    state.channel = shop.channel;
    state.category = shop.category;
    state.amount = shop.id === "mcl" ? 800 : 500;
    state.screen = "purchase";
    render();
  }

  function requestLocation() {
    state.locationAsked = true;
    if (!navigator.geolocation) {
      state.locStatus = "unavailable";
      state.matchedShopId = null;
      state.matchedMeters = null;
      render();
      return;
    }
    state.locStatus = "asking";
    state.matchedShopId = null;
    state.matchedMeters = null;
    render();
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const match = L.nearestStore(pos.coords.latitude, pos.coords.longitude, R.SHOPS);
        if (match) {
          state.locStatus = "matched";
          state.matchedShopId = match.shop.id;
          state.matchedMeters = Math.round(match.meters);
          state.showStoreList = false;
        } else {
          state.locStatus = "nomatch";
          state.matchedShopId = null;
          state.matchedMeters = null;
          state.showStoreList = true;
        }
        render();
      },
      (err) => {
        state.locStatus = err && err.code === 1 ? "denied" : "unavailable";
        state.matchedShopId = null;
        state.matchedMeters = null;
        state.showStoreList = true;
        render();
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  }

  function purchase() {
    return {
      merchant: state.shop.merchant,
      category: state.category,
      channel: state.channel,
      amount: Number(state.amount) || 0,
    };
  }

  function render() {
    document.querySelectorAll(".tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === state.tab);
    });
    if (state.screen === "home") app.innerHTML = homeView();
    else if (state.screen === "purchase") app.innerHTML = purchaseView();
    else if (state.screen === "result") app.innerHTML = resultView();
    else if (state.screen === "wallet") app.innerHTML = walletView();
    else if (state.screen === "detail") app.innerHTML = detailView();
    else if (state.screen === "empty") app.innerHTML = emptyView();
    bind();
  }

  function cardFace(c) {
    return `<span class="face" style="--face:${c.color}"><span class="face-short">${c.short}</span><span class="face-last">${c.last4}</span></span>`;
  }

  function shopButton(s) {
    return `
        <button class="shop" data-shop="${s.id}">
          <span class="avatar" style="background:${colorFor(s.id)}">${s.name[0]}</span>
          <span class="grow"><span class="name">${s.name}</span><span class="sub">${s.local} · ${s.area} · ${labelCat(s.category)}</span></span>
          <span class="pill">${s.channel === "online" ? "Online" : "In store"}</span>
          <span class="chev" aria-hidden="true">›</span>
        </button>`;
  }

  function installHint() {
    if (isStandalone()) return "";
    return `<section class="install"><p class="kicker">ADD TO HOME SCREEN</p>
      <p class="sub">On iPhone: Share, then Add to Home Screen. On Android: browser menu, then Install app or Add to Home screen.</p>
    </section>`;
  }

  function locationPanel() {
    if (state.locStatus === "asking") {
      return `<section class="loc"><p class="kicker">LOCATION</p><p class="name">Checking your location</p><p class="sub">Matching the nearest prototype Hong Kong store.</p></section>`;
    }
    if (state.locStatus === "matched") {
      const s = shopById(state.matchedShopId);
      return `<section class="loc"><p class="kicker">STORE IDENTIFIED</p>
        <p class="name">${s.name} · ${s.local}</p>
        <p class="sub">${s.area} · about ${state.matchedMeters} m from this prototype pin</p>
        <p class="note">Prototype match from a small local store list. This is not a live maps lookup.</p>
        <button class="primary" data-continue-shop="${s.id}">Continue with this store</button>
        <button class="ghost ghost-wide" data-show-list="1">Not this shop</button>
      </section>`;
    }
    const reason = state.locStatus === "denied"
      ? "Location permission was denied. Pick a common Hong Kong store instead."
      : state.locStatus === "unavailable"
        ? "Location is unavailable. Pick a common Hong Kong store instead."
        : state.locStatus === "nomatch"
          ? "No prototype store is close enough. Pick a common Hong Kong store instead."
          : "Allow location to match a nearby store, or pick from the list.";
    return `<section class="loc"><p class="kicker">LOCATION</p><p class="sub">${reason}</p>
      <button class="ghost ghost-wide" data-locate="1">Use my location</button>
    </section>`;
  }

  function homeView() {
    const q = state.query.trim().toLowerCase();
    const matched = state.locStatus === "matched" && !state.showStoreList && !q;
    const shops = R.SHOPS.filter((s) => {
      if (matched && s.channel !== "online") return false;
      return !q || (s.name + " " + s.local + " " + s.category).toLowerCase().includes(q);
    });
    const listLabel = matched ? "ONLINE · NO GPS NEEDED" : "COMMON HONG KONG STORES · PROTOTYPE DATA";
    return `
      <header class="hero">
        <p class="kicker">Hong Kong · snapshot wallet</p>
        <h1>Which card for this purchase?</h1>
        <p class="lead">Use location to match a store, or search and pick a shop. Ranking uses the reviewed rules checked on 20 Dec 2026.</p>
      </header>
      ${installHint()}
      ${locationPanel()}
      <input class="search" id="search" placeholder="Search UNIQLO, cinema, HKTVmall" value="${escapeAttr(state.query)}">
      <p class="kicker">${listLabel}</p>
      ${matched ? "" : `<p class="note">Prototype store list with sample coordinates. Not a live Hong Kong merchant directory.</p>`}
      ${shops.map(shopButton).join("") || `<p class="note">No sample shop matches that search.</p>`}
    `;
  }

  function purchaseView() {
    const s = state.shop;
    return `
      <div class="page-head"><button class="back" data-go="home" aria-label="Back">‹</button><div><p class="kicker">Purchase</p><h1>${s.name}</h1></div></div>
      <section class="panel"><p class="kicker">Where</p>
        <div class="segment">
          <button data-channel="instore" class="${state.channel === "instore" ? "on" : ""}">In store</button>
          <button data-channel="online" class="${state.channel === "online" ? "on" : ""}">Online</button>
        </div>
      </section>
      <section class="panel"><p class="kicker">Category</p>
        <div class="chips">
          ${["clothes","food","tickets","groceries","dining","online","general"].map((c) => `<button class="chip ${state.category === c ? "on" : ""}" data-category="${c}">${labelCat(c)}</button>`).join("")}
        </div>
      </section>
      <section class="panel"><p class="kicker">Amount (optional)</p>
        <input class="amount" id="amount" inputmode="decimal" value="${escapeAttr(String(state.amount))}">
        <p class="sub">${s.area} · ${state.channel === "online" ? "Online" : "Local store"}</p>
      </section>
      <button class="primary" data-rank="1">See best card</button>
    `;
  }

  function resultView() {
    if (!state.wallet.length) return emptyView();
    const ranked = state.result;
    const best = ranked.best;
    const next = ranked.rankable[1];
    const buy = purchase();
    const lead = ranked.unsettled
      ? `<div class="warn">A card with two official figures could pay more than the top card. Both figures are shown. You should choose.</div>`
      : "";
    return `
      <div class="page-head"><button class="back" data-go="purchase" aria-label="Back">‹</button><div><p class="kicker">Best card</p><h1>${state.shop.name}</h1></div></div>
      <div class="summary">
        <span>${state.channel === "online" ? "Online" : "In store"}</span>
        <span>${labelCat(state.category)}</span>
        <span>HK$${Number(state.amount).toFixed(0)}</span>
      </div>
      <p class="meta">Checked ${ranked.checked}. If two official figures conflict, both are shown.</p>
      ${lead}
      ${best ? `<button class="rank-card best" data-detail="${best.card.id}"><span class="best-top">${cardFace(best.card)}<span class="kicker">Best card in your wallet</span></span><h2>${best.card.name}</h2><div class="bonus">${P.bonusLine(best)}</div><p class="better">${P.betterThanNext(best, next)}</p><p class="note">${P.reasonLine(best, buy)}</p>${P.milesNote(best) ? `<p class="note">${P.milesNote(best)}</p>` : ""}${best.conditions.map((c) => `<p class="note">${c}</p>`).join("")}</button>` : `<div class="warn">No single cash figure can be ranked for this wallet.</div>`}
      <p class="kicker">Other cards</p>
      ${ranked.rankable.slice(1).map((r, i) => rankRow(r, i + 2, buy)).join("")}
      ${ranked.conflicts.length ? `<p class="kicker">Two official figures · you choose</p>${ranked.conflicts.map((r) => rankRow(r, "·", buy)).join("")}` : ""}
      ${ranked.milesOnly.length ? `<p class="kicker">Miles · not cash</p>${ranked.milesOnly.map((r) => rankRow(r, "·", buy)).join("")}` : ""}
    `;
  }

  function rankRow(r, n, buy) {
    const conflict = Boolean(r.conflict);
    return `<button class="rank-card${conflict ? " conflict-card" : ""}" data-detail="${r.card.id}">
      <span class="rank-n">${n === "·" ? "–" : n}</span>
      ${cardFace(r.card)}
      <span class="grow"><span class="name">${r.card.name}</span><span class="bonus-small">${P.bonusLine(r)}</span><span class="sub">${P.reasonLine(r, buy)}</span>${P.conflictNote(r) ? `<span class="sub">${P.conflictNote(r)}</span>` : ""}${P.milesNote(r) ? `<span class="sub">${P.milesNote(r)}</span>` : ""}</span>
    </button>`;
  }

  function walletView() {
    const held = state.wallet.map(cardById);
    const available = R.CARDS.filter((c) => !state.wallet.includes(c.id));
    return `
      <header class="hero">
        <p class="kicker">Your wallet</p>
        <h1>Cards you hold</h1>
        <p class="lead">Add or remove cards. Ranking only uses this list.</p>
      </header>
      <p class="kicker">In wallet</p>
      ${held.map((c) => walletRow(c, true)).join("") || `<p class="note">No cards in wallet.</p>`}
      <p class="kicker">Add a checked card</p>
      ${available.map((c) => walletRow(c, false)).join("")}
    `;
  }

  function walletRow(c, held) {
    return `<div class="wallet-card">
      <button class="wallet-open" data-detail="${c.id}">
        ${cardFace(c)}
        <span><span class="name">${c.name}</span><span class="sub">${c.network} ···· ${c.last4}</span></span>
      </button>
      <button class="${held ? "remove" : "ghost"}" data-${held ? "remove" : "add"}="${c.id}">${held ? "Remove" : "Add"}</button>
    </div>`;
  }

  function detailView() {
    const c = cardById(state.detailId);
    const held = state.wallet.includes(c.id);
    const sample = state.shop ? R.rankCard(c.id, purchase(), "2026-12-20") : null;
    return `
      <div class="page-head"><button class="back" data-go="${state.tab === "wallet" ? "wallet" : (state.result ? "result" : "home")}" aria-label="Back">‹</button><div><p class="kicker">Card detail · snapshot</p><h1>${c.short}</h1></div></div>
      <div class="plastic" style="--face:${c.color}"><div class="plastic-top"><span>${c.issuer}</span><span>${c.network}</span></div><div class="chip-mark" aria-hidden="true"></div><h2>${c.name}</h2><div class="num">•••• ${c.last4}</div></div>
      ${c.note ? `<div class="warn">${c.note}</div>` : ""}
      ${sample ? `<section class="panel"><p class="kicker">This purchase</p><p class="name">${P.bonusLine(Object.assign({ card: c }, sample))}</p><p class="sub">${P.reasonLine(Object.assign({ card: c }, sample), purchase())}</p>${P.conflictNote(sample) ? `<p class="sub">${P.conflictNote(sample)}</p>` : ""}${P.milesNote(sample) ? `<p class="sub">${P.milesNote(sample)}</p>` : ""}${list(sample.conditions)}${list(sample.notes)}</section>` : `<p class="note">Pick a shop to see the rate for a purchase. Rules were checked on 20 Dec 2026.</p>`}
      <button class="primary" data-${held ? "remove" : "add"}="${c.id}">${held ? "Remove from wallet" : "Add to wallet"}</button>
    `;
  }

  function emptyView() {
    return `<p class="kicker">Result</p><h1>No cards in wallet</h1><p class="lead">Add a card in Wallet, then rank again.</p><button class="primary" data-go="wallet">Open wallet</button>`;
  }

  function list(items) {
    if (!items || !items.length) return "";
    return `<ul class="plain">${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
  }

  function labelCat(c) {
    return ({ clothes: "Clothes", food: "Food", tickets: "Tickets", groceries: "Groceries", dining: "Dining", online: "Online shopping", general: "General" })[c] || c;
  }

  function colorFor(id) {
    return ({ uniqlo: "#d23b3b", parknshop: "#e07a2f", mcl: "#7a3db8", hktvmall: "#2f6fed", cafe: "#c0392b", wellcome: "#2e8b57" })[id];
  }

  function escapeAttr(s) {
    return String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function bind() {
    const search = document.getElementById("search");
    if (search) search.addEventListener("input", (e) => { state.query = e.target.value; render(); const again = document.getElementById("search"); if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); } });
    const amount = document.getElementById("amount");
    if (amount) amount.addEventListener("input", (e) => { state.amount = e.target.value; });
    app.querySelectorAll("[data-shop]").forEach((btn) => btn.addEventListener("click", () => {
      openShop(shopById(btn.dataset.shop));
    }));
    app.querySelectorAll("[data-continue-shop]").forEach((btn) => btn.addEventListener("click", () => {
      openShop(shopById(btn.dataset.continueShop));
    }));
    app.querySelectorAll("[data-locate]").forEach((btn) => btn.addEventListener("click", () => { requestLocation(); }));
    app.querySelectorAll("[data-show-list]").forEach((btn) => btn.addEventListener("click", () => {
      state.showStoreList = true;
      render();
    }));
    app.querySelectorAll("[data-channel]").forEach((btn) => btn.addEventListener("click", () => { state.channel = btn.dataset.channel; render(); }));
    app.querySelectorAll("[data-category]").forEach((btn) => btn.addEventListener("click", () => { state.category = btn.dataset.category; render(); }));
    app.querySelectorAll("[data-rank]").forEach((btn) => btn.addEventListener("click", () => {
      if (!state.wallet.length) { state.screen = "empty"; render(); return; }
      state.result = R.rankWallet(state.wallet, purchase(), "2026-12-20");
      state.screen = "result";
      state.tab = "home";
      render();
    }));
    app.querySelectorAll("[data-detail]").forEach((btn) => btn.addEventListener("click", () => { state.detailId = btn.dataset.detail; state.screen = "detail"; render(); }));
    app.querySelectorAll("[data-add]").forEach((btn) => btn.addEventListener("click", () => { if (!state.wallet.includes(btn.dataset.add)) state.wallet.push(btn.dataset.add); saveWallet(); render(); }));
    app.querySelectorAll("[data-remove]").forEach((btn) => btn.addEventListener("click", () => { state.wallet = state.wallet.filter((id) => id !== btn.dataset.remove); saveWallet(); if (state.screen === "detail") state.screen = "wallet"; render(); }));
    app.querySelectorAll("[data-go]").forEach((btn) => btn.addEventListener("click", () => {
      const go = btn.dataset.go;
      state.screen = go;
      if (go === "wallet") state.tab = "wallet";
      if (go === "home") state.tab = "home";
      render();
    }));
  }

  document.querySelectorAll(".tab").forEach((btn) => btn.addEventListener("click", () => {
    state.tab = btn.dataset.tab;
    state.screen = state.tab;
    render();
  }));

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  render();
  requestLocation();
})();
