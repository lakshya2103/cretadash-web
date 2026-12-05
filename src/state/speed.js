import { HISTORY_CAP } from '../rules/cluster.js';
/** Trip distance, top speed, average moving speed and two minutes of history. */
export class SpeedState {
  constructor(now = () => performance.now()) { this.now = now; this.reset(); }
  reset() { this.tripKm = 0; this.maxKmh = 0; this.movingMs = 0; this.history = []; this.sampledAt = null; }
  /** Call every frame with the current speed or null; at most one sample a second is kept. */
  sample(kmh) {
    if (Number.isFinite(kmh)) this.maxKmh = Math.max(this.maxKmh, kmh);
    const t = this.now();
    if (this.sampledAt != null && t - this.sampledAt < 1000) return;
    const gap = this.sampledAt == null ? 0 : Math.min(t - this.sampledAt, 2000);
    // Seconds with no sample (hidden tab, sleep) stay empty on the graph.
    const missed = this.sampledAt == null ? 0 : Math.min(HISTORY_CAP, Math.max(0, Math.round((t - this.sampledAt) / 1000) - 1));
    this.sampledAt = t;
    const known = Number.isFinite(kmh);
    if (known && kmh > 0) { this.movingMs += gap; this.tripKm += kmh * gap / 3600000; }
    this.history.push(...Array(missed).fill(null), known ? kmh : null);
    if (this.history.length > HISTORY_CAP) this.history.splice(0, this.history.length - HISTORY_CAP);
  }
  avgKmh() { return this.movingMs < 1000 ? 0 : this.tripKm / (this.movingMs / 3600000); }
}
/** One state for real driving and a fresh one for each demo run, so they never mix. */
export function pickState(now) {
  const real = new SpeedState(now); let demo = null;
  const pick = isDemo => { if (!isDemo) { demo = null; return real; } return demo ??= new SpeedState(now); };
  pick.real = real;  // keeps recording while a demo is shown
  return pick;
}
