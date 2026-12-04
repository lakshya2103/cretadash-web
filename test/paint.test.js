import test from 'node:test'; import assert from 'node:assert/strict';
import { drawCluster } from '../src/paint/cluster.js';
import { STYLES } from '../src/rules/cluster.js';
function stub() {
  const calls = { text: [] }; const grad = { addColorStop() {} };
  const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? s => ({ width: s.length * 7 })
    : k === 'fillText' ? s => calls.text.push(s) : k.startsWith?.('create') ? () => grad : () => {}, set: (o, k, v) => (o[k] = v, true) });
  return { ctx, calls };
}
const base = { speed: null, ageMs: null, heading: null, history: [], tripKm: 0, maxKmh: 0, avgKmh: 0, movingMs: 0,
  now: new Date(2026, 11, 4, 14, 5), t: 10000, night: false, demo: false, pickerOpen: false, pickerFirst: 0, pressedAt: [-1,-1,-1,-1], shownAt: 0, message: '' };
test('every style draws odd inputs without throwing', () => {
  for (const style of STYLES) for (const s of [{}, { speed: NaN }, { speed: 300, ageMs: 0, heading: 725, history: [1] }, { speed: 62, history: [0, 62], pickerOpen: true }])
    for (const [w, h] of [[1912, 875], [400, 300]]) drawCluster(stub().ctx, w, h, { ...base, ...s, style });
});
test('header keeps the passenger chip and says when there is no signal', () => {
  const { ctx, calls } = stub(); drawCluster(ctx, 1280, 640, { ...base, style: STYLES[0] });
  assert.ok(calls.text.includes('PASSENGER USE ONLY')); assert.ok(calls.text.includes('NO SIGNAL')); assert.ok(calls.text.includes('--'));
});
test('returns tap targets for the dock, and for the picker when open', () => {
  const ids = s => drawCluster(stub().ctx, 1280, 640, { ...base, style: STYLES[0], ...s }).map(h => h.id);
  assert.deepEqual(ids({}), ['style', 'demo', 'night', 'full', 'home']);
  const p = ids({ pickerOpen: true }); assert.ok(p.includes('pick:HYPER') && p.includes('close') && p.includes('next') && !p.includes('demo'));
});
test('a message sits below the speed, clear of the header and dial top', () => {
  const ys = {}; const { ctx } = stub(); ctx.fillText = (s, x, y) => { ys[s] = y; };
  drawCluster(ctx, 800, 400, { ...base, style: STYLES[0], message: 'Waiting' }); assert.ok(ys.Waiting > 400 * .75 && ys.Waiting < 400 * .855);
});
