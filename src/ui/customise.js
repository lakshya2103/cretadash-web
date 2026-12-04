import { TYPES, SIZES, THEMES, BACKDROPS, TILE_STYLES, MAX_PAGES, MAX_TILES, pack, defaultPages } from '../rules/tiles.js';
import { STYLES } from '../rules/cluster.js';
import { el, button, select, field } from './dom.js';
const labels = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.label ?? v]));
export function openCustomise(panel, app) {
  let index = Math.min(app.view.page, app.view.pages.length - 1);
  panel.open('Customise', (body, redraw) => {
    const view = app.view; index = Math.min(index, view.pages.length - 1);
    const page = view.pages[index], change = f => { app.edit(f); redraw(); };
    const choose = (label, options, value, key) => el('label', {}, el('span', { textContent: label }), select(options, value, v => { app.set(key, v); redraw(); }));
    const move = (list, i, by) => { const j = i + by; if (j >= 0 && j < list.length) [list[i], list[j]] = [list[j], list[i]]; };
    const name = field('Page name', { value: page.name, maxLength: 40 });
    name.input.onchange = () => change(p => { p[index].name = name.input.value.trim() || 'Page'; });
    const fits = pack(page.tiles.map(t => t.size));
    const web = Object.fromEntries(Object.entries(TYPES).filter(([, t]) => t.web).map(([k, t]) => [k, t.label]));
    let adding = 'CLOCK';
    body.append(
      el('h2', { textContent: 'Look' }),
      el('div', { className: 'row' }, choose('Tile style', TILE_STYLES, view.tileStyle, 'tileStyle'), choose('Theme', labels(THEMES), view.theme, 'theme'),
        choose('Background', BACKDROPS, view.backdrop === 'PHOTO' ? 'GLOW' : view.backdrop, 'backdrop'), choose('Cluster style', Object.fromEntries(STYLES.map(s => [s.id, s.label])), view.style.id, 'style')),
      el('h2', { textContent: 'Pages' }),
      el('div', { className: 'row' }, el('label', {}, el('span', { textContent: 'Editing' }), select(Object.fromEntries(view.pages.map((p, i) => [i, `${i + 1}. ${p.name}`])), String(index), v => { index = Number(v); redraw(); })), name.node),
      el('div', { className: 'row' },
        view.pages.length < MAX_PAGES ? button('Add page', () => { index = view.pages.length; change(p => p.push({ name: 'New page', tiles: [] })); }) : null,
        button('Move earlier', () => { if (index > 0) { const i = index--; change(p => move(p, i, -1)); } }),
        button('Move later', () => { if (index < view.pages.length - 1) { const i = index++; change(p => move(p, i, 1)); } }),
        view.pages.length > 1 ? button('Delete page', () => { if (confirm(`Delete the page “${page.name}”?`)) change(p => p.splice(index, 1)); }, 'danger') : null,
        button('Reset all pages', () => { if (confirm('Replace your pages with the default ones?')) { index = 0; change(p => p.splice(0, p.length, ...defaultPages())); } }, 'danger')),
      el('h2', { textContent: 'Tiles on this page' }),
      ...page.tiles.map((t, i) => el('div', { className: 'item' },
        el('div', {}, el('strong', { textContent: TYPES[t.type].label }), el('small', { textContent: !fits[i] ? 'Does not fit: make a tile smaller or remove one' : TYPES[t.type].web ? '' : 'Only in the phone app' })),
        select(labels(SIZES), t.size, v => change(p => { p[index].tiles[i].size = v; })),
        button('↑', () => change(p => move(p[index].tiles, i, -1))), button('↓', () => change(p => move(p[index].tiles, i, 1))),
        button('Remove', () => change(p => p[index].tiles.splice(i, 1)), 'danger'))),
      page.tiles.length < MAX_TILES ? el('div', { className: 'row' }, select(web, adding, v => { adding = v; }), button('Add tile', () => change(p => p[index].tiles.push({ type: adding, size: 'SMALL' })), 'primary')) : el('p', { textContent: 'This page is full.' }),
      app.saveFailed() ? el('p', { className: 'warn', textContent: 'This browser could not save your changes.' }) : null);
  });
}
