import test from 'node:test'; import assert from 'node:assert/strict';
import { createWeather, weatherLabel } from '../src/sources/weather.js';
const tick = () => new Promise(r => setTimeout(r, 5));
const ok = { ok: true, text: async () => JSON.stringify({ current: { temperature_2m: 21.6, apparent_temperature: 20.2, weather_code: 61 } }) };
test('codes', () => assert.deepEqual([0,2,3,45,61,75,95,40].map(weatherLabel), ['Clear','Partly cloudy','Overcast','Fog','Rain','Snow','Thunderstorm','Weather']));
test('rounds coordinates, caches 15 minutes, expires after an hour', async () => {
  let t = 1000, urls = [], fail = false;
  const w = createWeather(async u => { urls.push(u); if (fail) throw new Error('x'); return ok; }, () => t);
  w.refresh(27.881234, 78.074321); await tick(); assert.deepEqual(w.current(), { temp: 22, feels: 20, label: 'Rain' });
  assert.match(urls[0], /latitude=27\.88&longitude=78\.07&/);
  t += 600000; w.refresh(27.9, 78); assert.equal(urls.length, 1);
  fail = true; t += 400000; w.refresh(27.9, 78); await tick(); assert.equal(urls.length, 2); assert.ok(w.current());
  w.refresh(27.9, 78); assert.equal(urls.length, 2); t += 3600000; assert.equal(w.current(), null);
});
test('bad replies never throw', async () => {
  for (const reply of [{ ok: false }, { ok: true, text: async () => 'junk' }, { ok: true, text: async () => '{"current":{}}' }]) {
    const w = createWeather(async () => reply, () => 1000); w.refresh(1, 2); await tick(); assert.equal(w.current(), null);
  }
});
test('no position, no request', () => { let n = 0; createWeather(async () => { n++; }, () => 1).refresh(null, undefined); assert.equal(n, 0); });
