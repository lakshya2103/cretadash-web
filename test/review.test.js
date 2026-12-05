import test from 'node:test'; import assert from 'node:assert/strict';
import { createGeo } from '../src/sources/geo.js';
import { SpeedState } from '../src/state/speed.js';
import { createLogbook } from '../src/state/logbook.js';
import { graphPoints } from '../src/rules/cluster.js';
import { text, box } from '../src/paint/kit.js';
import { createApp } from '../src/app.js';
const mem = (limit = Infinity) => { const m = new Map(); const size = () => [...m.values()].reduce((s, v) => s + v.length, 0);
  return { m, getItem: k => m.get(k) ?? null, setItem(k, v) { v = String(v); if (size() - (m.get(k)?.length ?? 0) + v.length > limit) throw new Error('quota'); m.set(k, v); }, removeItem: k => m.delete(k) }; };
const at = 1_800_000_000_000;
test('1: a still phone with a weak signal records no speed', () => {
  let t = 1000; const g = createGeo(() => t);
  for (let i = 0; i < 600; i++) { t += 1000; g.accept({ coords: { latitude: 27 + (i % 2) * .0003, longitude: 78, speed: null, accuracy: 60 } }); assert.equal(g.reading(), null); }
});
test('1: real movement with a weak signal is still measured', () => {
  let t = 1000; const g = createGeo(() => t); let seen = null;
  for (let i = 0; i < 10; i++) { t += 1000; g.accept({ coords: { latitude: 27 + i * .000225, longitude: 78, speed: null, accuracy: 60 } }); seen = g.reading() ?? seen; }
  assert.ok(Math.abs(seen.kmh - 90) < 2);
});
test('2: a failed restore keeps every log, even with storage nearly full', () => {
  const s = mem(); const book = createLogbook(s, () => at);
  for (let i = 0; i < 20; i++) book.save('fuel', { at, odometer: i, litres: 1, cost: 1, full: true });
  const used = [...s.m.values()].reduce((a, v) => a + v.length, 0);
  const small = book.backup({ pages: [{ name: 'a', tiles: [] }] }); const j = JSON.parse(small);
  j.fuel = []; j.odometer = Array.from({ length: 24 }, (_, i) => ({ id: `o${i}`, at, km: i })); j.notes = [{ id: 'n', at, text: 'x'.repeat(used * 2) }];
  const real = s.setItem.bind(s); s.setItem = mem(used + 200).setItem.bind({}) && ((k, v) => { const total = [...s.m].reduce((a, [key, val]) => a + (key === k ? 0 : val.length), 0) + String(v).length; if (total > used + 200) throw new Error('quota'); real(k, v); });
  assert.throws(() => book.restore(JSON.stringify(j))); assert.equal(book.list('fuel').length, 20); assert.equal(createLogbook(s).list('fuel').length, 20);
});
test('3: two tabs do not overwrite each other', () => {
  const s = mem(); const a = createLogbook(s, () => at), b = createLogbook(s, () => at);
  a.list('notes'); b.list('notes'); a.save('notes', { text: 'A', at }); b.save('notes', { text: 'B', at });
  assert.equal(createLogbook(s).list('notes').length, 2);
  a.addGpsKm(100); b.addGpsKm(1); assert.equal(createLogbook(s).gpsKm(), 101);
  a.refresh(); assert.equal(a.list('notes').length, 2); assert.equal(a.gpsKm(), 101);
});
test('3: another tab’s settings are taken up without saving back', () => {
  let saves = 0; const app = createApp({ now: () => 0, settings: {}, save: () => { saves++; } });
  app.sync({ ...app.current(), theme: 'OCEAN', pages: [{ name: 'z', tiles: [] }] }); assert.equal(app.view.theme, 'OCEAN'); assert.equal(app.view.pages.length, 1); assert.equal(saves, 0);
});
test('4: very long text is cut quickly', () => {
  let calls = 0, drawn; const c = { measureText: s => { calls++; return { width: s.length * 7 }; }, fillText: s => { drawn = s; } };
  text(c, 'x'.repeat(100000), 0, 0, 10, '#fff', { maxWidth: 200 }); assert.ok(calls < 30, String(calls)); assert.ok(drawn.endsWith('…') && drawn.length * 7 <= 200);
});
test('5: gaps stay gaps on the two-minute graph', () => {
  let t = 1000; const s = new SpeedState(() => t); for (let i = 0; i < 5; i++) { t += 1000; s.sample(90); }
  t += 3600000; s.sample(10); assert.equal(s.history.length, 120); assert.equal(s.history.filter(v => v !== null).length, 1);
  const p = graphPoints([50, null, 60], 100); assert.equal(p[1][1], null); assert.equal(p[2][1], .6);
  const u = new SpeedState(() => t); for (let i = 0; i < 5; i++) { t += 1250; u.sample(40); } assert.ok(u.history.every(v => v === 40));
});
test('7: damaged stored logs are set aside before being overwritten', () => {
  const s = mem(); s.m.set('cretadash.log.notes', '[{"id":"a","text":"old"'); const book = createLogbook(s, () => at);
  book.save('notes', { text: 'new', at }); assert.match(s.m.get('cretadash.log.notes.damaged'), /old/); assert.ok(book.damaged().includes('notes'));
});
test('9: boxes draw where roundRect is missing', () => {
  const calls = []; const c = new Proxy({}, { get: (o, k) => k === 'roundRect' ? undefined : k in o ? o[k] : () => calls.push(k), set: (o, k, v) => (o[k] = v, true) });
  assert.doesNotThrow(() => box(c, 0, 0, 10, 10, 3, { fill: '#000' })); assert.ok(calls.includes('arcTo'));
});
