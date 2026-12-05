import { economy } from '../rules/tiles.js';
import { el, button, field, select, download } from './dom.js';
const TABS = { fuel: 'Fuel', odometer: 'Odometer', service: 'Service', notes: 'Notes', expenses: 'Spending', trips: 'Trips', data: 'Backup' };
const day = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const number = (label, extra = {}) => field(label, { type: 'number', min: 0, step: 'any', inputMode: 'decimal', ...extra });
export function openGarage(panel, { book, app }, start = 'fuel') {
  let tab = Object.hasOwn(TABS, start) ? start : 'fuel', message = '';
  panel.open('Garage', (body, redraw) => {
    const say = m => { message = m; redraw(); };
    const done = ok => say(ok ? 'Saved.' : 'Not saved. Check the values, and that this browser allows storage.');
    const form = (fields, label, submit) => {
      const f = el('form', { className: 'row' }, ...fields.map(x => x.node ?? x), el('button', { type: 'submit', textContent: label, className: 'primary' }));
      f.onsubmit = e => { e.preventDefault(); submit(); };
      return f;
    };
    const items = (key, rows, empty) => rows.length ? rows.map(([x, title, sub, extra]) => el('div', { className: 'item' },
      el('div', {}, el('strong', { textContent: title }), el('small', { textContent: sub })), extra ?? null,
      button('Delete', () => { if (confirm('Delete this entry?')) { book.remove(key, x.id); say('Deleted.'); } }, 'danger'))) : [el('p', { textContent: empty })];
    const newest = (key, by = 'at') => [...book.list(key)].sort((a, b) => b[by] - a[by]);
    const num = i => i.input.value === '' ? NaN : Number(i.input.value);
    body.append(el('nav', { className: 'row' }, ...Object.entries(TABS).map(([k, label]) => button(label, () => { tab = k; message = ''; redraw(); }, k === tab ? 'primary' : ''))),
      el('p', { className: 'warn', textContent: message, role: 'status' }));
    if (book.damaged().length) body.append(el('p', { className: 'warn', textContent: `Some stored entries could not be read (${book.damaged().join(', ')}). A copy is kept in this browser before anything is written over them.` }));
    if (tab === 'fuel') {
      const o = number('Odometer (km)', { required: true }), l = number('Litres', { required: true }), cost = number('Cost (₹)', { required: true }), full = field('Full tank', { type: 'checkbox', checked: true });
      const e = economy(book.list('fuel'));
      body.append(form([o, l, cost, full], 'Add fill', () => done(book.save('fuel', { at: Date.now(), odometer: num(o), litres: num(l), cost: num(cost), full: full.input.checked }))),
        el('p', { textContent: e ? `Mileage: ${e.kmPerLitre.toFixed(1)} km/l, ₹${e.costPerKm.toFixed(2)} per km` : 'Mileage appears after two full-tank fills.' }),
        ...items('fuel', newest('fuel').map(x => [x, `${x.litres} L  ·  ₹${x.cost}`, `${day(x.at)}  ·  ${x.odometer} km  ·  ${x.full ? 'full tank' : 'part fill'}`]), 'No fills yet.'));
    } else if (tab === 'odometer') {
      const km = number('Reading now (km)', { required: true }), est = book.odometer();
      body.append(form([km], 'Set reading', () => done(book.setOdometer(num(km)))), el('p', { textContent: est === null ? 'Enter a reading to start the estimate.' : `Estimate: ${Math.round(est)} km (last reading plus distance measured while this page was open).` }),
        ...items('odometer', newest('odometer').map(x => [x, `${x.km} km`, day(x.at)]), 'No readings yet.'));
    } else if (tab === 'service') {
      const title = field('What (service, insurance, PUC)', { required: true, maxLength: 200 }), date = field('Due date', { type: 'date' }), km = number('Due at (km)');
      body.append(form([title, date, km], 'Add reminder', () => {
        if (!date.input.value && km.input.value === '') return say('Give a due date or a due distance.');
        done(book.save('service', { title: title.input.value.trim(), dueDate: date.input.value, ...(km.input.value === '' ? {} : { dueKm: num(km) }) }));
      }), ...items('service', [...book.upcoming(), ...book.list('service').filter(x => x.done)].map(x => [x, x.title, x.done ? 'Done' : `${book.dueText(x)}${book.dueSoon(x) ? '  ·  due soon' : ''}`, x.done ? null : button('Mark done', () => done(book.save('service', { ...x, done: true, doneAt: Date.now() })))]), 'No reminders yet.'));
    } else if (tab === 'notes') {
      const note = field('Note', { required: true, maxLength: 1000 });
      body.append(form([note], 'Add note', () => done(book.save('notes', { text: note.input.value.trim(), at: Date.now() }))), ...items('notes', newest('notes').map(x => [x, x.text, day(x.at)]), 'No notes yet.'));
    } else if (tab === 'expenses') {
      let category = 'Toll';
      const amount = number('Amount (₹)', { required: true }), note = field('Note', { maxLength: 200 });
      const kind = el('label', {}, el('span', { textContent: 'Category' }), select(Object.fromEntries(['Toll', 'Parking', 'Service', 'Wash', 'Insurance', 'Fine', 'Other'].map(x => [x, x])), category, v => { category = v; }));
      body.append(form([kind, amount, note], 'Add expense', () => done(book.save('expenses', { category, amount: num(amount), note: note.input.value.trim(), at: Date.now() }))),
        ...items('expenses', newest('expenses').map(x => [x, `${x.category}  ·  ₹${x.amount}`, `${day(x.at)}${x.note ? `  ·  ${x.note}` : ''}`]), 'No expenses yet.'));
    } else if (tab === 'trips') {
      body.append(el('p', { textContent: 'Trips are recorded from GPS while this page is open and visible. A trip ends after 5 minutes without movement.' }),
        ...items('trips', newest('trips', 'start').map(x => [x, `${x.km.toFixed(1)} km`, `${day(x.start)}  ·  moving ${Math.round(x.movingMs / 60000)} min  ·  max ${Math.round(x.maxKmh)} km/h`]), 'No trips yet.'));
    } else {
      const file = field('Restore from a backup file', { type: 'file', accept: '.json,application/json' });
      file.input.onchange = async () => {
        const f = file.input.files[0]; if (!f) return;
        if (f.size > 5 * 1024 * 1024) return say('That file is too large.');
        if (!confirm('Replace your pages and logbook with this backup?')) return redraw();
        try { const s = book.restore(await f.text()); app.replace({ ...s, style: s.clusterStyle }); say('Restored.'); }
        catch (e) { say(e instanceof SyntaxError ? 'That file is not a CretaDash backup.' : e.message); }
      };
      const settings = () => { const s = app.current(); return { pages: s.pages, theme: s.theme, backdrop: s.backdrop, tileStyle: s.tileStyle, clusterStyle: s.style }; };
      body.append(el('p', { textContent: 'Your logbook lives only in this browser, and clearing site data erases it. Keep a backup file.' }),
        el('div', { className: 'row' }, button('Save backup file', () => download('cretadash-backup.json', book.backup(settings()), 'application/json'), 'primary'), button('Export CSV', () => download('cretadash-logbook.csv', book.csv(), 'text/csv'))), file.node);
    }
  });
}
