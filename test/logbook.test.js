import test from 'node:test'; import assert from 'node:assert/strict';
import { createLogbook } from '../src/state/logbook.js';
const mem = () => { const m = new Map(); return { m, getItem: k => m.get(k) ?? null, setItem: (k,v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
const at = new Date(2026, 11, 4, 12).getTime();
const make = (s = mem()) => ({ s, book: createLogbook(s, () => at) });
test('save, replace and delete', () => {
  const { book } = make(); assert.ok(book.save('notes', { text: 'a', at })); const [n] = book.list('notes');
  book.save('notes', { ...n, text: 'b' }); assert.deepEqual(book.list('notes').map(x => x.text), ['b']);
  book.remove('notes', n.id); assert.equal(book.list('notes').length, 0);
  assert.ok(!book.save('notes', { text: 4, at }));
});
test('odometer estimate adds GPS distance since the typed reading', () => {
  const { book } = make(); assert.equal(book.odometer(), null); book.addGpsKm(5); book.setOdometer(1000); book.addGpsKm(12);
  assert.equal(book.odometer(), 1012);
});
test('service due text and order', () => {
  const { book } = make(); book.setOdometer(1000);
  book.save('service', { title: 'PUC', dueDate: '2026-12-16' }); book.save('service', { title: 'Oil', dueKm: 1100 }); book.save('service', { title: 'Old', done: true });
  assert.deepEqual(book.upcoming().map(x => x.title), ['Oil', 'PUC']);
  assert.equal(book.dueText(book.upcoming()[1]), 'in 12 days'); assert.equal(book.dueText(book.upcoming()[0]), '100 km left');
});
test('month spend', () => {
  const { book } = make(); book.save('fuel', { at, odometer: 1, litres: 1, cost: 100, full: true }); book.save('expenses', { at, category: 'Toll', amount: 40 });
  book.save('expenses', { at: new Date(2026, 9, 1).getTime(), category: 'Old', amount: 9 });
  assert.deepEqual(book.monthSpend(), { fuel: 100, other: 40 });
});
test('real driving records a trip and survives a reload', () => {
  const s = mem(); let t = at; const book = createLogbook(s, () => t);
  for (let i = 0; i < 60; i++) { t += 1000; book.drive(36, .01); }
  const again = createLogbook(s, () => t); t += 6 * 60000; again.drive(0, 0);
  assert.equal(again.list('trips').length, 1); assert.ok(again.list('trips')[0].km > .5);
});
test('backup round trip; bad files change nothing', () => {
  const { book } = make(); book.save('notes', { text: 'keep', at }); book.setOdometer(10);
  const data = JSON.parse(book.backup({ pages: [{ name: 'A', tiles: [] }], theme: 'OCEAN', backdrop: 'GLOW', tileStyle: 'GLOW', clusterStyle: 'NEON' }));
  assert.equal(data.app, 'CretaDash');
  const other = make().book; const got = other.restore(JSON.stringify(data));
  assert.equal(got.theme, 'OCEAN'); assert.equal(other.list('notes')[0].text, 'keep');
  for (const bad of ['{', 'null', '{}', JSON.stringify({ ...data, app: 'x' }), JSON.stringify({ ...data, notes: [{ id: 'a' }] }), JSON.stringify({ ...data, pages: [] }), JSON.stringify({ ...data, gpsTotalKm: -1 })]) {
    assert.throws(() => other.restore(bad)); assert.equal(other.list('notes')[0].text, 'keep');
  }
});
test('restore that cannot be stored rolls back', () => {
  const s = mem(); const book = createLogbook(s, () => at); book.save('notes', { text: 'keep', at });
  const data = book.backup({ pages: [{ name: 'A', tiles: [] }], theme: 'OCEAN', backdrop: 'GLOW' }).replace('keep', 'new!');
  const real = s.setItem; let n = 0; s.setItem = (k, v) => { if (++n === 3) throw new Error('full'); real(k, v); };
  assert.throws(() => book.restore(data)); assert.equal(book.list('notes')[0].text, 'keep');
});
test('full or blocked storage reports failure, corrupt storage reads empty', () => {
  const full = { getItem: () => '{bad', setItem() { throw new Error('full'); }, removeItem() {} };
  const book = createLogbook(full, () => at); assert.deepEqual(book.list('notes'), []); assert.equal(book.save('notes', { text: 'a', at }), false);
  assert.deepEqual(createLogbook(null, () => at).list('fuel'), []);
});
test('csv export blocks formulas', () => {
  const { book } = make(); book.save('notes', { text: '=2+2', at }); assert.match(book.csv(), /'=2\+2/);
});
