import test from 'node:test'; import assert from 'node:assert/strict';
import { createGeo } from '../src/sources/geo.js';
import { SpeedState } from '../src/state/speed.js';
const fix = (lat, speed = null, extra = {}) => ({ coords: { latitude: lat, longitude: 78, speed, heading: null, altitude: null, accuracy: 10, ...extra } });
function geo() { let t = 1000; const g = createGeo(() => t); return { g, at: v => { t = v; } }; }
test('reading is fresh for 3 seconds then gone', () => {
  const { g, at } = geo(); g.accept(fix(27, 10));
  assert.equal(g.reading().kmh, 36); assert.equal(g.reading().headingDeg, null);
  at(3999); assert.ok(g.reading()); at(4001); assert.equal(g.reading(), null);
});
test('speed derived from two fixes', () => {
  const { g, at } = geo(); g.accept(fix(27)); assert.equal(g.reading(), null);
  at(2000); g.accept(fix(27.0001)); assert.ok(Math.abs(g.reading().kmh - 40) < 1);
});
test('teleports and poor accuracy are ignored', () => {
  const { g, at } = geo(); g.accept(fix(27)); at(2000); g.accept(fix(28)); assert.equal(g.reading(), null);
  at(3000); g.accept(fix(27, 10, { accuracy: 500 })); assert.equal(g.reading(), null);
});
test('first fix after a long gap derives nothing', () => {
  const { g, at } = geo(); g.accept(fix(27)); at(600000); g.accept(fix(27.01)); assert.equal(g.reading(), null);
});
test('history caps at 120, one sample a second', () => {
  let t = 1000; const s = new SpeedState(() => t);
  for (let i = 0; i < 200; i++) { t += 1000; s.sample(50); t += 10; s.sample(50); t -= 10; }
  assert.equal(s.history.length, 120);
});
test('trip, max and average ignore standing time', () => {
  let t = 1000; const s = new SpeedState(() => t); s.sample(0);
  for (let i = 0; i < 60; i++) { t += 1000; s.sample(36); }
  for (let i = 0; i < 60; i++) { t += 1000; s.sample(0); }
  assert.equal(s.movingMs, 60000); assert.ok(Math.abs(s.tripKm - .6) < .001);
  assert.ok(Math.abs(s.avgKmh() - 36) < .1); assert.equal(s.maxKmh, 36); s.reset(); assert.equal(s.tripKm, 0);
});
test('no reading and long gaps add no distance', () => {
  let t = 1000; const s = new SpeedState(() => t); s.sample(50); t += 600000; s.sample(50);
  assert.ok(s.tripKm <= 50 * 2 / 3600 + 1e-9); t += 1000; s.sample(null); assert.equal(s.history.at(-1), null);
});
test('fixes too close together do not invent a high speed', () => {
  const { g, at } = geo(); g.accept(fix(27)); at(1300); g.accept(fix(27.00015)); assert.equal(g.reading(), null);
  at(2000); g.accept(fix(27.00015)); assert.ok(Math.abs(g.reading().kmh - 60) < 2);
});
