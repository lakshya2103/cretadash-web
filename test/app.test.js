import test from 'node:test'; import assert from 'node:assert/strict';
import { createApp } from '../src/app.js'; import { load, save } from '../src/state/store.js';
const make = (settings = { style: 'HYPER', night: false }) => { const saved = []; return { saved, app: createApp({ now: () => 5000, settings, save: s => saved.push(s) }) }; };
test('picking a style saves it and closes the sheet', () => {
  const { app, saved } = make(); app.act('style'); assert.ok(app.view.pickerOpen);
  app.act('pick:NEON'); assert.equal(app.view.style.id, 'NEON'); assert.ok(!app.view.pickerOpen); assert.equal(saved.at(-1).style, 'NEON');
});
test('demo and night toggle; demo is never saved', () => {
  const { app, saved } = make(); app.act('demo'); assert.ok(app.view.demo); assert.equal(app.view.demoStart, 5000);
  app.act('night'); assert.equal(saved.at(-1).night, true); assert.ok(!('demo' in saved.at(-1)));
});
test('up and down cycle styles, or scroll the open sheet', () => {
  const { app } = make(); app.act('stylePrevious'); assert.equal(app.view.style.id, 'NEON'); app.act('styleNext'); assert.equal(app.view.style.id, 'HYPER');
  app.act('style'); app.act('back'); assert.equal(app.view.pickerFirst, 5); assert.equal(app.view.style.id, 'HYPER');
});
test('corrupt or blocked storage falls back to defaults', () => {
  const d = load(null); assert.equal(d.style, 'HYPER'); assert.equal(d.pages.length, 4);
  assert.deepEqual(load({ getItem: () => '{oops' }), d); assert.deepEqual(load({ getItem: () => '{"pages":[],"theme":"constructor"}' }), d);
  assert.deepEqual(load({ getItem: () => 'null' }), d); assert.deepEqual(load({ getItem: () => '{"style":"X","night":"yes"}' }), d);
  assert.doesNotThrow(() => save({ setItem() { throw new Error('full'); } }, d));
});
import { pickState } from '../src/state/speed.js';
test('demo figures are kept apart so the real trip survives', () => {
  const drive = pickState(); const real = drive(false); real.tripKm = 12;
  const demo = drive(true); assert.notEqual(demo, real); demo.tripKm = 3;
  assert.equal(drive(false).tripKm, 12); assert.equal(drive(true).tripKm, 0);
});
test('pages: the cluster is last, swiping stops at the ends and closes the sheet', () => {
  const { app } = make(); assert.equal(app.view.page, 0); app.act('previous'); assert.equal(app.view.page, 0);
  for (let i = 0; i < 9; i++) app.act('following'); assert.equal(app.view.page, 4); assert.ok(app.onCluster());
  app.act('style'); app.act('previous'); app.act('close'); app.act('home'); assert.equal(app.view.page, 0); assert.ok(!app.view.pickerOpen);
});
test('editing pages keeps limits and the current page valid', () => {
  const { app, saved } = make(); for (let i = 0; i < 20; i++) app.edit(p => p.push({ name: 'n', tiles: [] }));
  assert.equal(app.view.pages.length, 10); app.go(10); app.edit(p => p.splice(1)); assert.equal(app.view.page, 1);
  app.edit(p => p.splice(0)); assert.equal(app.view.pages.length, 1); assert.equal(saved.at(-1).pages.length, 1);
});
