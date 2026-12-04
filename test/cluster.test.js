import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../src/rules/cluster.js';
const near = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);
test('stored style falls back', () => {
  assert.equal(C.clusterStyleOf('NEON').id, 'NEON'); assert.equal(C.clusterStyleOf('x').id, 'HYPER');
  for (const v of ['x', null, '']) assert.equal(C.clusterStyleOf(v, C.STYLES[1]).id, 'SPORT');
});
test('six styles', () => assert.deepEqual(C.STYLES.map(s => s.label), ['Hyper','Sport','Minimal','Racing','Retro VFD','Neon']));
test('signal bars', () => assert.deepEqual([null,2000,5000,20000].map(C.signalBars), [0,3,1,0]));
test('drive time', () => assert.deepEqual([0,3900000,-5].map(C.driveTime), ['0:00','1:05','0:00']));
test('compass', () => {
  assert.equal(C.compassMarks(null).length, 0); assert.equal(C.compassMarks(NaN).length, 0);
  const l = C.compassMarks(0).map(m => m.label); for (const x of ['N','330','30']) assert.ok(l.includes(x));
  assert.ok(C.compassMarks(90).some(m => m.label === 'E' && m.offsetDeg === 0));
  assert.ok(C.compassMarks(370).some(m => m.label === 'N' && m.offsetDeg === -10));
});
test('graph points', () => {
  assert.equal(C.graphPoints([5], 200).length, 0);
  const p = C.graphPoints([0,500,-5], 200); assert.equal(p.length, 3);
  for (const [x,y] of p) assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1);
});
test('layout stays on screen', () => {
  for (const [w,h] of [[1912,875],[800,400],[3000,900],[400,300]]) for (const car of [false,true]) {
    const l = C.clusterLayout(w,h,car);
    for (const r of [l.dial,l.left,l.right,l.compass,l.header,l.graph,l.toolbar].filter(Boolean))
      assert.ok(r.l >= 0 && r.t >= 0 && r.r <= w+.01 && r.b <= h+.01 && r.r > r.l && r.b > r.t);
    near(l.dial.r-l.dial.l, l.dial.b-l.dial.t); if (car) assert.equal(l.toolbar, null);
  }
});
test('graph hidden when text too small', () => {
  assert.equal(C.clusterLayout(800,400,true).graph, null);
  assert.ok(C.clusterLayout(1280,720,true).graph); assert.ok(C.clusterLayout(1912,875,false).graph);
});
test('edges keep padding', () => {
  for (const [w,h] of [[1912,875],[1600,715],[1280,640]]) {
    const l = C.clusterLayout(w,h,false);
    assert.ok(l.header.l >= .025*w && l.header.r <= .975*w && l.header.t >= .03*h);
    assert.ok(l.toolbar.b <= .95*h+1e-9 && l.toolbar.l >= .025*w && l.toolbar.r <= .975*w); assert.ok(l.dial.t >= .06*h);
  }
});
test('page slots', () => { assert.equal(C.pageSlots(3), 4); assert.equal(C.pageSlots(0), 1); });
test('stat and speed text', () => {
  assert.deepEqual([C.statLabel(null,1),C.statLabel(0,1),C.statLabel(61.6,0),C.statLabel(NaN,0)], ['--','0.0','62','--']);
  assert.deepEqual([null,NaN,Infinity,61.6,-4,0].map(C.speedText), ['--','--','--','62','0','0']);
});
test('demo sweeps', () => {
  near(C.demoSpeed(0),0); near(C.demoSpeed(6000),180); near(C.demoSpeed(12000),0);
  for (let ms=0; ms<=60000; ms+=500) assert.ok(C.demoSpeed(ms) >= 0 && C.demoSpeed(ms) <= 180);
});
test('night dims accent', () => { assert.equal(C.dimAlpha(false), 1); near(C.dimAlpha(true), 0x8c/255); });
test('live label', () => assert.deepEqual([C.liveLabel(3,true),C.liveLabel(0,true),C.liveLabel(3,false),C.liveLabel(0,false)], ['DEMO','DEMO','LIVE','NO SIGNAL']));
test('dock motion', () => {
  assert.equal(C.pressScale(-5),1); near(C.pressScale(150),1.18,.001); assert.equal(C.pressScale(300),1);
  assert.equal(C.dockRise(0),0); assert.equal(C.dockRise(450),1); assert.equal(C.dockRise(-10),0);
  let last=-1; for (let ms=0; ms<=450; ms+=50) { assert.ok(C.dockRise(ms) >= last); last=C.dockRise(ms); }
});
test('history cap', () => assert.equal(C.HISTORY_CAP, 120));
