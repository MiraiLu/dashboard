// Дрібні помічники для інтерфейсу.
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
  }
  const add = (c) => {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) c.forEach(add);
    else el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  };
  children.forEach(add);
  return el;
}

export const $ = (sel, root = document) => root.querySelector(sel);

export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

let toastTimer = null;
export function toast(msg, ms = 2600) {
  let t = document.getElementById('toast');
  if (!t) { t = h('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

export function confirmDialog(message, { ok = 'Так', cancel = 'Скасувати', danger = false } = {}) {
  return new Promise((resolve) => {
    const dlg = h('dialog', { class: 'dlg' },
      h('p', { class: 'dlg-msg' }, message),
      h('div', { class: 'dlg-actions' },
        h('button', { class: 'btn ghost', onclick: () => { dlg.close(); } }, cancel),
        h('button', { class: 'btn ' + (danger ? 'danger' : 'primary'), onclick: () => { dlg.dataset.ok = '1'; dlg.close(); } }, ok)));
    dlg.addEventListener('close', () => { const r = dlg.dataset.ok === '1'; dlg.remove(); resolve(r); });
    document.body.appendChild(dlg);
    dlg.showModal();
  });
}

export function promptDialog(message, { value = '', ok = 'Зберегти', type = 'text', placeholder = '' } = {}) {
  return new Promise((resolve) => {
    const input = h('input', { class: 'input', type, value, placeholder, autocomplete: 'off' });
    const dlg = h('dialog', { class: 'dlg' },
      h('p', { class: 'dlg-msg' }, message), input,
      h('div', { class: 'dlg-actions' },
        h('button', { class: 'btn ghost', onclick: () => dlg.close() }, 'Скасувати'),
        h('button', { class: 'btn primary', onclick: () => { dlg.dataset.ok = '1'; dlg.close(); } }, ok)));
    dlg.addEventListener('close', () => { const r = dlg.dataset.ok === '1' ? input.value : null; dlg.remove(); resolve(r); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { dlg.dataset.ok = '1'; dlg.close(); } });
    document.body.appendChild(dlg);
    dlg.showModal();
    input.focus();
  });
}

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

export function pluralUa(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

export function fmtHours(h) {
  if (h < 10) return h.toFixed(1).replace('.', ',');
  return String(Math.round(h));
}

export function fmtMonthYear(ts) {
  return new Intl.DateTimeFormat('uk-UA', { month: 'long', year: 'numeric' }).format(new Date(ts));
}
