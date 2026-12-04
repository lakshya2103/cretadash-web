// Offline support. The deploy step replaces 'dev' with the commit, so each release gets a new cache.
const VERSION = 'dev';
const CACHE = `cretadash-${VERSION}`;
const FILES = [
  './',
  'index.html',
  'style.css',
  'manifest.webmanifest',
  'src/app.js',
  'src/main.js',
  'src/paint/cluster.js',
  'src/paint/dials.js',
  'src/paint/kit.js',
  'src/paint/tiles.js',
  'src/rules/cluster.js',
  'src/rules/glow.js',
  'src/rules/tiles.js',
  'src/rules/trip.js',
  'src/sources/geo.js',
  'src/sources/weather.js',
  'src/state/logbook.js',
  'src/state/speed.js',
  'src/state/store.js',
  'src/ui/customise.js',
  'src/ui/dom.js',
  'src/ui/garage.js',
  'src/ui/panel.js',
  'src/pwa.js',
  'icons/apple-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon.svg',
  'icons/maskable-512.png',
];
const home = () => self.registration.scope;
const address = f => new URL(f, home()).href;

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(address(f), { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(names => Promise.all(names.filter(n => n.startsWith('cretadash-') && n !== CACHE).map(n => caches.delete(n))))
  .then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });
// Only this app's own files are answered; weather and everything else goes to the network untouched.
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(home())) return;
  const key = request.mode === 'navigate' ? home() : request.url;
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit ?? fetch(request)));
});
