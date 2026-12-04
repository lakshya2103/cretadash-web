import test from 'node:test'; import assert from 'node:assert/strict';
import { pack, SIZES, TYPES, defaultPages, parsePages, economy, validEntry, isDueDate } from '../src/rules/tiles.js';
test('packing fills in order and never overlaps or leaves the grid', () => {
  assert.deepEqual(pack(['WIDE','WIDE','SMALL']).map(c => c && [c.col,c.row]), [[0,0],[2,0],[0,1]]);
  assert.equal(pack(['FULL','SMALL'])[1], null);
  const names = Object.keys(SIZES);
  for (let n = 0; n < 300; n++) {
    const used = new Set();
    for (const c of pack(Array.from({length:6}, (_, i) => names[(n * 7 + i * i + n % (i+2)) % names.length])).filter(Boolean)) {
      const s = SIZES[c.size]; for (let r = c.row; r < c.row+s.rows; r++) for (let k = c.col; k < c.col+s.cols; k++) { assert.ok(r<2 && k<4 && !used.has(`${r},${k}`)); used.add(`${r},${k}`); }
    }
  }
});
test('default pages fit and use only browser tiles', () => {
  for (const p of defaultPages()) { assert.ok(pack(p.tiles.map(t => t.size)).every(Boolean), p.name); assert.ok(p.tiles.every(t => TYPES[t.type].web)); }
});
test('parsing skips unknown tiles, keeps app-only ones, and limits sizes', () => {
  const p = parsePages([{ name: 'x'.repeat(300), tiles: [{type:'NOPE',size:'SMALL'},{type:'MUSIC',size:'WIDE'},{type:'CLOCK',size:'HUGE'},null] }, null, {name:5}]);
  assert.equal(p.length, 1); assert.equal(p[0].name.length, 100); assert.deepEqual(p[0].tiles, [{type:'MUSIC',size:'WIDE'}]);
  assert.deepEqual(parsePages('bad'), []); assert.equal(parsePages(Array(30).fill({name:'a',tiles:[]})).length, 10);
});
test('economy uses the full-tank method', () => {
  const f = (odometer, litres, full) => ({ odometer, litres, cost: litres*100, full });
  assert.equal(economy([f(100,10,true)]), null);
  const e = economy([f(500,20,true), f(100,10,true), f(300,5,false)]);
  assert.equal(e.kmPerLitre, 16); assert.equal(e.costPerKm, 6.25);
});
test('entries are checked', () => {
  assert.ok(validEntry('notes', {id:'a',text:'hi',at:1})); assert.ok(!validEntry('notes', {id:'a',text:5,at:1}));
  assert.ok(!validEntry('fuel', {id:'a',at:1,odometer:-1,litres:1,cost:1,full:true})); assert.ok(!validEntry('what', {id:'a'})); assert.ok(!validEntry('notes', null));
  assert.ok(isDueDate('')); assert.ok(isDueDate('2028-02-29')); assert.ok(!isDueDate('2027-02-29')); assert.ok(!isDueDate('1-2-3'));
});
