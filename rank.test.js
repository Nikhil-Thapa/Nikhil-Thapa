const assert = require("assert");
const R = require("./rank.js");

function buy(merchant, category, channel, amount) {
  return { merchant, category, channel, amount };
}

const uniqlo = R.rankWallet(R.DEFAULT_WALLET, buy("uniqlo", "clothes", "instore", 500), "2026-12-20");
assert.equal(uniqlo.best.card.id, "hase-mmpower");
assert.equal(uniqlo.best.hkd, 40);
assert.ok(uniqlo.conflicts.some((c) => c.card.id === "icbc-dual"));
assert.ok(uniqlo.conflicts.some((c) => c.card.id === "sc-smart"));

const hktv = R.rankWallet(R.DEFAULT_WALLET, buy("hktvmall", "online", "online", 500), "2026-12-20");
assert.equal(hktv.best.card.id, "citic-motion");
assert.equal(Math.round(hktv.best.hkd * 100) / 100, 30);

const mcl = R.rankCard("hase-mmpower", buy("mcl", "tickets", "instore", 800), "2026-12-20");
assert.equal(mcl.hkd, 64);

const park = R.rankCard("sc-smart", buy("parknshop", "groceries", "instore", 500), "2026-12-20");
assert.equal(park.conflict, true);
assert.equal(park.hkdHigh, 25);

const stale = R.rankCard("hsbc-red", buy("hktvmall", "online", "online", 500), "2027-01-01");
assert.equal(stale.hkd, 2);

const chill = R.rankCard("boc-chill", buy("uniqlo", "clothes", "instore", 500), "2026-12-20");
assert.equal(chill.hkd, 2);

console.log("rank tests passed");
