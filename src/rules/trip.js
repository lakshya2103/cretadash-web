// Port of TripMath.kt.
export const TRIP_IDLE_MS = 5 * 60000;
export const TRIP_MIN_KM = 0.3;
/** A trip starts above 8 km/h and ends after 5 minutes without movement. */
export class TripRecorder {
  constructor(active = null) { this.active = active; }
  add(time, kmh, km) {
    const finished = this.expire(time), t = this.active;
    if (!t) { if (kmh > 8) this.active = { start: time, lastMove: time, km: 0, movingMs: 0, maxKmh: kmh }; }
    else if (kmh > 3) {
      const gap = Math.min(5000, Math.max(0, time - t.lastMove));
      this.active = { ...t, lastMove: time, km: t.km + km, movingMs: t.movingMs + gap, maxKmh: Math.max(t.maxKmh, kmh) };
    }
    return finished;
  }
  expire(time) { return this.active && time - this.active.lastMove > TRIP_IDLE_MS ? this.finish() : null; }
  finish() { const t = this.active; this.active = null; return t && t.km >= TRIP_MIN_KM ? t : null; }
}
export const isDueSoon = (daysLeft, kmLeft) => (daysLeft != null && daysLeft <= 7) || (kmLeft != null && kmLeft <= 500);
/** Text that a spreadsheet could run as a formula is prefixed with an apostrophe. */
export const csvLine = (...values) => values.map(v => {
  let s = String(v);
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[,"\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}).join(',');
