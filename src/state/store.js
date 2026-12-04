import { clusterStyleOf } from '../rules/cluster.js';
const KEY = 'cretadash.v1';
export function load(storage) {
  let raw = null; try { raw = JSON.parse(storage.getItem(KEY)); } catch { /* missing, blocked or corrupt */ }
  return { style: clusterStyleOf(raw?.style).id, night: raw?.night === true };
}
export function save(storage, { style, night }) {
  try { storage.setItem(KEY, JSON.stringify({ style, night })); } catch { /* blocked or full: keep running */ }
}
