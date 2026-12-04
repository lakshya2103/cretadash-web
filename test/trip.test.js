import test from 'node:test'; import assert from 'node:assert/strict';
import { TripRecorder, TRIP_IDLE_MS, isDueSoon, csvLine } from '../src/rules/trip.js';
test('records and ends after idle', () => {
  const r = new TripRecorder(); r.add(0,20,0); for (let i=1;i<=60;i++) r.add(i*1000,36,.01);
  assert.equal(r.expire(60000+TRIP_IDLE_MS), null);
  const t = r.expire(60001+TRIP_IDLE_MS);
  assert.ok(Math.abs(t.km-.6)<.001); assert.ok(Math.abs(t.km/(t.movingMs/3600000)-36)<.01); assert.equal(r.active, null);
});
test('ignores walking pace and tiny trips', () => {
  const r = new TripRecorder(); r.add(0,5,0); assert.equal(r.active, null);
  r.add(1000,20,0); r.add(2000,20,.1); assert.equal(r.finish(), null);
});
test('moving again after a long stop starts a new trip', () => {
  const r = new TripRecorder({start:0,lastMove:1000,km:2,movingMs:1000,maxKmh:40});
  assert.equal(r.add(1001+TRIP_IDLE_MS,30,.5).km, 2); assert.equal(r.active.km, 0);
});
test('reminders', () => {
  assert.ok(isDueSoon(7,null)); assert.ok(isDueSoon(-3,null)); assert.ok(isDueSoon(60,400));
  assert.ok(!isDueSoon(8,501)); assert.ok(!isDueSoon(null,null));
});
test('csv', () => assert.equal(csvLine('a','b,c','say "hi"','=1+1',-5), `a,"b,c","say ""hi""",'=1+1,-5`));
