// Logbook, trips and backup. Everything stays in this browser's storage.
import { LISTS, validEntry, parsePages } from '../rules/tiles.js';
import { TripRecorder } from '../rules/trip.js';
import { csvLine, isDueSoon } from '../rules/trip.js';
const PREFIX = 'cretadash.log.', MAX_TRIPS = 500;
const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
export function createLogbook(storage, now = () => Date.now()) {
  const raw = k => { try { return storage.getItem(PREFIX + k); } catch { return null; } };
  const put = (k, v) => { try { storage.setItem(PREFIX + k, v); return true; } catch { return false; } };
  const json = k => { try { return JSON.parse(raw(k)); } catch { return null; } };
  const cache = new Map();
  const damaged = new Set();
  const list = key => {
    if (!cache.has(key)) {
      const a = json(key), good = Array.isArray(a) ? a.filter(j => validEntry(key, j)) : [], text = raw(key);
      if (text !== null && (!Array.isArray(a) || good.length !== a.length)) damaged.add(key);
      cache.set(key, good);
    }
    return cache.get(key);
  };
  /** What is stored right now, so that a change made in another tab is built on, not lost. */
  const latest = key => { cache.delete(key); return list(key); };
  const write = (key, items) => {
    // Keep a copy of anything unreadable before it is written over.
    if (damaged.has(key) && !put(`${key}.damaged`, raw(key))) return false;
    if (!put(key, JSON.stringify(items))) return false;
    damaged.delete(key); cache.set(key, items); return true;
  };
  const storedKm = () => Number(json('gpsTotalKm')) || 0;
  let savedKm = storedKm(), pendingKm = 0;
  const totalKm = () => savedKm + pendingKm;
  const flushKm = () => { const next = storedKm() + pendingKm; if (put('gpsTotalKm', String(next))) { savedKm = next; pendingKm = 0; } };
  const saved = json('activeTrip');
  const recorder = new TripRecorder(saved && validEntry('trips', { ...saved, id: 'x', end: saved.lastMove }) ? saved : null);
  let savedAt = 0;
  const api = {
    list,
    save(key, item) {
      const entry = { ...item, id: item.id ?? newId() };
      return validEntry(key, entry) && write(key, [...latest(key).filter(x => x.id !== entry.id), entry]);
    },
    remove: (key, id) => write(key, latest(key).filter(x => x.id !== id)),
    gpsKm: totalKm,
    addGpsKm(km) { if (km > 0) pendingKm += km; if (pendingKm >= .05) flushKm(); },
    setOdometer(km) { flushKm(); return api.save('odometer', { km, at: now(), gps: totalKm() }); },
    /** Call when another tab has changed storage. */
    refresh() { cache.clear(); damaged.clear(); savedKm = storedKm(); },
    /** Another tab restored a backup: forget the trip in progress here. */
    dropTrip() { recorder.active = null; pendingKm = 0; },
    damaged: () => ['fuel', 'odometer', 'service', 'notes', 'expenses', 'trips'].filter(k => { list(k); return damaged.has(k) || raw(`${k}.damaged`) !== null; }),
    odometer() {
      const last = [...list('odometer')].sort((a, b) => b.at - a.at)[0];
      return last ? last.km + Math.max(0, totalKm() - (last.gps ?? totalKm())) : null;
    },
    daysLeft(item) {
      if (!item.dueDate) return null;
      const d = new Date(now()), today = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
      return Math.round((Date.parse(`${item.dueDate}T00:00:00Z`) - today) / 86400000);
    },
    kmLeft(item) { const o = api.odometer(); return item.dueKm === undefined || o === null ? null : item.dueKm - o; },
    dueSoon: item => isDueSoon(api.daysLeft(item), api.kmLeft(item)),
    dueText(item) {
      const days = api.daysLeft(item), left = api.kmLeft(item), parts = [];
      if (days !== null) parts.push(days < 0 ? `overdue by ${-days} d` : days === 0 ? 'due today' : `in ${days} days`);
      if (item.dueKm !== undefined) parts.push(left === null ? `at ${Math.trunc(item.dueKm)} km` : left < 0 ? `over by ${Math.trunc(-left)} km` : `${Math.trunc(left)} km left`);
      return parts.join('  ·  ');
    },
    upcoming() {
      const urgency = x => Math.min((api.daysLeft(x) ?? Infinity) * 30, api.kmLeft(x) ?? Infinity);
      return list('service').filter(x => !x.done).sort((a, b) => (urgency(a) - urgency(b)) || 0);
    },
    monthSpend() {
      const month = t => { const d = new Date(t); return d.getFullYear() * 12 + d.getMonth(); }, m = month(now());
      const sum = (key, field) => list(key).filter(x => month(x.at) === m).reduce((s, x) => s + x[field], 0);
      return { fuel: sum('fuel', 'cost'), other: sum('expenses', 'amount') };
    },
    /** Feed once a second with real GPS only. */
    drive(kmh, km) {
      const t = now(), done = recorder.add(t, kmh, km);
      if (done) api.save('trips', { start: done.start, end: done.lastMove, km: done.km, movingMs: done.movingMs, maxKmh: done.maxKmh });
      if (list('trips').length > MAX_TRIPS) write('trips', [...list('trips')].sort((a, b) => b.start - a.start).slice(0, MAX_TRIPS));
      if (done || t - savedAt >= 5000) { savedAt = t; put('activeTrip', JSON.stringify(recorder.active)); }
    },
    lastTrip: () => [...list('trips')].sort((a, b) => b.start - a.start)[0] ?? null,
    csv() {
      const date = t => new Date(t).toISOString(), rows = [csvLine('list', 'date', 'name', 'value', 'litres', 'cost', 'extra')];
      for (const x of list('fuel')) rows.push(csvLine('fuel', date(x.at), x.full ? 'full tank' : 'part fill', x.odometer, x.litres, x.cost, ''));
      for (const x of list('odometer')) rows.push(csvLine('odometer', date(x.at), '', x.km, '', '', ''));
      for (const x of list('service')) rows.push(csvLine('service', x.dueDate ?? '', x.title, x.dueKm ?? '', '', '', x.done ? 'done' : 'open'));
      for (const x of list('notes')) rows.push(csvLine('note', date(x.at), x.text, '', '', '', ''));
      for (const x of list('expenses')) rows.push(csvLine('expense', date(x.at), x.category, '', '', x.amount, x.note ?? ''));
      for (const x of list('trips')) rows.push(csvLine('trip', date(x.start), 'km', x.km, '', '', `max ${Math.round(x.maxKmh)} km/h`));
      return rows.join('\n');
    },
    backup(settings) {
      return JSON.stringify({ app: 'CretaDash', ...settings, gpsTotalKm: totalKm(), ...Object.fromEntries(LISTS.map(k => [k, list(k)])) }, null, 2);
    },
    /** Replaces the logbook. Throws, leaving everything as it was, if the file or storage fails. Returns the settings in the file. */
    restore(textValue) {
      const j = JSON.parse(textValue);
      if (j?.app !== 'CretaDash') throw new Error('This is not a CretaDash backup.');
      const pages = parsePages(j.pages);
      if (!pages.length) throw new Error('The backup has no pages.');
      const logs = LISTS.map(k => {
        const a = j[k] ?? (k === 'expenses' || k === 'trips' ? [] : null);
        if (!Array.isArray(a) || a.length > 20000 || !a.every(x => validEntry(k, x))) throw new Error(`The backup has a bad entry in ${k}.`);
        return [k, a];
      });
      if (!(typeof j.gpsTotalKm === 'number' && j.gpsTotalKm >= 0 && j.gpsTotalKm <= 1e9)) throw new Error('The backup has a bad distance.');
      const writes = [...logs.map(([k, a]) => [k, JSON.stringify(a)]), ['gpsTotalKm', String(j.gpsTotalKm)], ['activeTrip', 'null']];
      const before = writes.map(([k]) => [k, raw(k)]);
      if (!writes.every(([k, v]) => put(k, v))) {
        // Free all the new values first, otherwise the old ones may not fit back.
        for (const [k] of writes) { try { storage.removeItem(PREFIX + k); } catch { /* blocked */ } }
        const back = before.map(([k, v]) => v === null || put(k, v)).every(Boolean);
        cache.clear();
        throw new Error(back ? 'This browser’s storage is full or blocked. Nothing was changed.' : 'Storage failed part way. Restore your backup file again after freeing space.');
      }
      cache.clear(); damaged.clear(); savedKm = j.gpsTotalKm; pendingKm = 0; recorder.active = null;
      return { pages, theme: j.theme, backdrop: j.backdrop, tileStyle: j.tileStyle, clusterStyle: j.clusterStyle };
    },
  };
  return api;
}
