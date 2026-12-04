/** Small DOM helpers. Text is only ever set as text, never as HTML. */
export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(c => c !== null && c !== undefined));
  return node;
}
export const button = (label, onclick, className = '') => el('button', { type: 'button', textContent: label, onclick, className });
export function field(label, props) {
  const input = el(props.tag ?? 'input', Object.fromEntries(Object.entries(props).filter(([k]) => k !== 'tag')));
  return { input, node: el('label', {}, el('span', { textContent: label }), input) };
}
export function select(options, value, onchange) {
  const node = el('select', {}, ...Object.entries(options).map(([v, label]) => el('option', { value: v, textContent: label })));
  node.value = value; node.onchange = () => onchange(node.value);
  return node;
}
export function download(name, textValue, mime) {
  const url = URL.createObjectURL(new Blob([textValue], { type: mime }));
  el('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
