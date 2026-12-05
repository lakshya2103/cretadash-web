/** Turns browser position fixes into a reading that goes away when it is stale. */
const FRESH_MS = 3000, MIN_GAP_MS = 800, MAX_GAP_MS = 10000, MAX_KMH = 300, MAX_ACCURACY_M = 100;
export function distanceKm(a, b) {
  const rad = Math.PI / 180, dLat = (b.latitude - a.latitude) * rad, dLon = (b.longitude - a.longitude) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export function createGeo(now = () => performance.now()) {
  let last = null, current = null;
  return {
    accept({ coords: c }) {
      const t = now();
      if (!(c.accuracy <= MAX_ACCURACY_M)) return;
      let kmh = Number.isFinite(c.speed) && c.speed >= 0 ? c.speed * 3.6 : null;
      let moved = true;
      if (kmh == null && last && t - last.t >= MIN_GAP_MS && t - last.t <= MAX_GAP_MS) {
        const km = distanceKm(last.c, c);
        // A shift smaller than the error of either fix may be pure noise, so it measures nothing.
        moved = km * 1000 > Math.max(c.accuracy, last.c.accuracy);
        if (moved) kmh = km / ((t - last.t) / 3600000);
      }
      // Keep the older fix as the anchor until there is enough time and distance to measure from it.
      if (!last || t - last.t > MAX_GAP_MS || (t - last.t >= MIN_GAP_MS && moved)) last = { c, t };
      if (kmh == null || kmh > MAX_KMH) return;
      current = { t, kmh, headingDeg: Number.isFinite(c.heading) ? c.heading : null, altitude: Number.isFinite(c.altitude) ? c.altitude : null, latitude: c.latitude, longitude: c.longitude };
    },
    reading() {
      if (!current || now() - current.t > FRESH_MS) return null;
      const { t, ...rest } = current;
      return { ...rest, ageMs: now() - t };
    },
    clear() { last = current = null; },
  };
}
