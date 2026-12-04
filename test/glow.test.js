import test from 'node:test'; import assert from 'node:assert/strict';
import * as G from '../src/rules/glow.js';
test('glyphs', () => {
  assert.equal(Object.keys(G.DOT_GLYPHS).sort().join(''), [...'0123456789:.,-'].sort().join(''));
  for (const rows of Object.values(G.DOT_GLYPHS)) { assert.equal(rows.length,7); assert.equal(new Set(rows.map(r=>r.length)).size,1); }
  assert.equal(Object.keys(G.HUES).length, 10);
});
test('width and fitting', () => {
  assert.equal(G.dotColumns('88'),11); assert.equal(G.dotColumns(''),0); assert.equal(G.dotColumns('°'),0);
  assert.equal(G.dotPitch('88',10,200),10); assert.ok(Math.abs(G.dotPitch('88',10,55)-5)<.001); assert.equal(G.dotPitch('25°',10,200),10);
  assert.ok(G.canDot('12:45')); assert.ok(G.canDot('--')); assert.ok(!G.canDot('25°')); assert.ok(!G.canDot(''));
});
