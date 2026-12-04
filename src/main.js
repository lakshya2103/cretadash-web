import { STYLES, clusterStyleOf, demoSpeed } from './rules/cluster.js';
import { createGeo } from './sources/geo.js';
import { pickState } from './state/speed.js';
import { drawCluster } from './paint/cluster.js';
import { load, save } from './state/store.js';
import { createApp } from './app.js';

const canvas = document.getElementById('screen'), ctx = canvas.getContext('2d');
const geo = createGeo(), drive = pickState();
let storage = null; try { storage = window.localStorage; } catch { /* blocked */ }
const app = createApp({ now: () => performance.now(), settings: load(storage), save: s => save(storage, s) });
let hits = [], permission = 'asking', lock = null;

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

function act(id) {
  keepAwake();
  if (id === 'full') {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  } else app.act(id);
}
canvas.addEventListener('pointerup', e => {
  const hit = hits.find(h => e.clientX >= h.l && e.clientX <= h.r && e.clientY >= h.t && e.clientY <= h.b);
  if (hit) act(hit.id); else app.act('close');
});
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const id = { s: 'style', d: 'demo', n: 'night', f: 'full', Escape: 'close', ArrowLeft: 'previous', ArrowRight: 'following' }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (id) act(id);
});

function frame() {
  const dpr = window.devicePixelRatio || 1, w = window.innerWidth, h = window.innerHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const t = performance.now(), view = app.view, reading = geo.reading();
  const speed = drive(view.demo);
  const kmh = view.demo ? demoSpeed(t - view.demoStart) : reading?.kmh ?? null;
  speed.sample(kmh);
  hits = drawCluster(ctx, w, h, {
    ...view, t, now: new Date(), speed: kmh, ageMs: view.demo ? 0 : reading?.ageMs ?? null,
    heading: view.demo ? ((t / 100) % 360) : reading?.headingDeg ?? null,
    history: speed.history, tripKm: speed.tripKm, maxKmh: speed.maxKmh, avgKmh: speed.avgKmh(), movingMs: speed.movingMs,
    message: view.demo ? '' : permission === 'granted' ? (reading ? '' : messages.unavailable) : messages[permission],
  });
  requestAnimationFrame(frame);
}
keepAwake();
requestAnimationFrame(frame);
