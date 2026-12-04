import { clusterStyleOf } from '../rules/cluster.js';
import { parsePages, defaultPages, THEMES, BACKDROPS, TILE_STYLES } from '../rules/tiles.js';
const KEY = 'cretadash.v1';
const pick = (value, options, fallback) => typeof value === 'string' && (Object.hasOwn(options, value) || value === 'PHOTO' && options === BACKDROPS) ? value : fallback;
/** Any settings object, from storage or a backup, made safe. Unknown values keep the fallback. */
export function clean(raw, fallback = { style: 'HYPER', night: false, theme: 'MIDNIGHT', backdrop: 'GLOW', tileStyle: 'GLOW', pages: defaultPages() }) {
  const pages = parsePages(raw?.pages);
  return {
    style: clusterStyleOf(raw?.style, clusterStyleOf(fallback.style)).id,
    night: typeof raw?.night === 'boolean' ? raw.night : fallback.night,
    theme: pick(raw?.theme, THEMES, fallback.theme), backdrop: pick(raw?.backdrop, BACKDROPS, fallback.backdrop),
    tileStyle: pick(raw?.tileStyle, TILE_STYLES, fallback.tileStyle), pages: pages.length ? pages : fallback.pages,
  };
}
export function load(storage) {
  let raw = null; try { raw = JSON.parse(storage.getItem(KEY)); } catch { /* missing, blocked or corrupt */ }
  return clean(raw);
}
export function save(storage, settings) {
  try { storage.setItem(KEY, JSON.stringify(settings)); return true; } catch { return false; }
}
