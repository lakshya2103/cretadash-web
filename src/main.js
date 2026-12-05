import { demoSpeed } from './rules/cluster.js';
import { economy } from './rules/tiles.js';
import { createGeo } from './sources/geo.js';
import { createWeather } from './sources/weather.js';
import { pickState } from './state/speed.js';
import { createLogbook } from './state/logbook.js';
import { load, save } from './state/store.js';
import { drawCluster } from './paint/cluster.js';
import { drawTiles } from './paint/tiles.js';
import { createPanel } from './ui/panel.js';
import { openCustomise } from './ui/customise.js';
import { openGarage } from './ui/garage.js';
import { createApp } from './app.js';
import { offline } from './pwa.js';

const canvas = document.getElementById('screen'), ctx = canvas.getContext('2d');
let storage = null; try { storage = window.localStorage; } catch { /* blocked */ }
const geo = createGeo(), drive = pickState(), book = createLogbook(storage);
const weather = createWeather((...a) => fetch(...a));
const app = createApp({ now: () => performance.now(), settings: load(storage), save: s => save(storage, s) });
const panel = createPanel(document.getElementById('panel'));
let hits = [], permission = 'asking', lock = null, countedKm = 0, countedAt = 0;
// Only one open tab adds distance and trips; another takes over when it closes.
let recording = !navigator.locks;
navigator.locks?.request('cretadash-record', () => { book.refresh(); recording = true; return new Promise(() => {}); });
addEventListener('storage', e => {
  book.refresh();
  if (e.key === 'cretadash.log.activeTrip' && e.newValue === 'null') book.dropTrip();
  if (e.key === 'cretadash.v1') app.sync(load(storage));
});

const messages = {
  asking: 'Allow location to see your speed, or tap DEMO.',
  denied: 'Location is blocked. Allow it in the browser’s site settings, or tap DEMO.',
  unsupported: 'This browser cannot give a location. Tap DEMO.',
  unavailable: 'Waiting for a GPS signal…', granted: '',
};
if (!navigator.geolocation || !window.isSecureContext) permission = 'unsupported';
else navigator.geolocation.watchPosition(
  p => { permission = 'granted'; geo.accept(p); },
  e => { permission = e.code === 1 ? 'denied' : 'unavailable'; },
  { enableHighAccuracy: true, maximumAge: 0 });

async function keepAwake() {
  try { if (document.visibilityState === 'visible' && !lock) { lock = await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => { lock = null; }); } } catch { /* not allowed */ }
}
document.addEventListener('visibilitychange', keepAwake);

/** Once a second, from real GPS only, whatever screen is showing. */
function record() {
  const reading = geo.reading(), real = drive.real;
  real.sample(reading?.kmh ?? null);
  const t = performance.now();
  if (t - countedAt < 1000) return;
  countedAt = t;
  if (!recording) { countedKm = real.tripKm; return; }
  const km = Math.max(0, real.tripKm - countedKm); countedKm = real.tripKm;
  book.addGpsKm(km); book.drive(reading?.kmh ?? 0, km);
  if (reading && !app.view.demo && app.view.pages.some(p => p.tiles.some(x => x.type === 'WEATHER'))) weather.refresh(reading.latitude, reading.longitude);
}
setInterval(record, 250);

function act(id) {
  keepAwake();
  if (id === 'full') {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  } else if (id === 'customise') openCustomise(panel, app);
  else if (id === 'garage' || id.startsWith('garage:')) openGarage(panel, { book, app }, id.slice(7));
  else if (id === 'maps') window.open('https://www.google.com/maps', '_blank', 'noopener,noreferrer');
  else if (id === 'phone') location.href = 'tel:';
  else if (id === 'resetTrip') { if (confirm('Reset the trip, average and top speed?')) { drive(app.view.demo).reset(); if (!app.view.demo) countedKm = 0; } }
  else app.act(id);
}
let down = null;
canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointercancel', () => { down = null; });
canvas.addEventListener('pointerup', e => {
  if (!down) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y; down = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) return act(dx < 0 ? 'following' : 'previous');
  if (Math.hypot(dx, dy) > 20) return;
  const area = canvas.getBoundingClientRect(), x = e.clientX - area.left, y = e.clientY - area.top;
  const hit = hits.find(h => x >= h.l && x <= h.r && y >= h.t && y <= h.b);
  if (hit) act(hit.id); else app.act('close');
});
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (panel.isOpen()) { if (e.key === 'Escape') panel.close(); return; }
  const id = { s: 'style', d: 'demo', n: 'night', f: 'full', g: 'garage', c: 'customise', Escape: 'close', ArrowLeft: 'previous', ArrowRight: 'following', ArrowUp: 'stylePrevious', ArrowDown: 'styleNext' }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (id) act(id);
});

function frame() {
  const dpr = window.devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const t = performance.now(), view = app.view, reading = geo.reading(), state = drive(view.demo);
  const kmh = view.demo ? demoSpeed(t - view.demoStart) : reading?.kmh ?? null;
  if (view.demo) state.sample(kmh);
  const heading = view.demo ? (t / 100) % 360 : reading?.headingDeg ?? null;
  const figures = { speed: kmh, history: state.history, tripKm: state.tripKm, maxKmh: state.maxKmh, avgKmh: state.avgKmh(), movingMs: state.movingMs, heading };
  if (app.onCluster()) {
    hits = drawCluster(ctx, w, h, { ...view, ...figures, t, now: new Date(), ageMs: view.demo ? 0 : reading?.ageMs ?? null,
      message: view.demo ? '' : permission === 'granted' ? (reading ? '' : messages.unavailable) : messages[permission] });
  } else {
    const spend = book.monthSpend(), source = view.demo ? 'DEMO' : reading ? 'GPS' : permission === 'denied' ? 'LOCATION BLOCKED' : 'NO SIGNAL';
    hits = drawTiles(ctx, w, h, view, { ...figures, source, demo: view.demo, altitude: view.demo ? null : reading?.altitude ?? null,
      weather: view.demo ? null : weather.current(), odometer: book.odometer(), economy: economy(book.list('fuel')), spend, lastTrip: book.lastTrip(),
      service: book.upcoming().slice(0, 3).map(x => ({ title: x.title, due: book.dueText(x), soon: book.dueSoon(x) })),
      notes: [...book.list('notes')].sort((a, b) => b.at - a.at).slice(0, 4).map(n => n.text.replace(/\s+/g, ' ')) }, new Date());
  }
  requestAnimationFrame(frame);
}
keepAwake();
offline(document.getElementById('update'));
requestAnimationFrame(frame);
