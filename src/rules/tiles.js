// Port of Layout.kt, TileType.kt, DataRules.kt and the page rules in Store.kt.
export const SIZES = { SMALL: { cols: 1, rows: 1, label: 'Small' }, WIDE: { cols: 2, rows: 1, label: 'Wide' }, LARGE: { cols: 2, rows: 2, label: 'Large' }, XL: { cols: 3, rows: 2, label: 'Extra large' }, FULL: { cols: 4, rows: 2, label: 'Full screen' } };
const type = (label, hue, web = true) => ({ label, hue, web });
// App-only types are kept so a phone backup survives a round trip through the web.
export const TYPES = {
  CLOCK: type('Clock', 'INDIGO'), SPEED_DIAL: type('Speedometer dial', 'TEAL'), SPEED: type('Speed chart', 'TEAL'), TRIP: type('Trip distance', 'VIOLET'),
  AVERAGE: type('Average speed', 'MAGENTA'), MAX: type('Top speed', 'MAGENTA'), ALTITUDE: type('Altitude', 'MAGENTA'), COMPASS: type('Compass', 'GREEN'),
  WEATHER: type('Weather', 'BLUE'), MUSIC: type('Music', 'ORANGE', false), CALENDAR: type('Next event', 'BLUE', false),
  ODOMETER: type('Odometer', 'AMBER'), FUEL: type('Fuel and mileage', 'GREEN'), SERVICE: type('Next service', 'RED'), NOTES: type('Notes', 'VIOLET'),
  PHONE: type('Phone shortcut', 'TEAL'), MAPS: type('Maps shortcut', 'BLUE'), LAST_TRIP: type('Last trip', 'VIOLET'), EXPENSES: type('Spending this month', 'AMBER'),
  INDICES: type('Indices', 'INDIGO', false), BULLION: type('MCX bullion', 'OLIVE', false),
};
export const THEMES = {
  MIDNIGHT: { label: 'Midnight', base: '#07080C', primary: '#2DD4BF' }, CARBON: { label: 'Carbon black', base: '#000000', primary: '#E5E7EB' },
  CRIMSON: { label: 'Crimson sport', base: '#0C0405', primary: '#F43F5E' }, OCEAN: { label: 'Ocean', base: '#03101A', primary: '#38BDF8' },
  SUNSET: { label: 'Sunset', base: '#120812', primary: '#FB7185' }, FOREST: { label: 'Forest', base: '#04100A', primary: '#4ADE80' },
};
export const BACKDROPS = { GLOW: 'Soft glow', SOLID: 'Plain', GRADIENT: 'Gradient', CARBON: 'Carbon weave', GRID: 'Horizon grid', STARS: 'Stars' };
export const TILE_STYLES = { GLOW: 'Glow', CLASSIC: 'Classic' };
export const MAX_PAGES = 10, MAX_TILES = 8;
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
export function pack(sizes) {
  const used = [Array(4).fill(false), Array(4).fill(false)];
  return sizes.map(size => {
    const { cols, rows } = SIZES[size];
    for (let row = 0; row + rows <= 2; row++) for (let col = 0; col + cols <= 4; col++) {
      const cells = [];
      for (let r = row; r < row + rows; r++) for (let c = col; c < col + cols; c++) cells.push([r, c]);
      if (cells.every(([r, c]) => !used[r][c])) { for (const [r, c] of cells) used[r][c] = true; return { col, row, size }; }
    }
    return null;
  });
}
const page = (name, ...tiles) => ({ name, tiles: tiles.map(([t, size]) => ({ type: t, size })) });
export const defaultPages = () => [
  page('Home', ['CLOCK', 'WIDE'], ['WEATHER', 'WIDE'], ['SPEED', 'SMALL'], ['TRIP', 'SMALL'], ['COMPASS', 'SMALL'], ['MAPS', 'SMALL']),
  page('Drive', ['SPEED_DIAL', 'XL'], ['CLOCK', 'SMALL'], ['TRIP', 'SMALL']),
  page('Trip', ['SPEED', 'WIDE'], ['ALTITUDE', 'WIDE'], ['TRIP', 'SMALL'], ['AVERAGE', 'SMALL'], ['MAX', 'SMALL'], ['LAST_TRIP', 'SMALL']),
  page('Car', ['ODOMETER', 'SMALL'], ['FUEL', 'SMALL'], ['SERVICE', 'WIDE'], ['NOTES', 'WIDE'], ['EXPENSES', 'SMALL'], ['PHONE', 'SMALL']),
];
export function parsePages(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter(p => typeof p?.name === 'string' && Array.isArray(p.tiles)).slice(0, MAX_PAGES).map(p => ({
    name: p.name.slice(0, 100),
    tiles: p.tiles.filter(t => has(TYPES, t?.type) && has(SIZES, t?.size)).slice(0, 32).map(t => ({ type: t.type, size: t.size })),
  }));
}
export function economy(fills) {
  const sorted = [...fills].sort((a, b) => a.odometer - b.odometer), full = sorted.flatMap((f, i) => f.full ? [i] : []);
  if (full.length < 2) return null;
  const [from, to] = full.slice(-2), used = sorted.slice(from + 1, to + 1);
  const km = sorted[to].odometer - sorted[from].odometer, litres = used.reduce((s, f) => s + f.litres, 0);
  return km > 0 && litres > 0 ? { kmPerLitre: km / litres, costPerKm: used.reduce((s, f) => s + f.cost, 0) / km } : null;
}
export function isDueDate(s) {
  if (s === '') return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
}
const num = (v, max = 1e9) => typeof v === 'number' && v >= 0 && v <= max;
const time = v => num(v, 4102444800000);
const str = v => typeof v === 'string' && v.length <= 100000;
const flag = v => typeof v === 'boolean';
const opt = (v, check) => v === undefined || check(v);
const CHECKS = {
  fuel: j => time(j.at) && num(j.odometer) && num(j.litres) && num(j.cost) && flag(j.full),
  odometer: j => time(j.at) && num(j.km) && opt(j.gps, num),
  service: j => str(j.title) && opt(j.dueDate, v => typeof v === 'string' && isDueDate(v)) && opt(j.dueKm, num) && opt(j.notes, str) && opt(j.done, flag) && opt(j.doneAt, time),
  notes: j => str(j.text) && time(j.at),
  expenses: j => str(j.category) && time(j.at) && num(j.amount) && opt(j.note, str),
  trips: j => time(j.start) && time(j.end) && num(j.km) && num(j.movingMs, 4102444800000) && num(j.maxKmh),
};
export const LISTS = Object.keys(CHECKS);
export const validEntry = (list, j) => has(CHECKS, list) && j !== null && typeof j === 'object' && typeof j.id === 'string' && j.id.length > 0 && j.id.length <= 64 && CHECKS[list](j);
