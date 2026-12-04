// Tile pages: Glow and Classic tiles on a 4 x 2 grid. Returns tap targets.
import { pack, TYPES, THEMES } from '../rules/tiles.js';
import { HUES, canDot } from '../rules/glow.js';
import { statLabel, speedText, driveTime, graphPoints, compassMarks } from '../rules/cluster.js';
import { rgba, text, measure, box, line, circle, arc, dotDigits } from './kit.js';
import { drawDial } from './dials.js';
const WHITE = '#F0F4FA', SOFT = '#A7B0C2', AMBER = '#F59E0B';
const money = v => `₹${Math.round(v).toLocaleString('en-IN')}`;
const point = h => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round((((h % 360) + 360) % 360) / 45) % 8];

function background(c, w, h, theme, backdrop) {
  c.fillStyle = theme.base; c.fillRect(0, 0, w, h);
  const radial = (x, y, a) => { const g = c.createRadialGradient(x, y, 0, x, y, Math.max(w, h) * .7); g.addColorStop(0, rgba(theme.primary, a)); g.addColorStop(1, rgba(theme.primary, 0)); c.fillStyle = g; c.fillRect(0, 0, w, h); };
  if (backdrop === 'SOLID') return;
  if (backdrop === 'GRADIENT') { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, rgba(theme.primary, .22)); g.addColorStop(1, rgba(theme.primary, 0)); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  else if (backdrop === 'CARBON') { c.fillStyle = 'rgba(255,255,255,.035)'; for (let y = 0; y < h; y += 8) for (let x = (y / 8 % 2) * 8; x < w; x += 16) c.fillRect(x, y, 8, 8); }
  else if (backdrop === 'GRID') { const hz = h * .62, col = rgba(theme.primary, .22); for (let i = -10; i <= 10; i++) line(c, w / 2, hz, w / 2 + i * w * .16, h, col, 1); for (let y = hz, s = 6; y < h; y += s, s *= 1.4) line(c, 0, y, w, y, col, 1); }
  else if (backdrop === 'STARS') { for (let i = 0; i < 110; i++) circle(c, (i * 7919 % 997) / 997 * w, (i * 6151 % 983) / 983 * h, 1 + i % 3 * .4, { fill: `rgba(255,255,255,${.2 + i % 5 * .08})` }); }
  else { radial(w * .2, h * .1, .16); radial(w * .85, h * .95, .10); }
}

/** Large value, dotted in the Glow style, with a unit line under it. */
function value(c, o, shown, under, color = WHITE) {
  const { x, y, w, h, k } = o, cx = x + w / 2, size = Math.min(h * .34, w * .34), cy = y + h * .54;
  if (o.glow && canDot(shown)) { const pitch = size / 7; dotDigits(c, shown, cx, cy - size / 2, pitch, w * .82, color); }
  else text(c, shown, cx, cy + size * .38, fit(c, shown, size * 1.15, w * .86, 600), color, { weight: 600, align: 'center' });
  if (under) text(c, under, cx, y + h - 16 * k, 21 * k, SOFT, { align: 'center', maxWidth: w - 20 * k });
}
const fit = (c, s, size, room, weight) => Math.min(size, size * room / Math.max(1, measure(c, s, size, weight)));
function lines(c, o, rows, empty) {
  const { x, y, w, h, k } = o, left = x + 22 * k, room = w - 44 * k;
  if (!rows.length) return text(c, empty, x + w / 2, y + h * .58, 22 * k, SOFT, { align: 'center', maxWidth: room });
  const step = Math.min(58 * k, (h - 66 * k) / rows.length);
  rows.forEach(([main, extra, color], i) => {
    const ly = y + 64 * k + i * step + 14 * k;
    if (extra && step >= 44 * k) { text(c, main, left, ly, 23 * k, WHITE, { maxWidth: room }); text(c, extra, left, ly + 21 * k, 18 * k, color ?? SOFT, { maxWidth: room }); }
    else text(c, extra ? `${main}  ·  ${extra}` : main, left, ly, 21 * k, color ?? WHITE, { maxWidth: room });
  });
}
function spark(c, o, history, max, color) {
  const { x, y, w, h, k } = o, points = graphPoints(history, Math.max(60, max));
  if (!points.length) return;
  c.beginPath(); points.forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](x + 18 * k + px * (w - 36 * k), y + h - 46 * k - py * h * .3));
  c.strokeStyle = rgba(color, .55); c.lineWidth = 3 * k; c.stroke();
}

const DRAW = {
  CLOCK(c, o, d, now) { const m = String(now.getMinutes()).padStart(2, '0'); value(c, o, `${now.getHours() % 12 || 12}:${m}`, now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })); },
  SPEED_DIAL(c, o, d) { const r = Math.max(0, Math.min(o.w * .46, (o.h - 52 * o.k) * .5)); drawDial(c, o.view.style, o.x + o.w / 2, o.y + o.h / 2 + 22 * o.k, r, d.speed, o.view.style.accent); return 'cluster'; },
  SPEED(c, o, d) { spark(c, o, d.history, d.maxKmh, o.accent); value(c, o, speedText(d.speed), `km/h  ·  ${d.source}`); return 'cluster'; },
  TRIP(c, o, d) { value(c, o, statLabel(d.tripKm, 1), `km  ·  moving ${driveTime(d.movingMs)}`); return 'resetTrip'; },
  AVERAGE(c, o, d) { value(c, o, statLabel(d.avgKmh, 0), 'km/h while moving'); },
  MAX(c, o, d) { value(c, o, statLabel(d.maxKmh, 0), 'km/h top speed'); },
  ALTITUDE(c, o, d) { value(c, o, statLabel(d.altitude, 0), d.altitude === null ? 'No altitude from this device' : 'metres above sea level'); },
  COMPASS(c, o, d) {
    if (!Number.isFinite(d.heading)) return value(c, o, '--', 'Move to get a heading');
    const cx = o.x + o.w / 2, cy = o.y + o.h * .55, r = Math.min(o.w, o.h) * .27;
    circle(c, cx, cy, r, { stroke: rgba(o.accent, .6), width: 3 * o.k });
    for (const m of compassMarks(d.heading)) { const a = (m.offsetDeg - 90) * Math.PI / 180; text(c, m.label, cx + Math.cos(a) * (r + 15 * o.k), cy + Math.sin(a) * (r + 15 * o.k) + 6 * o.k, 17 * o.k, SOFT, { align: 'center' }); }
    line(c, cx, cy - r, cx, cy - r + 14 * o.k, o.accent, 4 * o.k);
    text(c, point(d.heading), cx, cy + r * .22, r * .62, WHITE, { weight: 700, align: 'center' });
    text(c, `${Math.round(((d.heading % 360) + 360) % 360)}°`, cx, o.y + o.h - 14 * o.k, 20 * o.k, SOFT, { align: 'center' });
  },
  WEATHER(c, o, d) { const w = d.weather; value(c, o, w ? `${w.temp}°` : '--', w ? `${w.label}  ·  feels ${w.feels}°` : d.demo ? 'Off during demo' : 'Needs location and internet'); },
  ODOMETER(c, o, d) { value(c, o, statLabel(d.odometer, 0), d.odometer === null ? 'Tap to enter a reading' : 'km (estimate)'); return 'garage:odometer'; },
  FUEL(c, o, d) { value(c, o, statLabel(d.economy?.kmPerLitre, 1), d.economy ? `km/l  ·  ₹${d.economy.costPerKm.toFixed(1)}/km` : 'Needs two full-tank fills'); return 'garage:fuel'; },
  SERVICE(c, o, d) { lines(c, o, d.service.map(s => [s.title, s.due, s.soon ? AMBER : undefined]), 'No reminders. Tap to add.'); return 'garage:service'; },
  NOTES(c, o, d) { lines(c, o, d.notes.map(n => [n]), 'No notes. Tap to add.'); return 'garage:notes'; },
  LAST_TRIP(c, o, d) { const t = d.lastTrip; value(c, o, statLabel(t?.km, 1), t ? `km  ·  ${driveTime(t.movingMs)}  ·  max ${Math.round(t.maxKmh)}` : 'No trips recorded yet'); return 'garage:trips'; },
  EXPENSES(c, o, d) { value(c, o, money(d.spend.fuel + d.spend.other), `Fuel ${money(d.spend.fuel)}  ·  other ${money(d.spend.other)}`); return 'garage:expenses'; },
  MAPS(c, o) { value(c, o, 'MAPS', 'Opens Google Maps'); return 'maps'; },
  PHONE(c, o) { value(c, o, 'PHONE', 'Opens the dialler'); return 'phone'; },
};

export function drawTiles(c, w, h, view, data, now) {
  const theme = THEMES[view.theme] ?? THEMES.MIDNIGHT, k = Math.min(w / 1560, h / 720), u = Math.max(k, .45), page = view.pages[view.page];
  background(c, w, h, theme, view.backdrop);
  const hits = [], pad = 24 * k, top = Math.max(64 * k, 40), bottom = Math.max(46 * k, 30), gap = 16 * k;
  const bs = Math.max(20 * k, 11), by = top * .62;
  text(c, page.name, pad, by + bs * .2, bs * 1.35, WHITE, { weight: 700, maxWidth: w * .2 });
  let x = pad + Math.min(measure(c, page.name, bs * 1.35, 700), w * .2) + 16 * u;
  const chip = (label, color) => { const cw = measure(c, label, bs * .75, 700) + bs * 1.4; box(c, x, by - bs * .8, x + cw, by + bs * .55, bs, { stroke: color }); text(c, label, x + cw / 2, by + bs * .12, bs * .75, color, { weight: 700, align: 'center' }); x += cw + 10 * u; };
  chip('PASSENGER USE ONLY', AMBER); if (view.demo) chip('DEMO', theme.primary);
  let right = w - pad;
  for (const [id, label] of [['customise', 'CUSTOMISE'], ['garage', 'GARAGE'], ['night', 'NIGHT'], ['demo', view.demo ? 'STOP DEMO' : 'DEMO']]) {
    const bw = measure(c, label, bs * .8, 700) + bs * 1.3, r = { id, l: right - bw, t: 4, r: right, b: top - 4 };
    box(c, r.l, by - bs, r.r, by + bs * .75, bs, { fill: 'rgba(255,255,255,.08)', stroke: 'rgba(255,255,255,.2)' });
    text(c, label, (r.l + r.r) / 2, by + bs * .16, bs * .8, WHITE, { weight: 700, align: 'center' });
    hits.push(r); right -= bw + 8 * u;
  }
  const cw = (w - pad * 2 - gap * 3) / 4, ch = (h - top - bottom - gap) / 2;
  if (!page.tiles.length) text(c, 'No tiles on this page. Tap CUSTOMISE to add some.', w / 2, h / 2, Math.max(26 * k, 13), SOFT, { align: 'center', maxWidth: w - 40 });
  pack(page.tiles.map(t => t.size)).forEach((cell, i) => {
    if (!cell) return;
    const type = page.tiles[i].type, info = TYPES[type], hue = HUES[info.hue], glow = view.tileStyle === 'GLOW';
    const tx = pad + cell.col * (cw + gap), ty = top + cell.row * (ch + gap);
    const cols = { SMALL: [1, 1], WIDE: [2, 1], LARGE: [2, 2], XL: [3, 2], FULL: [4, 2] }[cell.size];
    const tw = cw * cols[0] + gap * (cols[0] - 1), th = ch * cols[1] + gap * (cols[1] - 1), accent = glow ? hue.accent : theme.primary;
    c.save();
    c.beginPath(); c.roundRect(tx, ty, tw, th, 28 * k); c.clip();
    if (glow) {
      const g = c.createLinearGradient(tx, ty, tx, ty + th); g.addColorStop(0, hue.top); g.addColorStop(1, hue.bottom); c.fillStyle = g; c.fillRect(tx, ty, tw, th);
      const r = c.createRadialGradient(tx + tw / 2, ty + th * 1.12, 0, tx + tw / 2, ty + th * 1.12, Math.max(tw * .7, th)); r.addColorStop(0, rgba(hue.glow, .75)); r.addColorStop(1, rgba(hue.glow, 0)); c.fillStyle = r; c.fillRect(tx, ty, tw, th);
    } else { c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(tx, ty, tw, th); }
    const o = { x: tx, y: ty, w: tw, h: th, k: Math.max(k, Math.min(.5, th / 200)), glow, accent, view };
    circle(c, tx + 24 * o.k, ty + 28 * o.k, 6 * o.k, { fill: accent });
    text(c, info.label, tx + 40 * o.k, ty + 35 * o.k, 21 * o.k, SOFT, { weight: 600, maxWidth: tw - 54 * o.k });
    const action = info.web ? DRAW[type](c, o, data, now) : (value(c, o, '--', 'Only in the phone app'), undefined);
    c.restore();
    box(c, tx, ty, tx + tw, ty + th, 28 * k, { stroke: rgba(accent, .22) });
    if (action) hits.push({ id: action, l: tx, t: ty, r: tx + tw, b: ty + th });
  });
  const slots = view.pages.length + 1, spot = Math.max(30 * u, 26), start = w / 2 - spot * slots / 2, dy = h - bottom / 2;
  for (let i = 0; i < slots; i++) {
    const cx = start + spot * (i + .5), on = i === view.page;
    if (i === slots - 1) arc(c, cx, dy, Math.max(7 * u, 5), 150, 240, SOFT, 2); else circle(c, cx, dy, Math.max(6 * u, 4) * (on ? 1.3 : 1), { fill: on ? theme.primary : 'rgba(255,255,255,.35)' });
    hits.push({ id: `page:${i}`, l: cx - spot / 2, t: h - bottom, r: cx + spot / 2, b: h });
  }
  if (view.night) { c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(0, 0, w, h); }
  return hits;
}
