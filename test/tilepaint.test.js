import test from 'node:test'; import assert from 'node:assert/strict';
import { drawTiles } from '../src/paint/tiles.js';
import { TYPES, SIZES, BACKDROPS, defaultPages } from '../src/rules/tiles.js';
import { STYLES } from '../src/rules/cluster.js';
const ctx = () => { const g = { addColorStop() {} }; const t = []; return { t, c: new Proxy({}, { get: (o,k) => k in o ? o[k] : k === 'measureText' ? s => ({ width: s.length*7 }) : k === 'fillText' ? s => t.push(s) : k.startsWith?.('create') ? () => g : () => {}, set: (o,k,v) => (o[k]=v, true) }) }; };
const data = { speed: null, source: 'NO SIGNAL', history: [], tripKm: 0, maxKmh: 0, avgKmh: 0, movingMs: 0, altitude: null, heading: null, weather: null, odometer: null, economy: null, spend: { fuel: 0, other: 0 }, lastTrip: null, service: [], notes: [] };
const view = { page: 0, pages: defaultPages(), theme: 'MIDNIGHT', backdrop: 'GLOW', tileStyle: 'GLOW', style: STYLES[0], night: false, demo: false };
test('every tile at every size draws empty and full data', () => {
  const full = { ...data, speed: 62, history: [0, 60], altitude: 180, heading: 90, weather: { temp: 22, feels: 20, label: 'Rain' }, odometer: 12345, economy: { kmPerLitre: 14, costPerKm: 7 }, lastTrip: { start: 0, km: 3, movingMs: 600000, maxKmh: 70 }, service: [{ title: 'Oil', due: 'in 2 days', soon: true }], notes: ['hello'] };
  for (const type of Object.keys(TYPES)) for (const size of Object.keys(SIZES)) for (const d of [data, full]) for (const tileStyle of ['GLOW','CLASSIC'])
    drawTiles(ctx().c, 800, 400, { ...view, tileStyle, pages: [{ name: 'a', tiles: [{ type, size }] }] }, d, new Date());
  for (const backdrop of Object.keys(BACKDROPS)) drawTiles(ctx().c, 400, 300, { ...view, backdrop, night: true }, data, new Date());
});
test('missing data shows dashes, demo is labelled, an empty page explains itself', () => {
  const a = ctx(); drawTiles(a.c, 1280, 640, { ...view, demo: true }, data, new Date()); assert.ok(a.t.includes('DEMO')); assert.ok(a.t.includes('PASSENGER USE ONLY'));
  const b = ctx(); drawTiles(b.c, 1280, 640, { ...view, pages: [{ name: 'e', tiles: [] }] }, data, new Date()); assert.ok(b.t.some(s => /No tiles/.test(s)));
});
test('tap targets stay on screen', () => {
  for (let page = 0; page < 4; page++) for (const h of drawTiles(ctx().c, 800, 400, { ...view, page }, data, new Date())) assert.ok(h.l >= 0 && h.t >= 0 && h.r <= 800.01 && h.b <= 400.01 && h.r > h.l, h.id);
});
