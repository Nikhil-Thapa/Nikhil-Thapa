const STORAGE_KEY = "best-bonus-hk-wallet";

const state = {
  screen: "home",
  tab: "home",
  query: "",
  merchantId: null,
  channel: "local",
  category: "general",
  amount: "",
  selectedCardId: null,
  wallet: loadWallet(),
  history: [],
};

function loadWallet() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...DEFAULT_WALLET];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...DEFAULT_WALLET];
    return parsed.filter((id) => CARDS.some((card) => card.id === id));
  } catch {
    return [...DEFAULT_WALLET];
  }
}

function saveWallet() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.wallet));
}

function cardById(id) {
  return CARDS.find((card) => card.id === id);
}

function merchantById(id) {
  return MERCHANTS.find((merchant) => merchant.id === id);
}

function money(value) {
  return `HK$${value.toFixed(value >= 10 ? 0 : 2)}`;
}

function parseAmount() {
  const n = Number(state.amount);
  if (!state.amount || Number.isNaN(n) || n <= 0) return DEFAULT_AMOUNT;
  return n;
}

function evaluateCard(card, purchase) {
  const amount = purchase.amount;
  let reason = "Sample base rate";
  let hkdValue = 0;
  let displayBonus = "";
  let hitCap = false;

  if (card.reward === "cashback") {
    let rate = card.baseRate;
    if (purchase.channel === "online" && card.rates.online) {
      rate = Math.max(rate, card.rates.online);
      reason = "Sample online rate";
    }
    if (card.rates[purchase.category] && card.rates[purchase.category] >= rate) {
      rate = card.rates[purchase.category];
      reason = `Sample ${labelForCategory(purchase.category).toLowerCase()} rate`;
    }
    const deal = card.merchantDeals[purchase.merchantId];
    if (deal && deal.rate >= rate) {
      rate = deal.rate;
      reason = deal.reason;
    }
    hkdValue = amount * rate;
    if (card.capHkd && hkdValue > card.capHkd) {
      hkdValue = card.capHkd;
      hitCap = true;
      reason = `${reason} · sample cap`;
    }
    displayBonus = "cashback";
  } else if (card.reward === "miles") {
    let milesRate = card.milesPerHkd;
    if (card.bonusMiles[purchase.category]) {
      milesRate = card.bonusMiles[purchase.category];
      reason = `Sample ${labelForCategory(purchase.category).toLowerCase()} miles`;
    } else if (purchase.channel === "online" && card.bonusMiles.online) {
      milesRate = card.bonusMiles.online;
      reason = "Sample online miles";
    }
    const miles = Math.round(amount * milesRate);
    hkdValue = miles * SAMPLE_MILE_HKD;
    displayBonus = `${miles} miles`;
  } else {
    let pointsRate = card.pointsPerHkd;
    if (card.bonusPoints[purchase.category]) {
      pointsRate = card.bonusPoints[purchase.category];
      reason = `Sample ${labelForCategory(purchase.category).toLowerCase()} points`;
    }
    const points = Math.round(amount * pointsRate);
    hkdValue = points * SAMPLE_POINT_HKD;
    displayBonus = `${points} pts`;
  }

  return {
    card,
    hkdValue,
    displayBonus,
    rankValue: money(hkdValue),
    reason,
    hitCap,
  };
}

function rankWallet(purchase) {
  return state.wallet
    .map((id) => evaluateCard(cardById(id), purchase))
    .sort((a, b) => b.hkdValue - a.hkdValue);
}

function labelForCategory(id) {
  return CATEGORIES.find((item) => item.id === id)?.label || "General";
}

function currentPurchase() {
  const merchant = merchantById(state.merchantId);
  return {
    merchantId: merchant.id,
    merchantName: merchant.name,
    channel: state.channel,
    category: state.category,
    amount: parseAmount(),
    amountEntered: Boolean(state.amount),
  };
}

function go(screen, extras = {}) {
  state.history.push({
    screen: state.screen,
    tab: state.tab,
    merchantId: state.merchantId,
    selectedCardId: state.selectedCardId,
  });
  Object.assign(state, extras, { screen });
  if (screen === "home" || screen === "wallet") state.tab = screen;
  render();
}

function back() {
  const prev = state.history.pop();
  if (!prev) {
    state.screen = state.tab;
    render();
    return;
  }
  state.screen = prev.screen;
  state.tab = prev.tab;
  state.merchantId = prev.merchantId;
  state.selectedCardId = prev.selectedCardId;
  render();
}

function openMerchant(id) {
  const merchant = merchantById(id);
  go("purchase", {
    merchantId: id,
    channel: merchant.channel,
    category: merchant.category,
    amount: "",
  });
}

function filteredMerchants() {
  const q = state.query.trim().toLowerCase();
  const list = MERCHANTS.filter((merchant) => merchant.nearby || merchant.recent);
  if (!q) return list;
  return MERCHANTS.filter((merchant) =>
    `${merchant.name} ${merchant.nameZh} ${merchant.area} ${merchant.category}`
      .toLowerCase()
      .includes(q)
  );
}

function merchantButton(merchant) {
  return `
    <button type="button" class="merchant" data-merchant="${merchant.id}">
      <span class="avatar" style="background:${merchant.color}">${merchant.mark}</span>
      <span class="meta">
        <strong>${merchant.name} · ${merchant.nameZh}</strong>
        <span>${merchant.area} · ${labelForCategory(merchant.category)}</span>
      </span>
      <span class="badge ${merchant.channel === "online" ? "online" : ""}">${
        merchant.channel === "online" ? "Online" : "In store"
      }</span>
    </button>
  `;
}

function renderHome() {
  const merchants = filteredMerchants();
  return `
    <p class="kicker">Hong Kong · sample wallet</p>
    <h1 class="title">Which card for this purchase?</h1>
    <p class="subtitle">Search or pick a shop. Ranking uses sample bonus rules only.</p>
    <input class="search" id="merchant-search" type="search" placeholder="Search UNIQLO, cinema, HKTVmall" value="${escapeAttr(
      state.query
    )}" />
    <p class="section-label">${state.query ? "Search results" : "Nearby and recent"}</p>
    <div class="merchant-list">
      ${
        merchants.length
          ? merchants.map(merchantButton).join("")
          : `<p class="empty">No sample merchant matches that search.</p>`
      }
    </div>
  `;
}

function renderPurchase() {
  const merchant = merchantById(state.merchantId);
  return `
    <div class="screen-head">
      <button type="button" class="back" data-back aria-label="Back">‹</button>
      <div>
        <p class="kicker">Purchase</p>
        <h1 class="title">${merchant.name}</h1>
      </div>
    </div>
    <div class="panel">
      <p class="section-label">Where</p>
      <div class="seg">
        <button type="button" data-channel="local" class="${state.channel === "local" ? "on" : ""}">In store</button>
        <button type="button" data-channel="online" class="${state.channel === "online" ? "on" : ""}">Online</button>
      </div>
    </div>
    <div class="panel">
      <p class="section-label">Category</p>
      <div class="chips">
        ${CATEGORIES.map(
          (category) => `
            <button type="button" class="chip ${state.category === category.id ? "on" : ""}" data-category="${category.id}">
              ${category.label}
            </button>
          `
        ).join("")}
      </div>
    </div>
    <div class="panel">
      <p class="section-label">Amount (optional)</p>
      <div class="amount-row">
        <span>HK$</span>
        <input id="amount-input" inputmode="decimal" placeholder="Leave blank to use sample HK$800" value="${escapeAttr(
          state.amount
        )}" />
      </div>
      <p class="hint" style="margin-top:8px">${merchant.area} · ${
        state.channel === "online" ? "Online checkout" : "Local store"
      }</p>
    </div>
    <button type="button" class="primary" id="see-best">See best card</button>
  `;
}

function renderResult() {
  const purchase = currentPurchase();
  const ranked = rankWallet(purchase);
  if (!ranked.length) {
    return `
      <div class="screen-head">
        <button type="button" class="back" data-back aria-label="Back">‹</button>
        <div>
          <p class="kicker">Result</p>
          <h1 class="title">No cards in wallet</h1>
        </div>
      </div>
      <p class="empty">Add a sample card in Wallet, then rank again.</p>
      <button type="button" class="primary" data-tab-jump="wallet">Open wallet</button>
    `;
  }
  const best = ranked[0];
  const rest = ranked.slice(1);
  return `
    <div class="screen-head">
      <button type="button" class="back" data-back aria-label="Back">‹</button>
      <div>
        <p class="kicker">Best card · sample ranking</p>
        <h1 class="title">${purchase.merchantName}</h1>
      </div>
    </div>
    <p class="subtitle">${purchase.channel === "online" ? "Online" : "In store"} · ${labelForCategory(
      purchase.category
    )} · ${purchase.amountEntered ? money(purchase.amount) : `Sample amount ${money(purchase.amount)}`}</p>
    <p class="hint" style="margin:8px 0 12px">Ranked by sample HKD bonus value, best card first.</p>
    <button type="button" class="hero" data-card="${best.card.id}" style="background:${best.card.color}; width:100%; text-align:left; border:0; cursor:pointer;">
      <div class="rank">1 · Best in wallet</div>
      <h2>${best.card.issuer} ${best.card.name}</h2>
      <div class="bonus">${best.rankValue}</div>
      <div class="reason">${best.displayBonus} · ${best.reason}</div>
    </button>
    <p class="section-label">Other cards · sample HKD value</p>
    <div class="card-list">
      ${rest
        .map(
          (row, index) => `
            <button type="button" class="rank-row" data-card="${row.card.id}">
              <span class="place">${index + 2}</span>
              <span class="mini-card" style="background:${row.card.color}">${row.card.short}</span>
              <span class="meta">
                <strong>${row.card.issuer} ${row.card.name}</strong>
                <span>${row.reason}</span>
              </span>
              <span class="bonus-amt">${row.rankValue}<small>${row.displayBonus}</small></span>
            </button>
          `
        )
        .join("")}
    </div>
    <p class="note">${SAMPLE_NOTE} Ranking uses a sample HKD value: cashback as-is, miles at HK$0.06, points at HK$0.04.</p>
  `;
}

function renderWallet() {
  const held = state.wallet.map(cardById);
  const available = CARDS.filter((card) => !state.wallet.includes(card.id));
  return `
    <p class="kicker">Your sample wallet</p>
    <h1 class="title">Cards you hold</h1>
    <p class="subtitle">Add or remove cards. Ranking only uses this list.</p>
    <p class="section-label">In wallet</p>
    <div class="stack">
      ${
        held.length
          ? held
              .map(
                (card) => `
                  <div class="wallet-row">
                    <button type="button" class="plain-row" data-card="${card.id}" style="border:0;padding:0;background:transparent;flex:1;display:flex;gap:12px;align-items:center;cursor:pointer;">
                      <span class="mini-card" style="background:${card.color}">${card.short}</span>
                      <span class="meta">
                        <strong>${card.issuer} ${card.name}</strong>
                        <span>${card.network} · •••• ${card.last4}</span>
                      </span>
                    </button>
                    <button type="button" class="danger" data-remove="${card.id}">Remove</button>
                  </div>
                `
              )
              .join("")
          : `<p class="empty">Wallet is empty. Add a sample card below.</p>`
      }
    </div>
    <p class="section-label">Add a sample card</p>
    <div class="stack">
      ${
        available.length
          ? available
              .map(
                (card) => `
                  <div class="wallet-row">
                    <span class="mini-card" style="background:${card.color}">${card.short}</span>
                    <span class="meta">
                      <strong>${card.issuer} ${card.name}</strong>
                      <span>${card.network} · sample product</span>
                    </span>
                    <button type="button" class="ghost" data-add="${card.id}">Add</button>
                  </div>
                `
              )
              .join("")
          : `<p class="empty">Every sample card is already in the wallet.</p>`
      }
    </div>
  `;
}

function renderCard() {
  const card = cardById(state.selectedCardId);
  const inWallet = state.wallet.includes(card.id);
  return `
    <div class="screen-head">
      <button type="button" class="back" data-back aria-label="Back">‹</button>
      <div>
        <p class="kicker">Card detail · sample</p>
        <h1 class="title">${card.issuer}</h1>
      </div>
    </div>
    <div class="plastic" style="background:${card.color}">
      <div class="issuer">${card.issuer} · ${card.network}</div>
      <div class="card-name">${card.name}</div>
      <div class="last4">•••• ${card.last4}</div>
    </div>
    <div class="panel">
      <p class="section-label">Sample bonus categories</p>
      <ul class="rate-list">
        ${card.categories
          .map((row) => `<li><span>${row.label}</span><strong>${row.value}</strong></li>`)
          .join("")}
      </ul>
    </div>
    <p class="note">${card.capNote}</p>
    <p class="note">${SAMPLE_NOTE}</p>
    <button type="button" class="primary" data-${inWallet ? "remove" : "add"}="${card.id}">
      ${inWallet ? "Remove from wallet" : "Add to wallet"}
    </button>
  `;
}

function escapeAttr(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;");
}

function render() {
  const app = document.getElementById("app");
  const screens = {
    home: renderHome,
    purchase: renderPurchase,
    result: renderResult,
    wallet: renderWallet,
    card: renderCard,
  };
  app.innerHTML = screens[state.screen]();
  const walletActive = state.tab === "wallet" || state.screen === "wallet";
  document.getElementById("tab-home").classList.toggle("active", !walletActive);
  document.getElementById("tab-wallet").classList.toggle("active", walletActive);
  bind();
}

function bind() {
  document.querySelectorAll("[data-merchant]").forEach((el) => {
    el.addEventListener("click", () => openMerchant(el.dataset.merchant));
  });
  document.querySelectorAll("[data-back]").forEach((el) => {
    el.addEventListener("click", back);
  });
  document.querySelectorAll("[data-channel]").forEach((el) => {
    el.addEventListener("click", () => {
      state.channel = el.dataset.channel;
      render();
    });
  });
  document.querySelectorAll("[data-category]").forEach((el) => {
    el.addEventListener("click", () => {
      state.category = el.dataset.category;
      render();
    });
  });
  document.querySelectorAll("[data-card]").forEach((el) => {
    el.addEventListener("click", () => go("card", { selectedCardId: el.dataset.card }));
  });
  document.querySelectorAll("[data-add]").forEach((el) => {
    el.addEventListener("click", (event) => {
      event.stopPropagation();
      const id = el.dataset.add;
      if (!state.wallet.includes(id)) {
        state.wallet.push(id);
        state.wallet = CARDS.map((card) => card.id).filter((cardId) => state.wallet.includes(cardId));
      }
      saveWallet();
      render();
    });
  });
  document.querySelectorAll("[data-remove]").forEach((el) => {
    el.addEventListener("click", (event) => {
      event.stopPropagation();
      state.wallet = state.wallet.filter((id) => id !== el.dataset.remove);
      saveWallet();
      render();
    });
  });
  document.querySelectorAll("[data-tab-jump]").forEach((el) => {
    el.addEventListener("click", () => {
      state.history = [];
      state.screen = el.dataset.tabJump;
      state.tab = el.dataset.tabJump;
      render();
    });
  });

  const search = document.getElementById("merchant-search");
  if (search) {
    search.addEventListener("input", () => {
      state.query = search.value;
      const cursor = search.selectionStart;
      render();
      const next = document.getElementById("merchant-search");
      next.focus();
      next.setSelectionRange(cursor, cursor);
    });
  }

  const amount = document.getElementById("amount-input");
  if (amount) {
    amount.addEventListener("input", () => {
      state.amount = amount.value;
    });
  }

  const seeBest = document.getElementById("see-best");
  if (seeBest) {
    seeBest.addEventListener("click", () => go("result"));
  }
}

document.getElementById("tab-home").addEventListener("click", () => {
  state.history = [];
  state.screen = "home";
  state.tab = "home";
  render();
});

document.getElementById("tab-wallet").addEventListener("click", () => {
  state.history = [];
  state.screen = "wallet";
  state.tab = "wallet";
  render();
});

render();
