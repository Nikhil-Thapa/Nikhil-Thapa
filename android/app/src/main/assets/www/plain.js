(function (root) {
  function moneyPlain(n) {
    const v = Math.round(Number(n) * 100) / 100;
    if (!Number.isFinite(v)) return "HK$0";
    return "HK$" + (Math.abs(v - Math.round(v)) < 0.001 ? String(Math.round(v)) : v.toFixed(2));
  }

  function pointsFromHkd(hkd, perDollar) {
    return Math.round(Number(hkd) * perDollar);
  }

  function bonusLine(row) {
    if (!row) return "";
    if (row.conflict) {
      if (row.hkdLow != null && row.hkdHigh != null) {
        const joiner = row.card && row.card.id === "sc-smart" ? " to " : " or ";
        return "You get " + moneyPlain(row.hkdLow) + joiner + moneyPlain(row.hkdHigh) + " back";
      }
      return "You get " + row.headline;
    }
    if (row.reward === "Asia Miles") return "You get " + row.headline;
    if (row.reward === "Membership Rewards" && row.hkd != null) {
      return "You get " + pointsFromHkd(row.hkd, 300).toLocaleString("en-HK") + " points (about " + moneyPlain(row.hkd) + ")";
    }
    if (row.reward === "yuu points" && row.hkd != null) {
      return "You get " + pointsFromHkd(row.hkd, 200).toLocaleString("en-HK") + " yuu points (about " + moneyPlain(row.hkd) + ")";
    }
    if (row.reward === "Gift Points" && row.hkd != null) {
      return "You get " + pointsFromHkd(row.hkd, 250).toLocaleString("en-HK") + " Gift Points (about " + moneyPlain(row.hkd) + ")";
    }
    if (row.reward === "+FUN" && row.hkd != null) {
      return "You get $" + (Math.round(row.hkd * 100) / 100) + " +FUN";
    }
    if (row.hkd != null) return "You get " + moneyPlain(row.hkd) + " back";
    return row.headline || "";
  }

  function reasonLine(row, purchase) {
    if (!row || !row.card) return "";
    const id = row.card.id;
    const merchant = purchase && purchase.merchant;
    const online = purchase && purchase.channel === "online";
    const category = purchase && purchase.category;
    const dining = category === "dining" || category === "food";
    const tickets = category === "tickets";

    if (id === "hase-mmpower") {
      if (merchant === "uniqlo") return "8% at UNIQLO, in store or online";
      if (merchant === "mcl" && tickets) return "8% on MCL tickets";
      if (online) return "5% on other online shopping";
      return "0.4% on this purchase";
    }
    if (id === "amex-explorer") {
      if (merchant === "parknshop" || merchant === "wellcome") return "Up to 8 points per HK$1 at this supermarket, if enrolled";
      return "Up to 6 points per HK$1 if Local Spend Bonus is enrolled";
    }
    if (id === "hsbc-red") {
      if (online) return "Up to 4% back on online spending, then 0.4%";
      return "0.4% back. This shop is not on the HSBC Red extra list";
    }
    if (id === "hsbc-vs") {
      if (dining && !online) return "1.6% back on Hong Kong dining";
      return "0.4% back on this purchase";
    }
    if (id === "hsbc-everymile") return "1% RewardCash, which this card values at HK$1 each";
    if (id === "hase-enjoy") {
      if (merchant === "wellcome" && !online) return "2 yuu points per HK$1 at Wellcome";
      return "1 yuu point per HK$1";
    }
    if (id === "sc-smart") {
      if (merchant === "parknshop" || merchant === "hktvmall") return "This shop can earn 5% if your monthly spend tier is met";
      return "Cash back depends on how much you spend this month";
    }
    if (id === "sc-cathay") {
      if (dining) return "Dining earns 1 Asia Mile per HK$4";
      return "This purchase earns 1 Asia Mile per HK$6";
    }
    if (id === "sc-simply") return "1.5% cash back on Hong Kong dollar spending";
    if (id === "boc-cheers") {
      if (dining && !online) return "8 times Gift Points on local dining, if the monthly minimum is met";
      return "1 Gift Point per HK$1";
    }
    if (id === "boc-chill") {
      if (online) return "5% back on online spending";
      return "0.4% back. Named Chill shop bonuses are not applied";
    }
    if (id === "icbc-dual") return "The product page says 0.5%. The 2026 points terms work out to 0.4%";
    if (id === "icbc-horoscope") {
      if (category === "groceries" || dining) return "The product page says 1.5%. Another ICBC rule may cap this shop type lower";
      if (tickets || merchant === "mcl") return "The product page says 1.5%. Another ICBC rule may exclude cinemas";
      return "1.5% cash back";
    }
    if (id === "citic-motion") {
      if (online && merchant !== "parknshop" && merchant !== "wellcome") return "6% back on online shopping, if the monthly minimum is met";
      if (dining && !online) return "6% back on dining, if the monthly minimum is met";
      return "0.4% back on this purchase";
    }
    if (id === "amex-blue") return "1.2% cash back";
    if (id === "citi-cash") return dining ? "2% back on local dining" : "1% back on other local spending";
    if (id === "dbs-livefresh") {
      if ((merchant === "uniqlo" && online) || (merchant === "mcl" && tickets)) {
        return "0.4% back, or extra 5% if the matching bonus category was selected";
      }
      return "0.4% back on local spending";
    }
    return row.detail || "";
  }

  function conflictNote(row) {
    if (!row || !row.conflict) return "";
    return "Two official figures conflict. You should choose.";
  }

  function betterThanNext(best, next) {
    if (!best || best.hkd == null) return "";
    if (!next || next.hkd == null) return "No other card in this wallet has a single cash figure to compare.";
    const gap = best.hkd - next.hkd;
    if (gap <= 0.001) return "This matches the next card's cash figure.";
    return moneyPlain(gap) + " more than the next card";
  }

  function milesNote(row) {
    if (row && row.reward === "Asia Miles") return "Asia Miles are not converted to cash.";
    if (row && row.reward === "+FUN") return "+FUN is worth HK$1 at designated redemption. Extra MMPOWER +FUN cannot be turned into cash.";
    return "";
  }

  const api = { moneyPlain, bonusLine, reasonLine, conflictNote, betterThanNext, milesNote };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PlainBonus = api;
})(typeof window !== "undefined" ? window : globalThis);
