// Port of ClusterRules.kt from the Android app.
export const HISTORY_CAP = 120;
const style = (id, label, tagline, accent) => ({ id, label, tagline, accent });
export const STYLES = [
  style('HYPER', 'Hyper', 'Segmented HUD', '#2DD4FF'), style('SPORT', 'Sport', 'Analog chrono', '#FF4B2B'),
  style('MINIMAL', 'Minimal', 'EV clean', '#E6EAF2'), style('RACING', 'Racing', 'Rev-light bar', '#C6FF00'),
  style('RETRO', 'Retro VFD', 'Phosphor glow', '#3CFFC8'), style('NEON', 'Neon', 'Synthwave', '#FF2DBE'),
];
export const clusterStyleOf = (id, fallback = STYLES[0]) => STYLES.find(s => s.id === id) ?? fallback;
const rect = (l, t, r, b) => ({ l, t, r, b });
export function clusterLayout(w, h, inCar) {
  const u = Math.min(w / 1912, h / 875), side = Math.min(0.84 * h, 0.40 * w);
  return {
    u,
    dial: rect(w / 2 - side / 2, h * 0.49 - side / 2, w / 2 + side / 2, h * 0.49 + side / 2),
    left: rect(0.07 * w, 0.27 * h, 0.28 * w, 0.62 * h),
    right: rect(0.715 * w, 0.27 * h, 0.92 * w, 0.62 * h),
    graph: 14 * u >= 9 ? rect(0.07 * w, 0.64 * h, 0.28 * w, 0.90 * h) : null,
    compass: rect(0.715 * w, 0.66 * h, 0.92 * w, 0.86 * h),
    toolbar: inCar ? null : rect(0.30 * w, 0.855 * h, 0.70 * w, 0.95 * h),
    header: rect(0.03 * w, 0.035 * h, 0.97 * w, 0.095 * h),
  };
}
export const signalBars = age => age == null || age > 10000 ? 0 : age > 3000 ? 1 : 3;
export function driveTime(ms) {
  const m = Math.floor(Math.max(0, ms) / 60000);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}
export function compassMarks(bearing) {
  if (!Number.isFinite(bearing)) return [];
  const b = ((bearing % 360) + 360) % 360, base = Math.round(b / 30) * 30, names = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
  return [-2, -1, 0, 1, 2].map(d => {
    const deg = base + 30 * d, name = ((deg % 360) + 360) % 360;
    return { offsetDeg: Math.round(deg - b), label: names[name] ?? String(name) };
  }).filter(m => Math.abs(m.offsetDeg) <= 60);
}
const clamp = v => Math.min(1, Math.max(0, v));
export function graphPoints(history, maxKmh) {
  if (history.length < 2 || !(maxKmh > 0)) return [];
  const recent = history.slice(-HISTORY_CAP), n = recent.length;
  return recent.map((v, i) => [clamp((HISTORY_CAP - n + i) / (HISTORY_CAP - 1)), v == null ? null : clamp(v / maxKmh)]);
}
export const pageSlots = tilePages => tilePages + 1;
export const statLabel = (v, decimals) => Number.isFinite(v) ? v.toFixed(Math.max(0, decimals)) : '--';
export const demoSpeed = ms => {
  const t = ((ms % 12000) + 12000) % 12000;
  return (t <= 6000 ? t / 6000 : (12000 - t) / 6000) * 180;
};
/** Night mode keeps the accent colour at about 55% opacity. */
export const dimAlpha = night => night ? 0x8c / 255 : 1;
export const speedText = v => Number.isFinite(v) ? String(Math.round(Math.max(0, v))) : '--';
export const liveLabel = (bars, demo) => demo ? 'DEMO' : bars > 0 ? 'LIVE' : 'NO SIGNAL';
export const pressScale = ms => ms < 0 || ms >= 300 ? 1 : 1 + 0.18 * Math.sin(Math.PI * ms / 300);
export const dockRise = ms => 1 - (1 - clamp(ms / 450)) ** 3;
