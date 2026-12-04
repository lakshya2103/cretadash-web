import test from 'node:test'; import assert from 'node:assert/strict';
import { createApp } from '../src/app.js'; import { load, save } from '../src/state/store.js';
const make = (settings = { style: 'HYPER', night: false }) => { const saved = []; return { saved, app: createApp({ now: () => 5000, settings, save: s => saved.push(s) }) }; };
test('picking a style saves it and closes the sheet', () => {
  const { app, saved } = make(); app.act('style'); assert.ok(app.view.pickerOpen);
  app.act('pick:NEON'); assert.equal(app.view.style.id, 'NEON'); assert.ok(!app.view.pickerOpen); assert.equal(saved.at(-1).style, 'NEON');
});
test('demo and night toggle; demo is never saved', () => {
  const { app, saved } = make(); app.act('demo'); assert.ok(app.view.demo); assert.equal(app.view.demoStart, 5000);
  app.act('night'); assert.deepEqual(saved.at(-1), { style: 'HYPER', night: true });
});
test('arrows cycle styles, or scroll the open sheet', () => {
  const { app } = make(); app.act('previous'); assert.equal(app.view.style.id, 'NEON'); app.act('following'); assert.equal(app.view.style.id, 'HYPER');
  app.act('style'); app.act('back'); assert.equal(app.view.pickerFirst, 5); assert.equal(app.view.style.id, 'HYPER');
});
test('corrupt or blocked storage falls back to defaults', () => {
  const d = { style: 'HYPER', night: false };
  assert.deepEqual(load({ getItem: () => '{oops' }), d); assert.deepEqual(load(null), d);
  assert.deepEqual(load({ getItem: () => 'null' }), d); assert.deepEqual(load({ getItem: () => '{"style":"X","night":"yes"}' }), d);
  assert.doesNotThrow(() => save({ setItem() { throw new Error('full'); } }, d));
});
import { pickState } from '../src/state/speed.js';
test('demo figures are kept apart so the real trip survives', () => {
  const drive = pickState(); const real = drive(false); real.tripKm = 12;
  const demo = drive(true); assert.notEqual(demo, real); demo.tripKm = 3;
  assert.equal(drive(false).tripKm, 12); assert.equal(drive(true).tripKm, 0);
});
