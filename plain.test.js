const assert = require("assert");
const R = require("./rank.js");
const P = require("./plain.js");

function buy(merchant, category, channel, amount) {
  return { merchant, category, channel, amount };
}

const purchase = buy("uniqlo", "clothes", "instore", 500);
const ranked = R.rankWallet(R.DEFAULT_WALLET, purchase, "2026-12-20");
assert.equal(P.bonusLine(ranked.best), "You get $40 +FUN");
assert.equal(P.reasonLine(ranked.best, purchase), "8% at UNIQLO, in store or online");
assert.equal(P.betterThanNext(ranked.best, ranked.rankable[1]), "HK$30 more than the next card");
assert.equal(P.bonusLine(ranked.rankable[1]), "You get 3,000 points (about HK$10)");

const dual = ranked.conflicts.find((c) => c.card.id === "icbc-dual");
assert.equal(P.bonusLine(dual), "You get HK$2 or HK$2.50 back");
assert.equal(P.conflictNote(dual), "Two official figures conflict. You should choose.");

const smart = ranked.conflicts.find((c) => c.card.id === "sc-smart");
assert.equal(P.bonusLine(smart), "You get HK$0 to HK$6 back");

const miles = R.rankCard("sc-cathay", purchase, "2026-12-20");
miles.card = R.CARDS.find((c) => c.id === "sc-cathay");
assert.ok(P.bonusLine(miles).indexOf("Asia Miles") !== -1);
assert.equal(P.milesNote(miles), "Asia Miles are not converted to cash.");
assert.equal(miles.hkd, null);

console.log("plain tests passed");
