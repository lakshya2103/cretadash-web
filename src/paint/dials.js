// The six dials, ported from ClusterPaint.kt.
import { speedText } from '../rules/cluster.js';
import { rgba, mix, text, line, circle, arc, dotDigits } from './kit.js';
const WHITE = '#F0F4FA', SOFT = '#96A0B4', SCALE = '#96A2B8', RED = '#F43F5E';
const angle = share => 135 + 270 * share;
const polar = (cx, cy, r, share) => { const a = angle(share) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
const spoke = (c, cx, cy, share, from, to, color, width) => line(c, ...polar(cx, cy, from, share), ...polar(cx, cy, to, share), color, width);
function numbers(c, cx, cy, at, size, normal, hot) {
  for (let v = 0; v <= 200; v += 20) { const [x, y] = polar(cx, cy, at, v / 240); text(c, String(v), x, y + size * .35, size, v >= 160 ? hot : normal, { align: 'center' }); }
}
const shareOf = speed => Math.min(1, Math.max(0, (Number.isFinite(speed) ? speed : 0) / 240));
function big(c, s, x, y, size, color, room, weight = 700) {
  c.font = `${weight} ${size}px system-ui, sans-serif`;
  const w = c.measureText(s).width;
  text(c, s, x, y, w > room ? size * room / w : size, color, { weight, align: 'center' });
}
const unit = (c, cx, y, r, color) => text(c, 'K M / H', cx, y, r * .085, color, { weight: 700, align: 'center' });
function centre(c, cx, cy, r, speed, color, acc) {
  big(c, speedText(speed), cx, cy + r * .20, r * .62, color, r * 1.1);
  unit(c, cx, cy + r * .50, r, SOFT);
  c.fillStyle = acc; c.fillRect(cx - r * .07, cy + r * .58, r * .14, r * .015);
}
function hyper(c, cx, cy, r, speed, acc) {
  const share = shareOf(speed), live = Number.isFinite(speed);
  circle(c, cx, cy, r, { stroke: rgba('#96AAC8', .27), width: Math.max(1, r * .004) });
  for (let i = 0; i < 40; i++) {
    const f = i / 39;
    const base = f < .45 ? mix(acc, '#2DD4A0', f / .45) : f < .68 ? mix('#2DD4A0', '#E6BE28', (f - .45) / .23) : mix('#E6BE28', RED, Math.min(1, (f - .68) / .32));
    arc(c, cx, cy, r * .86, angle(f) - 2.6, 5.2, rgba(base, live && f <= share ? 1 : .22), r * .09);
  }
  numbers(c, cx, cy, r * .68, r * .075, SCALE, RED);
  line(c, ...polar(cx, cy, r * .80, share), ...polar(cx, cy, r * .97, share), WHITE, r * .012, 'round');
  centre(c, cx, cy, r, speed, WHITE, acc);
}
function sport(c, cx, cy, r, speed, acc) {
  const share = shareOf(speed);
  circle(c, cx, cy, r, { fill: '#101218' });
  const g = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  g.addColorStop(0, '#EBEEF4'); g.addColorStop(.5, '#787E8A'); g.addColorStop(1, '#E1E4EC');
  circle(c, cx, cy, r * .98, { stroke: g, width: r * .04 });
  arc(c, cx, cy, r * .90, angle(160 / 240), 90, acc, r * .035);
  for (let i = 0; i <= 48; i++) { const major = i % 4 === 0; spoke(c, cx, cy, i / 48, r * (major ? .80 : .85), r * .93, i * 5 >= 160 ? acc : WHITE, r * (major ? .016 : .007)); }
  numbers(c, cx, cy, r * .66, r * .095, SCALE, acc);
  circle(c, cx, cy, r * .50, { stroke: 'rgba(255,255,255,.24)', width: Math.max(1, r * .004) });
  spoke(c, cx, cy, share, r * .56, r * .92, rgba(acc, .33), r * .05);
  spoke(c, cx, cy, share, r * .56, r * .92, acc, r * .022);
  centre(c, cx, cy, r * .8, speed, WHITE, acc);
}
function minimal(c, cx, cy, r, speed, acc) {
  const share = shareOf(speed);
  arc(c, cx, cy, r * .92, 135, 270, 'rgba(255,255,255,.24)', r * .012, 'round');
  arc(c, cx, cy, r * .92, 135, 270 * share, acc, r * .02, 'round');
  circle(c, ...polar(cx, cy, r * .92, share), r * .03, { fill: acc });
  numbers(c, cx, cy, r * .78, r * .055, 'rgba(200,205,215,.6)', RED);
  big(c, speedText(speed), cx, cy + r * .18, r * .66, acc, r * 1.2, 200);
  unit(c, cx, cy + r * .42, r, SOFT);
}
function racing(c, cx, cy, r, speed, acc) {
  const share = shareOf(speed), live = Number.isFinite(speed);
  circle(c, cx, cy, r, { fill: 'rgba(8,12,12,.6)' });
  for (let i = 0; i < 28; i++) {
    const f = i / 27, base = f < .58 ? '#1EDC5A' : f < .76 ? '#EBC828' : '#EB3C3C';
    arc(c, cx, cy, r * .82, angle(f) - 3.2, 6.4, rgba(base, live && f <= share ? 1 : .23), r * .17);
  }
  circle(c, cx, cy, r * .62, { stroke: rgba(acc, .6), width: Math.max(1, r * .005) });
  numbers(c, cx, cy, r * .52, r * .07, '#788296', RED);
  const pitch = r * .047;
  dotDigits(c, speedText(speed), cx, cy - 3.5 * pitch + r * .06, pitch, r * .75, WHITE);
  unit(c, cx, cy + r * .40, r, SOFT);
  c.fillStyle = acc; for (let i = 0; i < 3; i++) c.fillRect(cx - r * .12 + i * r * .09, cy + r * .52, r * .05, r * .06);
}
function retro(c, cx, cy, r, speed, acc) {
  const share = shareOf(speed), live = Number.isFinite(speed);
  circle(c, cx, cy, r, { fill: 'rgba(4,16,14,.55)', stroke: rgba(acc, .33), width: Math.max(1, r * .004) });
  for (let i = 0; i <= 60; i++) {
    const f = i / 60, major = i % 5 === 0, lit = live && f <= share, from = r * (major ? .80 : .86);
    if (lit) spoke(c, cx, cy, f, from, r * .95, rgba(acc, .19), r * .035);
    spoke(c, cx, cy, f, from, r * .95, rgba(acc, lit ? 1 : .25), r * (major ? .018 : .01));
  }
  numbers(c, cx, cy, r * .68, r * .06, rgba(acc, .63), RED);
  c.save(); c.shadowColor = acc; c.shadowBlur = r * .08; big(c, speedText(speed), cx, cy + r * .20, r * .56, acc, r * 1.05); c.restore();
  unit(c, cx, cy + r * .48, r, acc);
}
function neon(c, cx, cy, r, speed, acc) {
  const share = shareOf(speed), cyan = '#22E1FF';
  circle(c, cx, cy, r, { fill: 'rgba(24,4,36,.5)' });
  c.save(); c.beginPath(); c.arc(cx, cy, r * .98, 0, Math.PI * 2); c.clip();
  const horizon = cy + r * .55, grid = rgba(acc, .56), w = Math.max(1, r * .006);
  line(c, cx - r, horizon, cx + r, horizon, grid, w);
  for (let i = -6; i <= 6; i++) line(c, cx, horizon, cx + i * r * .45, cy + r, grid, w);
  for (let y = horizon + r * .04, step = r * .03; r > 0 && y < cy + r; y += step, step *= 1.45) line(c, cx - r, y, cx + r, y, grid, w);
  c.restore();
  circle(c, cx, cy, r * .98, { stroke: rgba(acc, .19), width: r * .035 });
  circle(c, cx, cy, r * .98, { stroke: acc, width: Math.max(2, r * .012) });
  for (let i = 0; i <= 24; i++) spoke(c, cx, cy, i / 24, r * (i % 4 === 0 ? .82 : .88), r * .93, i * 10 >= 160 ? acc : cyan, r * (i % 4 === 0 ? .02 : .01));
  numbers(c, cx, cy, r * .68, r * .07, cyan, RED);
  spoke(c, cx, cy, share, r * .60, r * .90, WHITE, r * .018);
  c.save(); c.shadowColor = acc; c.shadowBlur = r * .1; big(c, speedText(speed), cx, cy + r * .18, r * .52, WHITE, r * 1.05); c.restore();
  unit(c, cx, cy + r * .40, r, cyan);
}
const DIALS = { HYPER: hyper, SPORT: sport, MINIMAL: minimal, RACING: racing, RETRO: retro, NEON: neon };
export function drawDial(c, style, cx, cy, r, speed, acc) { DIALS[style.id](c, cx, cy, r, speed, acc); }
