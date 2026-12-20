(function (root) {
  const MATCH_RADIUS_M = 150;

  function toRad(deg) {
    return deg * Math.PI / 180;
  }

  function distanceMeters(a, b) {
    const earth = 6371000;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const lat1 = toRad(a.lat);
    const lat2 = toRad(b.lat);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
    return 2 * earth * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function inStoreShops(shops) {
    return (shops || []).filter((s) => s.channel !== "online" && typeof s.lat === "number" && typeof s.lng === "number");
  }

  function nearestStore(lat, lng, shops, radiusM) {
    const here = { lat: Number(lat), lng: Number(lng) };
    if (!Number.isFinite(here.lat) || !Number.isFinite(here.lng)) return null;
    const limit = radiusM == null ? MATCH_RADIUS_M : radiusM;
    let best = null;
    inStoreShops(shops).forEach((shop) => {
      const meters = distanceMeters(here, shop);
      if (!best || meters < best.meters) best = { shop, meters };
    });
    if (!best || best.meters > limit) return null;
    return best;
  }

  const api = { MATCH_RADIUS_M, distanceMeters, nearestStore, inStoreShops };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.StoreLocate = api;
})(typeof window !== "undefined" ? window : globalThis);
