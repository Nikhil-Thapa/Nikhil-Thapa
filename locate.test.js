const assert = require("assert");
const R = require("./rank.js");
const L = require("./locate.js");

const uniqlo = R.SHOPS.find((s) => s.id === "uniqlo");
const match = L.nearestStore(uniqlo.lat, uniqlo.lng, R.SHOPS);
assert.ok(match);
assert.equal(match.shop.id, "uniqlo");
assert.ok(match.meters < 1);

const nearby = L.nearestStore(uniqlo.lat + 0.0004, uniqlo.lng, R.SHOPS);
assert.ok(nearby);
assert.equal(nearby.shop.id, "uniqlo");
assert.ok(nearby.meters < L.MATCH_RADIUS_M);

const far = L.nearestStore(22.2540, 113.8630, R.SHOPS);
assert.equal(far, null);

const onlineOnly = L.nearestStore(22.3193, 114.1694, R.SHOPS.filter((s) => s.channel === "online"));
assert.equal(onlineOnly, null);

assert.equal(L.nearestStore("bad", 114.18, R.SHOPS), null);
assert.ok(R.SHOPS.some((s) => s.id === "hktvmall" && s.channel === "online" && s.lat == null));

console.log("locate tests passed");
