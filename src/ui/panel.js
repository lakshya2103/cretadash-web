import { el, button } from './dom.js';
/** A full-screen sheet over the canvas. */
export function createPanel(root) {
  let render = null;
  const api = {
    isOpen: () => !root.hidden,
    open(title, draw) {
      render = () => {
        const top = root.scrollTop, body = el('div', { className: 'body' });
        draw(body, render);
        root.replaceChildren(el('header', {}, el('h1', { textContent: title }), button('Done', api.close, 'primary')), body);
        root.scrollTop = top;
      };
      root.hidden = false; root.scrollTop = 0; render(); root.querySelector('button')?.focus();
    },
    close() { root.hidden = true; root.replaceChildren(); },
  };
  return api;
}
