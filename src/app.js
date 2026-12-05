import { STYLES, clusterStyleOf, pageSlots } from './rules/cluster.js';
import { defaultPages, MAX_PAGES } from './rules/tiles.js';
import { clean } from './state/store.js';
/** What the person has chosen, and what each tap or key does. */
export function createApp({ now, settings, save }) {
  const s = clean(settings);
  const view = { ...s, style: clusterStyleOf(s.style), page: 0, demo: false, demoStart: 0, pickerOpen: false, pickerFirst: 0, pressedAt: [-1, -1, -1, -1, -1], shownAt: now() };
  const current = () => ({ style: view.style.id, night: view.night, theme: view.theme, backdrop: view.backdrop, tileStyle: view.tileStyle, pages: view.pages });
  let failed = false;
  const keep = () => { failed = save(current()) === false; };
  const step = (i, by) => (i + by + STYLES.length) % STYLES.length;
  const dock = ['style', 'demo', 'night', 'full', 'home'];
  const onCluster = () => view.page === view.pages.length;
  const go = page => {
    const next = Math.min(pageSlots(view.pages.length) - 1, Math.max(0, page));
    if (next === view.pages.length && !onCluster()) view.shownAt = now();
    view.page = next; view.pickerOpen = false;
  };
  const api = {
    view, onCluster, go, current, saveFailed: () => failed,
    /** Another tab saved settings: show them without writing back. */
    sync(raw) { const next = clean(raw, current()), was = onCluster(); Object.assign(view, next, { style: clusterStyleOf(next.style) }); view.page = was ? view.pages.length : Math.min(view.page, view.pages.length); },
    set(key, value) { Object.assign(view, { [key]: key === 'style' ? clusterStyleOf(value, view.style) : value }); keep(); },
    edit(change) {
      const pages = structuredClone(view.pages); change(pages);
      const was = onCluster();
      view.pages = pages.length ? pages.slice(0, MAX_PAGES) : defaultPages().slice(0, 1);
      view.page = was ? view.pages.length : Math.min(view.page, view.pages.length);
      keep();
    },
    replace(raw) { const next = clean(raw, current()); Object.assign(view, next, { style: clusterStyleOf(next.style), page: 0 }); keep(); },
    act(id) {
      if (dock.includes(id)) view.pressedAt[dock.indexOf(id)] = now();
      if (id === 'style') { if (!onCluster()) go(view.pages.length); view.pickerOpen = !view.pickerOpen; view.pickerFirst = 0; }
      else if (id === 'demo') { view.demo = !view.demo; view.demoStart = now(); }
      else if (id === 'night') { view.night = !view.night; keep(); }
      else if (id === 'home') go(0);
      else if (id === 'cluster') go(view.pages.length);
      else if (id === 'close') view.pickerOpen = false;
      else if (id === 'back' || id === 'next') view.pickerFirst = step(view.pickerFirst, id === 'next' ? 1 : -1);
      else if (['previous', 'following', 'stylePrevious', 'styleNext'].includes(id)) {
        const by = id === 'following' || id === 'styleNext' ? 1 : -1;
        if (view.pickerOpen) view.pickerFirst = step(view.pickerFirst, by);
        else if (id.startsWith('style')) { view.style = STYLES[step(STYLES.indexOf(view.style), by)]; keep(); }
        else go(view.page + by);
      } else if (id.startsWith('page:')) go(Number(id.slice(5)));
      else if (id.startsWith('pick:')) { view.style = clusterStyleOf(id.slice(5), view.style); view.pickerOpen = false; keep(); }
    },
  };
  return api;
}
