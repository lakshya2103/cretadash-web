import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const walk = d => fs.readdirSync(new URL(`../${d}`, import.meta.url), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]);
function worker(cached = {}) {
  const on = {}, stores = new Map(Object.entries(cached)), added = [], state = { skipped: false };
  const caches = { open: async n => { if (!stores.has(n)) stores.set(n, new Map()); const m = stores.get(n); return { addAll: async r => { for (const q of r) { added.push(q); m.set(q.url, `cached ${q.url}`); } }, match: async k => m.get(typeof k === 'string' ? k : k.url) }; }, keys: async () => [...stores.keys()], delete: async n => stores.delete(n) };
  const self = { addEventListener: (t, f) => { on[t] = f; }, skipWaiting: () => { state.skipped = true; }, clients: { claim: async () => {} }, registration: { scope: 'https://x.io/app/' }, location: { origin: 'https://x.io' } };
  class Request { constructor(url, o = {}) { this.url = new URL(url, 'https://x.io/app/').href; Object.assign(this, o); } }
  new Function('self', 'caches', 'fetch', 'Request', 'URL', read('sw.js'))(self, caches, async r => `network ${r.url}`, Request, URL);
  const run = async (t, e = {}) => { let p; on[t]({ ...e, waitUntil: x => { p = x; }, respondWith: x => { p = x; } }); return p; };
  return { run, stores, added, state, Request };
}
test('every shipped file is precached, with relative paths', () => {
  const list = JSON.parse(read('sw.js').match(/const FILES = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"').replace(/,\s*\]/, ']'));
  const shipped = ['index.html', 'style.css', 'manifest.webmanifest', ...walk('src'), ...walk('icons')];
  assert.deepEqual([...list].sort(), ['./', ...shipped].sort());
});
test('manifest is relative, landscape and has the icons', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.name, 'CretaDash'); assert.equal(m.display, 'standalone'); assert.equal(m.orientation, 'landscape'); assert.equal(m.start_url, './'); assert.equal(m.scope, './');
  assert.ok(m.icons.some(i => i.sizes === '192x192') && m.icons.some(i => i.sizes === '512x512' && i.purpose === 'maskable'));
  for (const i of m.icons) assert.ok(fs.existsSync(new URL(`../${i.src}`, import.meta.url)), i.src);
});
test('install fetches fresh copies and does not take over by itself', async () => {
  const w = worker(); await w.run('install'); assert.ok(w.added.length > 10 && w.added.every(r => r.cache === 'reload')); assert.ok(!w.state.skipped);
  await w.run('message', { data: 'update' }); assert.ok(w.state.skipped);
});
test('activate removes only old CretaDash caches', async () => {
  const w = worker({ 'cretadash-old': new Map(), 'another-app': new Map() }); await w.run('install'); await w.run('activate');
  assert.deepEqual([...w.stores.keys()].sort(), ['another-app', 'cretadash-dev']);
});
test('own files come from the cache; other sites are left alone', async () => {
  const w = worker(); await w.run('install');
  assert.equal(await w.run('fetch', { request: { method: 'GET', url: 'https://x.io/app/style.css' } }), 'cached https://x.io/app/style.css');
  assert.equal(await w.run('fetch', { request: { method: 'GET', mode: 'navigate', url: 'https://x.io/app/?a=1' } }), 'cached https://x.io/app/');
  assert.equal(await w.run('fetch', { request: { method: 'GET', url: 'https://api.open-meteo.com/v1' } }), undefined);
  assert.equal(await w.run('fetch', { request: { method: 'GET', url: 'https://x.io/other-repo/a.js' } }), undefined);
});
