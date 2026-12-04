import { STYLES, clusterStyleOf } from './rules/cluster.js';
/** What the person has chosen, and what each tap or key does. */
export function createApp({ now, settings, save }) {
  const view = { style: clusterStyleOf(settings.style), night: settings.night, demo: false, demoStart: 0, pickerOpen: false, pickerFirst: 0, pressedAt: [-1, -1, -1, -1], shownAt: now() };
  const keep = () => save({ style: view.style.id, night: view.night });
  const step = (i, by) => (i + by + STYLES.length) % STYLES.length;
  const dock = ['style', 'demo', 'night', 'full'];
  return {
    view,
    act(id) {
      if (dock.includes(id)) view.pressedAt[dock.indexOf(id)] = now();
      if (id === 'style') { view.pickerOpen = !view.pickerOpen; view.pickerFirst = 0; }
      else if (id === 'demo') { view.demo = !view.demo; view.demoStart = now(); }
      else if (id === 'night') { view.night = !view.night; keep(); }
      else if (id === 'close') view.pickerOpen = false;
      else if (id === 'back' || id === 'next') view.pickerFirst = step(view.pickerFirst, id === 'next' ? 1 : -1);
      else if (id === 'previous' || id === 'following') {
        const by = id === 'following' ? 1 : -1;
        if (view.pickerOpen) view.pickerFirst = step(view.pickerFirst, by);
        else { view.style = STYLES[step(STYLES.indexOf(view.style), by)]; keep(); }
      } else if (id.startsWith('pick:')) { view.style = clusterStyleOf(id.slice(5), view.style); view.pickerOpen = false; keep(); }
    },
  };
}
