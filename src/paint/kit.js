import { DOT_GLYPHS, canDot, dotColumns, dotPitch } from '../rules/glow.js';
export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const rgba = (hex, a = 1) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
export const mix = (a, b, t) => {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  return '#' + [16, 8, 0].map(s => Math.round(((x >> s) & 255) + (((y >> s) & 255) - ((x >> s) & 255)) * t).toString(16).padStart(2, '0')).join('');
};
const font = (size, weight) => `${weight} ${size}px ${FONT}`;
export function measure(c, s, size, weight = 400) { c.font = font(size, weight); return c.measureText(s).width; }
export function text(c, s, x, y, size, color, { weight = 400, align = 'left', maxWidth = 0 } = {}) {
  c.font = font(size, weight); c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic';
  let shown = s;
  if (maxWidth > 0) {
    const head = s.slice(0, 400);  // no tile is wide enough for more
    if (head !== s || c.measureText(head).width > maxWidth) {
      let low = 1, high = head.length;
      while (low < high) { const mid = Math.ceil((low + high) / 2); if (c.measureText(head.slice(0, mid) + '…').width <= maxWidth) low = mid; else high = mid - 1; }
      shown = head.slice(0, low) + '…';
    }
  }
  c.fillText(shown, x, y);
}
/** Draws the history line, lifting the pen over seconds with no reading. */
export function trace(c, points, px, py) {
  c.beginPath(); let pen = false;
  for (const [x, y] of points) { if (y === null) { pen = false; continue; } c[pen ? 'lineTo' : 'moveTo'](px(x), py(y)); pen = true; }
  c.stroke();
}
export function box(c, l, t, r, b, radius, { fill, stroke, width = 1 } = {}) {
  c.beginPath();
  if (c.roundRect) c.roundRect(l, t, r - l, b - t, Math.max(0, radius));
  else { // iOS before 16
    const q = Math.max(0, Math.min(radius, (r - l) / 2, (b - t) / 2));
    c.moveTo(l + q, t); c.arcTo(r, t, r, b, q); c.arcTo(r, b, l, b, q); c.arcTo(l, b, l, t, q); c.arcTo(l, t, r, t, q); c.closePath();
  }
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
export function line(c, x1, y1, x2, y2, color, width, cap = 'butt') {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = color; c.lineWidth = width; c.lineCap = cap; c.stroke(); c.lineCap = 'butt';
}
export function circle(c, x, y, r, { fill, stroke, width = 1 } = {}) {
  c.beginPath(); c.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
/** Angles in degrees, clockwise from 3 o'clock, as on Android. */
export function arc(c, x, y, r, start, sweep, color, width, cap = 'butt') {
  if (sweep <= 0) return;
  c.beginPath(); c.arc(x, y, Math.max(0, r), start * Math.PI / 180, (start + sweep) * Math.PI / 180);
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = cap; c.stroke(); c.lineCap = 'butt';
}
/** Dotted digits centred on x, top edge at y. */
export function dotDigits(c, value, x, y, wanted, room, color) {
  if (!canDot(value)) return text(c, value, x, y + 7 * wanted, 9 * wanted, color, { weight: 300, align: 'center' });
  const step = dotPitch(value, wanted, room), top = y + 3.5 * (wanted - step);
  let left = x - dotColumns(value) * step / 2;
  for (const ch of value) {
    const rows = DOT_GLYPHS[ch];
    rows.forEach((dots, row) => [...dots].forEach((d, col) => { if (d === '1') circle(c, left + (col + .5) * step, top + (row + .5) * step, step * .42, { fill: color }); }));
    left += (rows[0].length + 1) * step;
  }
}
