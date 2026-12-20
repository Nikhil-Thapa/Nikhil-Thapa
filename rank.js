(function (root) {
  const CHECKED = "2026-12-20";
  const TODAY_FALLBACK = "2026-12-20";

  const CARDS = [
    { id: "hsbc-red", name: "HSBC Red Credit Card", issuer: "HSBC", short: "HSBC", network: "Mastercard", last4: "1842", color: "#db0011" },
    { id: "hsbc-vs", name: "HSBC Visa Signature Card", issuer: "HSBC", short: "HSBC", network: "Visa", last4: "5510", color: "#db0011" },
    { id: "hsbc-everymile", name: "HSBC EveryMile Credit Card", issuer: "HSBC", short: "HSBC", network: "Mastercard", last4: "7731", color: "#db0011" },
    { id: "hase-mmpower", name: "Hang Seng MMPOWER World Mastercard", issuer: "Hang Seng", short: "HASE", network: "Mastercard", last4: "2276", color: "#007a53" },
    { id: "hase-enjoy", name: "Hang Seng enJoy Visa Platinum Card", issuer: "Hang Seng", short: "HASE", network: "Visa", last4: "6408", color: "#007a53" },
    { id: "sc-smart", name: "Standard Chartered Smart Credit Card", issuer: "Standard Chartered", short: "SC", network: "Mastercard", last4: "4410", color: "#0473ea" },
    { id: "sc-cathay", name: "Standard Chartered Cathay Mastercard", issuer: "Standard Chartered", short: "SC", network: "Mastercard", last4: "9088", color: "#0473ea" },
    { id: "sc-simply", name: "Standard Chartered Simply Cash Visa Card", issuer: "Standard Chartered", short: "SC", network: "Visa", last4: "3120", color: "#0473ea" },
    { id: "boc-cheers", name: "Bank of China Cheers Visa Signature", issuer: "Bank of China (Hong Kong)", short: "BOC", network: "Visa", last4: "6502", color: "#b01e23" },
    { id: "boc-chill", name: "BOC Chill World Mastercard", issuer: "Bank of China (Hong Kong)", short: "BOC", network: "Mastercard", last4: "1184", color: "#b01e23" },
    { id: "icbc-dual", name: "ICBC Dual Currency Credit Card", issuer: "ICBC Asia", short: "ICBC", network: "UnionPay", last4: "3198", color: "#c4161c", note: "Official Dual Currency card is UnionPay Diamond. The earlier prototype labeled it Visa." },
    { id: "icbc-horoscope", name: "ICBC Horoscope Credit Card – Visa Signature", issuer: "ICBC Asia", short: "ICBC", network: "Visa", last4: "7742", color: "#c4161c" },
    { id: "citic-motion", name: "CITIC Motion Credit Card", issuer: "CITIC / CNCBI", short: "CITIC", network: "Visa", last4: "8824", color: "#e10600" },
    { id: "amex-explorer", name: "American Express Explorer Credit Card", issuer: "American Express", short: "AMEX", network: "American Express", last4: "1005", color: "#016fd0" },
    { id: "amex-blue", name: "American Express Blue Cash Credit Card", issuer: "American Express", short: "AMEX", network: "American Express", last4: "2008", color: "#016fd0" },
    { id: "citi-cash", name: "Citi Cash Back Card", issuer: "Citi", short: "CITI", network: "Visa", last4: "4567", color: "#003b70" },
    { id: "dbs-livefresh", name: "DBS Live Fresh Card", issuer: "DBS", short: "DBS", network: "Visa", last4: "6290", color: "#e87722" },
  ];

  const DEFAULT_WALLET = ["hsbc-red", "hase-mmpower", "sc-smart", "boc-cheers", "icbc-dual", "citic-motion", "amex-explorer"];

  const SHOPS = [
    { id: "uniqlo", name: "UNIQLO", local: "優衣庫", area: "Causeway Bay", category: "clothes", channel: "instore", merchant: "uniqlo", lat: 22.27832, lng: 114.18217 },
    { id: "parknshop", name: "PARKnSHOP", local: "百佳", area: "Taikoo", category: "groceries", channel: "instore", merchant: "parknshop", lat: 22.28735, lng: 114.21705 },
    { id: "mcl", name: "MCL Cinemas", local: "MCL 院線", area: "Festival Walk", category: "tickets", channel: "instore", merchant: "mcl", lat: 22.33715, lng: 114.17455 },
    { id: "hktvmall", name: "HKTVmall", local: "香港電視購物", area: "Online checkout", category: "online", channel: "online", merchant: "hktvmall" },
    { id: "cafe", name: "Cafe de Coral", local: "大家樂", area: "Mong Kok", category: "dining", channel: "instore", merchant: "cafe-de-coral", lat: 22.31935, lng: 114.16945 },
    { id: "wellcome", name: "Wellcome", local: "惠康", area: "Central", category: "groceries", channel: "instore", merchant: "wellcome", lat: 22.28185, lng: 114.15595 },
  ];

  function money(n) {
    return "HK$" + (Math.round(n * 100) / 100).toFixed(2);
  }

  function live(end, today) {
    return !end || today <= end;
  }

  function result(partial) {
    return Object.assign({
      rankable: false,
      hkd: null,
      hkdLow: null,
      hkdHigh: null,
      conflict: false,
      headline: "",
      detail: "",
      conditions: [],
      notes: [],
      reward: "",
    }, partial);
  }

  function cash(amount, rate, reward, detail, conditions, notes) {
    const hkd = amount * rate;
    return result({
      rankable: true,
      hkd,
      headline: money(hkd),
      detail: detail || ((rate * 100).toFixed(2).replace(/\.00$/, "") + "% " + reward),
      conditions: conditions || [],
      notes: notes || [],
      reward,
    });
  }

  function rankCard(cardId, purchase, today) {
    const amount = purchase.amount;
    const online = purchase.channel === "online";
    const merchant = purchase.merchant;
    const category = purchase.category;
    const dining = category === "dining" || category === "food";
    const groceries = category === "groceries";
    const tickets = category === "tickets";

    if (cardId === "hsbc-red") {
      const promo = live("2026-12-31", today);
      if (promo && online) {
        const bonusSpend = Math.min(amount, 10000);
        const hkd = bonusSpend * 0.04 + Math.max(0, amount - 10000) * 0.004;
        return result({
          rankable: true,
          hkd,
          headline: money(hkd),
          detail: "Up to 4% RewardCash on eligible online spend, then 0.4%",
          conditions: ["Online classification depends on Mastercard / acquiring-bank codes."],
          notes: ["Monthly online extra cap is $400 RewardCash, on the first HK$10,000.", "Promotion ends 31 Dec 2026."],
          reward: "RewardCash",
        });
      }
      return cash(amount, 0.004, "RewardCash", "0.4% RewardCash", [], promo ? ["This shop is not on the HSBC Red designated list checked."] : ["The 4% online and 8% designated promotions ended on 31 Dec 2026."]);
    }

    if (cardId === "hsbc-vs") {
      const promo = live("2026-12-31", today);
      if (promo && dining && !online) {
        const hkd = amount * 0.016;
        return result({
          rankable: true,
          hkd,
          headline: money(hkd),
          detail: "Dining: basic 0.4% plus extra 3X, treated as 1.6% RewardCash",
          conditions: ["Dining must code as a Hong Kong restaurant. Cafe de Coral was not named on the checked pages.", "E-wallet payments are excluded."],
          notes: ["Product page maximum of 3.6% includes the 2026 Rewards of Your Choice extra. Registration for 2026 is closed.", "Special reward ends 31 Dec 2026. Extra 3X applies to the first HK$100,000."],
          reward: "RewardCash",
        });
      }
      const notes = [];
      if (merchant === "uniqlo" || merchant === "hktvmall" || merchant === "mcl" || merchant === "parknshop") {
        notes.push("This merchant is on a 2026 Rewards of Your Choice list, but 2026 registration is closed, so that extra is not applied.");
      }
      if (merchant === "wellcome") notes.push("Wellcome was not on the extracted 2026 Home supermarket list.");
      return cash(amount, 0.004, "RewardCash", "0.4% RewardCash", [], notes);
    }

    if (cardId === "hsbc-everymile") {
      const hkd = amount * 0.01;
      return result({
        rankable: true,
        hkd,
        headline: money(hkd),
        detail: "1% RewardCash, published as HKD5 = 1 mile",
        notes: ["None of the sample shops is on the designated everyday list checked.", "$1 RewardCash = 20 miles on this card. Ranking uses the published RewardCash value of HK$1."],
        reward: "RewardCash / miles",
      });
    }

    if (cardId === "hase-mmpower") {
      const promo = live("2026-12-31", today);
      let rate = 0.004;
      let detail = "0.4% +FUN";
      const conditions = [];
      const notes = ["$1 +FUN = HK$1 at designated redemption. Extra MMPOWER +FUN cannot be converted to cash."];
      if (promo && merchant === "uniqlo") {
        rate = 0.08;
        detail = "8% +FUN at Uniqlo, in store or online";
        conditions.push("Register once, and monthly eligible spend must be at least HK$3,000. Otherwise the rate is 0.4%.");
      } else if (promo && merchant === "mcl" && tickets) {
        rate = 0.08;
        detail = "8% +FUN on MCL tickets";
        conditions.push("Register once, and monthly eligible spend must be at least HK$3,000. Tickets only; food and beverage excluded.");
      } else if (promo && online) {
        rate = 0.05;
        detail = "5% +FUN on other online retail";
        conditions.push("Register once, and monthly eligible spend must be at least HK$3,000. Otherwise the rate is 0.4%.");
      }
      if (promo && rate > 0.004) notes.push("Extra reward cap is $500 +FUN per month. Promotion ends 31 Dec 2026.");
      return result({
        rankable: true,
        hkd: amount * rate > 500 && rate > 0.004 ? 500 : amount * rate,
        headline: money(amount * rate > 500 && rate > 0.004 ? 500 : amount * rate),
        detail,
        conditions,
        notes,
        reward: "+FUN",
      });
    }

    if (cardId === "hase-enjoy") {
      let pointsPerDollar = 1;
      let detail = "1 yuu point per HK$1";
      const conditions = ["Card must be linked to yuu."];
      const notes = ["200 yuu points = HK$1.", "The yuu terms file checked is dated 01/2025."];
      if (merchant === "wellcome" && !online) {
        pointsPerDollar = 2;
        detail = "Hang Seng pays 2 yuu points per HK$1 at Wellcome";
        notes.push("A published 3x example includes merchant points if QR, contactless, or membership ID is also used. Ranking uses the bank-paid points only.");
      }
      if (online && merchant === "wellcome") notes.push("Whether Wellcome online earns the named grocery rate was not stated.");
      const points = amount * pointsPerDollar;
      const hkd = points / 200;
      return result({
        rankable: true,
        hkd,
        headline: money(hkd),
        detail: detail + " · " + points + " yuu points",
        conditions,
        notes,
        reward: "yuu points",
      });
    }

    if (cardId === "sc-smart") {
      const promo = live("2027-01-03", today);
      const designated = merchant === "parknshop" || merchant === "hktvmall";
      if (!promo) {
        return result({
          conflict: true,
          headline: "Promotion ended",
          detail: "Smart promotion on the product page ends 3 Jan 2027. Recheck before using a Smart rate.",
          reward: "CashBack",
        });
      }
      const low = 0;
      const mid = designated ? Math.min(amount, 5000) * 0.05 + Math.max(0, amount - 5000) * 0.0056 : amount * 0.0056;
      const high = designated ? Math.min(amount, 5000) * 0.05 + Math.max(0, amount - 5000) * 0.012 : amount * 0.012;
      return result({
        conflict: true,
        hkdLow: low,
        hkdHigh: high,
        headline: money(low) + " to " + money(high),
        detail: designated ? "PARKnSHOP and HKTVmall are designated 5% merchants if the monthly spend tier is met" : "No designated rate for this shop",
        conditions: [
          "Below HK$4,000 monthly eligible spend: no CashBack that month.",
          "HK$4,000 to HK$14,999: basic 0.56%" + (designated ? ", designated 5%" : "") + ".",
          "HK$15,000 or more: basic 1.2%" + (designated ? ", designated 5%" : "") + ".",
        ],
        notes: ["Designated extra is capped at HK$5,000 designated spend per statement cycle.", "CashBack is redeemed on the 360° platform, minimum HK$50.", "Product page promotion runs to 3 Jan 2027. Terms PDF checked is dated 12/2024."],
        reward: "CashBack",
      });
    }

    if (cardId === "sc-cathay") {
      const promo = live("2026-12-31", today);
      const diningRate = promo && dining;
      const miles = diningRate ? amount / 4 : amount / 6;
      return result({
        rankable: false,
        headline: (Math.round(miles * 10) / 10) + " Asia Miles",
        detail: diningRate ? "Dining: HK$4 = 1 Asia Mile" : "Other HKD spend: HK$6 = 1 Asia Mile",
        conditions: diningRate ? ["Dining must post in HKD and code as dining. Cafe de Coral was not named on the checked pages."] : [],
        notes: ["Asia Miles cannot be converted to cash, so this card is not given an HKD rank."],
        reward: "Asia Miles",
      });
    }

    if (cardId === "sc-simply") {
      return cash(amount, 0.015, "CashBack", "1.5% CashBack on HKD retail", ["Application is tied to Premium Banking on the current product page."], ["Rounded down to the nearest cent in the bank terms. This display uses the published 1.5%."]);
    }

    if (cardId === "boc-cheers") {
      const promo = live("2026-12-31", today);
      if (promo && dining && !online) {
        const bonusSpend = Math.min(amount, 7500);
        const points = bonusSpend * 8 + Math.max(0, amount - 7500) * 1;
        const hkd = points / 250;
        return result({
          rankable: true,
          hkd,
          headline: money(hkd),
          detail: "Local dining 8X Gift Points, then 1X · " + points + " points",
          conditions: ["Monthly retail spend of HK$5,000 is required for 8X. Below that, only 1X.", "Dining must be in HKD and code as dining. Cafe de Coral was not named.", "BoC Pay+, AlipayHK, and WeChat Pay HK are excluded."],
          notes: ["250 Gift Points = HK$1 cash rebate.", "Dining cap is the first HK$7,500. Promotion ends 31 Dec 2026."],
          reward: "Gift Points",
        });
      }
      const points = amount;
      return result({
        rankable: true,
        hkd: points / 250,
        headline: money(points / 250),
        detail: "1X Gift Points · " + points + " points",
        notes: ["250 Gift Points = HK$1 cash rebate. No category bonus applies to this purchase."],
        reward: "Gift Points",
      });
    }

    if (cardId === "boc-chill") {
      const promo = live("2026-12-31", today);
      if (promo && online) {
        const hkd = amount * 0.05;
        return result({
          rankable: true,
          hkd,
          headline: money(hkd),
          detail: "5% overseas and online rebate on the World card",
          notes: ["Named Chill merchants could not be read, so no Chill-merchant bonus is applied.", "Extra rebate combined cap is HK$150 per month.", "If this online shop is also a Chill merchant, the terms priority is unclear."],
          reward: "Cash rebate",
        });
      }
      return cash(amount, 0.004, "Gift Points", "0.4% Gift Points", [], ["Named Chill merchants could not be read, so no in-store Chill bonus is applied."]);
    }

    if (cardId === "icbc-dual") {
      const notes = ["Product page: 0.5% cash rebate, or HK$8 = 1 PhoenixMile.", "2026 points terms: 25,000 points = HK$100, which is 0.4% if the card earns 1 point per HK$1.", "Official card is UnionPay Diamond."];
      if (groceries || dining || category === "food") notes.push("Clause 9 caps Hong Kong supermarkets, restaurants, and fast food at 1 point per HK$1.");
      if (tickets || merchant === "mcl") notes.push("Clause 8 excludes cinemas from bonus points. Whether that also removes the product-page cash rebate is not fully reconciled.");
      return result({
        conflict: true,
        hkdLow: amount * 0.004,
        hkdHigh: amount * 0.005,
        headline: money(amount * 0.004) + " or " + money(amount * 0.005),
        detail: "Two published cash figures: 0.4% from the points conversion, and 0.5% from the product page",
        notes,
        reward: "Cash rebate / points",
      });
    }

    if (cardId === "icbc-horoscope") {
      if (groceries || dining || category === "food") {
        return result({
          conflict: true,
          hkdLow: amount * 0.004,
          hkdHigh: amount * 0.015,
          headline: money(amount * 0.004) + " or " + money(amount * 0.015),
          detail: "Product page says 1.5%. Clause 9 may cap this merchant type at 1 point per HK$1.",
          notes: ["Whether clause 9 reduces the published 1.5% cash rebate is unclear."],
          reward: "Cash rebate",
        });
      }
      if (tickets || merchant === "mcl") {
        return result({
          conflict: true,
          headline: "1.5% or excluded",
          detail: "Product page says 1.5% unlimited. Clause 8 excludes cinemas from bonus points.",
          notes: ["Whether the cinema exclusion also removes the 1.5% cash rebate is unclear."],
          reward: "Cash rebate",
        });
      }
      return cash(amount, 0.015, "Cash rebate", "1.5% cash rebate", [], ["Product page describes this Visa Signature rate as unlimited."]);
    }

    if (cardId === "citic-motion") {
      const promo = live("2026-12-31", today);
      const onlineBonus = promo && online && merchant !== "parknshop" && merchant !== "wellcome";
      const diningBonus = promo && dining && !online;
      if (onlineBonus || diningBonus) {
        const extra = Math.min(amount * 0.056, 200);
        const hkd = amount * 0.004 + extra;
        return result({
          rankable: true,
          hkd,
          headline: money(hkd),
          detail: diningBonus ? "6% dining cash rebate" : "6% online cash rebate",
          conditions: ["Monthly eligible retail spend of at least HK$3,800 is required. Otherwise the rate is 0.4%.", diningBonus ? "Dining must code as dining. Bakeries, food courts, and supermarkets are excluded." : "Online supermarkets are excluded."],
          notes: ["Extra reward cap is HK$200 per month.", "WeChat Pay, Alipay, PayMe, and FPS are excluded.", "Promotion ends 31 Dec 2026."],
          reward: "Cash rebate",
        });
      }
      return cash(amount, 0.004, "Cash rebate", "0.4% cash rebate", [], tickets ? ["Tickets are not a published Motion bonus unless the purchase qualifies as online."] : []);
    }

    if (cardId === "amex-explorer") {
      const localLive = live("2026-12-31", today);
      const q4 = today >= "2026-10-01" && today <= "2026-12-31";
      const selected = q4 && (merchant === "parknshop" || merchant === "wellcome");
      const basePoints = amount * 3;
      let bonusPoints = basePoints;
      let detail = "3 Membership Rewards points per HK$1";
      const conditions = [];
      const notes = ["300 points = HK$1 by the published Pay with Points rate.", "18 points = 1 mile as of September 2026. Cash and miles conversions are kept separate."];
      if (localLive) {
        bonusPoints = amount * 6;
        conditions.push("Up to 6 points per HK$1 if Local Spend Bonus is enrolled, on the first HK$15,000 per quarter. Without enrollment, the rate is 3 points.");
        detail = "Up to 6 points per HK$1 with Local Spend Bonus enrollment";
      }
      if (selected && localLive) {
        bonusPoints = amount * 8;
        conditions.push("Q4 selected-merchant 5X needs enrollment. With both enrollments, up to 8 points per HK$1 on the first HK$45,000 per quarter.");
        detail = "Up to 8 points per HK$1 at this Q4 selected merchant, if enrolled";
      }
      if (merchant === "hktvmall") notes.push("HKTVmall is excluded from the 5X selected-merchant offer.");
      const hkd = bonusPoints / 300;
      return result({
        rankable: true,
        hkd,
        headline: money(hkd),
        detail: detail + " · " + bonusPoints + " points",
        conditions,
        notes,
        reward: "Membership Rewards",
      });
    }

    if (cardId === "amex-blue") {
      return cash(amount, 0.012, "Cashback", "1.2% cashback", [], ["Unlimited 1.2% on the product page."]);
    }

    if (cardId === "citi-cash") {
      const rate = dining ? 0.02 : 0.01;
      return cash(amount, rate, "Cash rebate", dining ? "2% local dining" : "1% other local spend", dining ? ["Dining excludes hotel, banquet, department-store, and club dining. Cafe de Coral was not named."] : [], ["Rebate is credited when the balance reaches HK$200."]);
    }

    if (cardId === "dbs-livefresh") {
      const promo = live("2026-12-31", today);
      const categoryHit = (merchant === "uniqlo" && online) || (merchant === "mcl" && tickets);
      if (promo && categoryHit && amount >= 300) {
        return result({
          conflict: true,
          hkdLow: amount * 0.004,
          hkdHigh: amount * 0.004 + Math.min(amount * 0.05, 200),
          headline: money(amount * 0.004) + " or up to " + money(amount * 0.004 + Math.min(amount * 0.05, 200)),
          detail: "Base 0.4%, or extra 5% if the matching Cash Boost category was selected",
          conditions: ["5% needs a selected category, a single net spend of at least HK$300, and InstaRedeem within 45 days.", "Maximum extra reward HK$200 per month."],
          notes: ["Promotion runs to 31 Dec 2026, but the selection list says categories were available until 30 Nov 2026.", merchant === "uniqlo" ? "Fashionista is online fashion only. In-store UNIQLO does not get this rate." : "Entertainment examples include MCL Cinema."],
          reward: "DBS$",
        });
      }
      return cash(amount, 0.004, "DBS$", "0.4% local base rate", [], online ? ["Online foreign-currency spend can earn 1%. This sample checkout is treated as local."] : []);
    }

    return result({ headline: "No rule", detail: "No snapshot rule for this card." });
  }

  function rankWallet(walletIds, purchase, today) {
    const day = today || TODAY_FALLBACK;
    const rows = walletIds.map((id) => {
      const card = CARDS.find((c) => c.id === id);
      return Object.assign({ card }, rankCard(id, purchase, day));
    });
    const rankable = rows.filter((r) => r.rankable && r.hkd != null).sort((a, b) => b.hkd - a.hkd);
    const conflicts = rows.filter((r) => r.conflict);
    const milesOnly = rows.filter((r) => !r.rankable && !r.conflict);
    const best = rankable[0] || null;
    const unsettled = conflicts.some((c) => c.hkdHigh != null && best && c.hkdHigh > best.hkd + 0.001);
    return { checked: CHECKED, today: day, rows, rankable, conflicts, milesOnly, best, unsettled };
  }

  const api = { CARDS, SHOPS, DEFAULT_WALLET, CHECKED, rankCard, rankWallet, money };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.CardRank = api;
})(typeof window !== "undefined" ? window : globalThis);
