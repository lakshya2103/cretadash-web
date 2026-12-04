// The Cluster page, ported from ClusterPaint.kt. Draws from a plain view object and returns tap targets.
import { STYLES, clusterLayout, signalBars, driveTime, compassMarks, graphPoints, statLabel, liveLabel, dimAlpha, pressScale, dockRise } from '../rules/cluster.js';
import { rgba, text, measure, box, line, circle, arc } from './kit.js';
import { drawDial } from './dials.js';
const WHITE = '#F0F4FA', SOFT = '#96A0B4', AMBER = '#F59E0B';
const sized = (base, u, min) => Math.max(base * u, min);
const bold = { weight: 700 };

export function drawCluster(c, w, h, v) {
  const l = clusterLayout(w, h, false), u = l.u, style = v.style, acc = rgba(style.accent, dimAlpha(v.night));
  const solid = style.accent;
  background(c, w, h, solid, v.night);
  header(c, l, v, acc, w);
  stat(c, 'TRIP A', statLabel(v.tripKm, 1), 'KM', l.left, 0, true, acc, u);
  stat(c, 'TOP SPEED', statLabel(v.maxKmh, 0), 'KM/H', l.left, 1, true, acc, u);
  stat(c, 'AVG MOVING', statLabel(v.avgKmh, 0), 'KM/H', l.left, 2, true, acc, u);
  stat(c, 'DRIVE TIME', driveTime(v.movingMs), 'H', l.right, 0, false, acc, u);
  const hh = v.now.getHours(), day = v.now.toLocaleDateString('en-GB', { weekday: 'short' }).toUpperCase();
  stat(c, `TIME  ·  ${v.now.getDate()} ${day}`, `${hh % 12 || 12}:${String(v.now.getMinutes()).padStart(2, '0')}`, hh < 12 ? 'AM' : 'PM', l.right, 1, false, acc, u);
  stat(c, 'SPEED ALERT', 'OFF', '', l.right, 2, false, acc, u);
  if (l.graph) graph(c, l.graph, v, acc, u);
  compass(c, l.compass, v.heading, acc, u);
  const d = l.dial;
  c.save(); c.globalAlpha = v.night ? .85 : 1; drawDial(c, style, (d.l + d.r) / 2, (d.t + d.b) / 2, (d.r - d.l) / 2, v.speed, solid); c.restore();
  if (v.message) notice(c, v.message, w, h, u);
  return v.pickerOpen ? picker(c, l, w, h, v) : toolbar(c, l.toolbar, v, acc, u);
}

function notice(c, message, w, h, u) {
  const s = sized(17, u, 11), y = h * .815, half = Math.min(w * .94, measure(c, message, s) + 3 * s) / 2;
  box(c, w / 2 - half, y - s * 1.35, w / 2 + half, y + s * .65, s, { fill: 'rgba(8,11,18,.94)', stroke: AMBER });
  text(c, message, w / 2, y, s, AMBER, { align: 'center', maxWidth: half * 2 - s });
}

function background(c, w, h, accent, night) {
  c.fillStyle = '#05070D'; c.fillRect(0, 0, w, h);
  const g = c.createRadialGradient(w / 2, h * .5, 0, w / 2, h * .5, Math.max(w, h) * .6);
  g.addColorStop(0, rgba(accent, night ? .06 : .13)); g.addColorStop(1, rgba(accent, 0));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
}

function header(c, l, v, acc, w) {
  const u = l.u, s = sized(15, u, 10), y = l.header.b - .3 * (l.header.b - l.header.t);
  const bars = signalBars(v.ageMs), label = liveLabel(bars, v.demo), small = s * .8;
  const liveW = Math.max(.072 * w, measure(c, label, small, 700) + 20 * u + 8);
  const liveLeft = l.header.r - liveW, top = y - s * 1.05, bottom = y + s * .5, radius = (bottom - top) / 2;
  let x = l.header.l;
  text(c, 'GPS CLUSTER', x, y, s, WHITE, bold); x += measure(c, 'GPS CLUSTER', s, 700) + 22 * u + 4;
  const name = v.style.label.toUpperCase();
  text(c, name, x, y, s, acc, bold); x += measure(c, name, s, 700) + 18 * u + 4;
  const chipW = measure(c, 'PASSENGER USE ONLY', small, 700) + 26 * u + 6;
  box(c, x, top, x + chipW, bottom, radius, { stroke: AMBER, width: Math.max(1, 1.4 * u) });
  text(c, 'PASSENGER USE ONLY', x + chipW / 2, y - s * .08, small, AMBER, { weight: 700, align: 'center' });
  box(c, liveLeft, top, l.header.r, bottom, radius, { stroke: acc, width: Math.max(1, 1.4 * u) });
  text(c, label, liveLeft + liveW / 2, y - s * .08, small, acc, { weight: 700, align: 'center' });
  for (let i = 0; i < 4; i++) {
    const bh = (4 + i * 4) * u * 1.4, bx = liveLeft - (4 - i) * 7 * u - 10 * u;
    c.fillStyle = i < bars ? acc : 'rgba(255,255,255,.27)'; c.fillRect(bx, bottom - bh, 4 * u, bh);
  }
}

function stat(c, label, value, unit, col, index, right, acc, u) {
  const slot = (col.b - col.t) / 3, top = col.t + index * slot;
  const ls = sized(14, u, 9), vs = sized(48, u, 20), us = sized(15, u, 9), room = col.r - col.l;
  const barX = right ? col.r + 14 * u : col.l - 14 * u;
  c.fillStyle = acc; c.fillRect(barX - 1.2 * u, top + ls * .2, 2.4 * u, ls * 1.2);
  c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(barX - .6 * u, top + ls * 1.4, 1.2 * u, slot * .86 - ls * 1.4);
  const x = right ? col.r : col.l, align = right ? 'right' : 'left';
  text(c, label, x, top + ls * 1.1, ls, SOFT, { weight: 700, align, maxWidth: room });
  const unitW = unit ? measure(c, unit, us, 700) + 8 * u : 0, vy = top + ls * 1.2 + vs * .95;
  if (right) {
    text(c, value, x - unitW, vy, vs, WHITE, { align, maxWidth: room - unitW });
    if (unit) text(c, unit, x, vy, us, SOFT, { weight: 700, align });
  } else {
    text(c, value, x, vy, vs, WHITE, { maxWidth: room - unitW });
    if (unit) text(c, unit, x + Math.min(measure(c, value, vs), room - unitW) + 8 * u, vy, us, SOFT, bold);
  }
}

function graph(c, g, v, acc, u) {
  const ls = sized(14, u, 9), top = g.t + ls * 2.2, bottom = g.b - ls * 1.9, width = g.r - g.l;
  text(c, 'SPEED  ·  LAST 2 MIN', g.l, g.t + ls, ls, SOFT, { weight: 700, maxWidth: width });
  for (let i = 0; i <= 4; i++) { const y = top + (bottom - top) * i / 4; line(c, g.l, y, g.r, y, 'rgba(255,255,255,.16)', Math.max(1, u)); }
  const points = graphPoints(v.history, Math.max(60, v.maxKmh));
  if (!points.length) line(c, g.l + width / 2, bottom, g.r, bottom, acc, Math.max(2, 2.4 * u));
  else {
    c.beginPath(); points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](g.l + x * width, bottom - y * (bottom - top)));
    c.strokeStyle = acc; c.lineWidth = Math.max(2, 2.4 * u); c.stroke();
  }
  text(c, `PEAK ${statLabel(v.maxKmh, 0)}`, g.l, g.b - ls * .3, ls, SOFT, { weight: 700, maxWidth: width * .55 });
  text(c, '-2:00 → NOW', g.r, g.b - ls * .3, ls, SOFT, { weight: 700, align: 'right', maxWidth: width * .45 });
}

function compass(c, r, heading, acc, u) {
  const ls = sized(14, u, 9), cx = (r.l + r.r) / 2, base = r.t + (r.b - r.t) * .55, perDeg = (r.r - r.l) / 130;
  text(c, 'HEADING', r.l, r.t + ls, ls, SOFT, bold);
  if (!Number.isFinite(heading)) return text(c, '--', cx, base, sized(30, u, 16), SOFT, { align: 'center' });
  const b = ((heading % 360) + 360) % 360, first = Math.floor((b - 65) / 10) * 10;
  for (let t = first; t <= first + 140; t += 10) {
    const x = cx + (t - b) * perDeg; if (x < r.l || x > r.r) continue;
    const major = ((t % 30) + 30) % 30 === 0, half = (major ? 18 : 9) * u;
    line(c, x, base - half, x, base + half, major ? WHITE : 'rgba(255,255,255,.43)', Math.max(1, 1.5 * u));
  }
  for (const m of compassMarks(heading)) text(c, m.label, cx + m.offsetDeg * perDeg, base + 18 * u + sized(18, u, 10) * 1.3, sized(18, u, 10), m.label === 'N' ? WHITE : SOFT, { weight: m.label === 'N' ? 700 : 400, align: 'center' });
  c.beginPath(); c.moveTo(cx - 9 * u, base - 40 * u); c.lineTo(cx + 9 * u, base - 40 * u); c.lineTo(cx, base - 26 * u); c.closePath(); c.fillStyle = acc; c.fill();
  line(c, cx, base - 26 * u, cx, base + 18 * u, acc, Math.max(1.5, 2 * u));
}

function toolbar(c, t, v, acc, u) {
  const rise = dockRise(v.t - v.shownAt), height = t.b - t.t, radius = height / 2.2, dy = (1 - rise) * height * 1.6;
  c.save(); c.translate(0, dy);
  box(c, t.l, t.t, t.r, t.b, radius, { fill: 'rgba(12,16,26,.85)', stroke: 'rgba(255,255,255,.27)', width: Math.max(1, 1.2 * u) });
  const items = [['style', 'STYLE'], ['demo', 'DEMO'], ['night', 'NIGHT'], ['full', 'FULL'], ['home', 'TILES']], w = (t.r - t.l) / items.length;
  const hits = items.map(([id, label], i) => {
    const left = t.l + i * w, cx = left + w / 2, on = (id === 'demo' && v.demo) || (id === 'night' && v.night);
    const since = v.pressedAt[i] < 0 ? -1 : v.t - v.pressedAt[i];
    const capsule = [left + w * .12, t.t + height * .10, left + w * .88, t.b - height * .10, radius * .8];
    if (on) box(c, ...capsule, { fill: rgba(v.style.accent, .19), stroke: rgba(v.style.accent, .5) });
    if (since >= 0 && since < 300) box(c, ...capsule, { fill: `rgba(255,255,255,${.24 * (1 - since / 300)})` });
    const ink = on ? acc : WHITE;
    icon(c, id, on, cx, t.t + height * .40, height * .17 * pressScale(since), ink);
    text(c, label, cx, t.t + height * .86, Math.max(height * .17, 8), on ? acc : SOFT, { weight: 700, align: 'center', maxWidth: w - 6 * u });
    return { id, l: left, t: t.t, r: left + w, b: t.b };
  });
  c.restore();
  return hits;
}

function icon(c, id, on, cx, cy, r, ink) {
  const w = Math.max(1.5, r * .16);
  if (id === 'style') {
    arc(c, cx, cy, r, 150, 240, ink, w, 'round'); line(c, cx, cy + r * .1, cx + r * .55, cy - r * .45, ink, w, 'round'); circle(c, cx, cy + r * .1, r * .14, { fill: ink });
  } else if (id === 'demo') {
    if (on) { box(c, cx - r * .6, cy - r * .75, cx - r * .15, cy + r * .75, r * .1, { fill: ink }); box(c, cx + r * .15, cy - r * .75, cx + r * .6, cy + r * .75, r * .1, { fill: ink }); }
    else { c.beginPath(); c.moveTo(cx - r * .5, cy - r * .8); c.lineTo(cx + r * .75, cy); c.lineTo(cx - r * .5, cy + r * .8); c.closePath(); c.fillStyle = ink; c.fill(); }
  } else if (id === 'night') {
    c.beginPath(); c.arc(cx, cy, r * .9, .25, Math.PI * 1.55); c.quadraticCurveTo(cx - r * .25, cy + r * .35, cx + r * .87, cy + r * .22); c.closePath();
    if (on) { c.fillStyle = ink; c.fill(); } else { c.strokeStyle = ink; c.lineWidth = w; c.stroke(); }
  } else if (id === 'home') {
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(c, cx + sx * r * .5 - r * .35, cy + sy * r * .5 - r * .35, cx + sx * r * .5 + r * .35, cy + sy * r * .5 + r * .35, r * .1, { stroke: ink, width: w });
  } else { // full screen corners
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      line(c, cx + sx * r, cy + sy * r * .8, cx + sx * r * .4, cy + sy * r * .8, ink, w, 'round');
      line(c, cx + sx * r, cy + sy * r * .8, cx + sx * r, cy + sy * r * .25, ink, w, 'round');
    }
  }
}

function picker(c, l, w, h, v) {
  const u = l.u, s = { l: w * .19, t: h * .50, r: w * .81, b: h * .99 }, ts = sized(15, u, 10);
  box(c, s.l, s.t, s.r, s.b, 28 * u, { fill: 'rgba(16,20,32,.96)', stroke: 'rgba(255,255,255,.24)' });
  text(c, 'CLUSTER STYLE', s.l + 24 * u + 6, s.t + 40 * u + 4, ts, SOFT, bold);
  const side = Math.max(56 * u, 30), close = { id: 'close', l: s.r - side - 8, t: s.t + 4, r: s.r - 8, b: s.t + 4 + side };
  text(c, '✕', (close.l + close.r) / 2, (close.t + close.b) / 2 + ts * .45, ts * 1.4, SOFT, { align: 'center' });
  const shown = 4, gap = 14 * u, arrow = Math.max(44 * u, 24);
  const inner = { l: s.l + arrow + 8 * u, t: Math.max(s.t + 76 * u, close.b + 2), r: s.r - arrow - 8 * u, b: s.b - 20 * u };
  const cw = (inner.r - inner.l - gap * (shown - 1)) / shown, hits = [close];
  for (let i = 0; i < shown; i++) {
    const st = STYLES[(v.pickerFirst + i) % STYLES.length], left = inner.l + i * (cw + gap), chosen = st.id === v.style.id;
    box(c, left, inner.t, left + cw, inner.b, 20 * u, { fill: `rgba(255,255,255,${chosen ? .13 : .06})`, stroke: chosen ? st.accent : undefined, width: Math.max(1.5, 2 * u) });
    const labels = ts * 2.6 + 12 * u, rr = Math.max(0, Math.min(cw * .40, (inner.b - inner.t - labels - 14 * u) / 2));
    drawDial(c, st, left + cw / 2, inner.t + 10 * u + rr, rr, 124, st.accent);
    text(c, st.label.toUpperCase(), left + 10 * u, inner.b - ts * 1.5, ts, WHITE, { weight: 700, maxWidth: cw - 16 * u });
    text(c, st.tagline, left + 10 * u, inner.b - ts * .35, ts * .85, SOFT, { maxWidth: cw - 16 * u });
    hits.push({ id: `pick:${st.id}`, l: left, t: inner.t, r: left + cw, b: inner.b });
  }
  const mid = (inner.t + inner.b) / 2;
  for (const [id, glyph, left] of [['back', '‹', s.l + 4], ['next', '›', s.r - 4 - arrow]]) {
    text(c, glyph, left + arrow / 2, mid + ts, ts * 2.6, SOFT, { align: 'center' });
    hits.push({ id, l: left, t: inner.t, r: left + arrow, b: inner.b });
  }
  return hits;
}
