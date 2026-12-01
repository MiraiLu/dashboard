import { h, clear, toast } from './ui.js';
import { db, persistStorage } from './db.js';
import { loadState, buildPool } from './pool.js';
import { buildQueue, runSession, abortActiveSession } from './session.js';
import { weakTypes } from './progress.js';
import { homeView, unitsView, unitView, importView, journalView, audioView, progressView, settingsView } from './views.js';

const root = document.getElementById('view');
const tabs = document.getElementById('tabs');

export const app = {
  state: null, pool: null, log: [], timeRows: [], listenRows: [], draft: null,
  async reload() {
    this.state = await loadState();
    this.pool = buildPool(this.state.units);
    [this.log, this.timeRows, this.listenRows] = await Promise.all([db.all('log'), db.all('time'), db.all('listening')]);
  },
  async rerender() { await this.reload(); await render(); },
};

const TAB_ITEMS = [
  ['#/', 'Сьогодні', 'M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z'],
  ['#/units', 'Юніти', 'M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM8 4v13'],
  ['#/journal', 'Помилки', 'M12 3l10 18H2zM12 10v5M12 18v.5'],
  ['#/audio', 'Аудіо', 'M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2'],
  ['#/progress', 'Прогрес', 'M4 20V10M10 20V4M16 20v-8M22 20H2'],
];

function drawTabs(hash) {
  clear(tabs);
  const base = hash.split('/').slice(0, 2).join('/') || '#/';
  TAB_ITEMS.forEach(([href, label, path]) => {
    const on = href === '#/' ? (hash === '#/' || hash === '' || hash === '#') : hash.startsWith(href) || (href === '#/units' && /^#\/(unit|import)/.test(hash));
    const svg = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
    tabs.appendChild(h('a', { href, class: 'tab' + (on ? ' on' : ''), 'aria-current': on ? 'page' : null }, h('span', { html: svg }), h('span', null, label)));
  });
  void base;
}

function emptyRun(msg, back = '#/') {
  root.appendChild(h('div', { class: 'page' }, h('div', { class: 'card' }, h('p', null, msg), h('button', { class: 'btn primary wide', onclick: () => { location.hash = back; } }, 'Назад'))));
}

function startRun(items, opts) {
  const seen = new Set(items.map((i) => i.id));
  runSession(root, app.state, app.pool, items, {
    ...opts,
    onExit: () => { location.hash = '#/'; },
    refill: opts.noRefill ? null : async () => {
      const weak = weakTypes(app.log).top;
      const more = buildQueue(app.state, app.pool, weak, { size: 6, minimum: 6, excludeIds: seen }).items;
      more.forEach((i) => seen.add(i.id));
      return more;
    },
  });
}

async function runDaily() {
  const weak = weakTypes(app.log).top;
  const { items } = buildQueue(app.state, app.pool, weak, { size: app.state.settings.sessionSize });
  if (!items.length) return emptyRun('Поки немає з чого складати вправи. Познач хоча б один юніт пройденим.', '#/units');
  startRun(items, { title: 'Сесія' });
}

async function runPractice(type) {
  const weak = weakTypes(app.log).top;
  const { items } = buildQueue(app.state, app.pool, weak, { size: 10, minimum: 10, focusTag: type });
  if (!items.length) return emptyRun('Для цього типу помилок поки немає вправ у пройдених юнітах.', '#/journal');
  startRun(items, { title: 'Тренування' });
}

async function runDictation(mode) {
  const all = [...app.pool.items.values()];
  const forced = mode === 'words-type' ? 'v_listen' : mode === 'words-choice' ? 'v_listen_choice' : 'g_listen';
  const src = mode === 'sentences' ? all.filter((i) => i.kind === 'g' || i.kind === 'b') : all.filter((i) => i.kind === 'v');
  const items = [...src].sort(() => Math.random() - 0.5).slice(0, 10);
  if (!items.length) return emptyRun('Немає матеріалу для диктанту. Познач юніт пройденим і додай слова.', '#/audio');
  startRun(items, { title: 'Диктант', forceForm: forced, noRefill: true });
}

const ROUTES = [
  [/^(#\/?|)$/, (r) => homeView(r, app)],
  [/^#\/units$/, (r) => unitsView(r, app)],
  [/^#\/unit\/(.+)$/, (r, m) => unitView(r, app, decodeURIComponent(m[1]))],
  [/^#\/import$/, (r) => importView(r, app)],
  [/^#\/journal$/, (r) => journalView(r, app)],
  [/^#\/audio$/, (r) => audioView(r, app)],
  [/^#\/progress$/, (r) => progressView(r, app)],
  [/^#\/settings$/, (r) => settingsView(r, app)],
  [/^#\/run$/, () => runDaily()],
  [/^#\/practice\/(.+)$/, (r, m) => runPractice(m[1])],
  [/^#\/dictation\/(.+)$/, (r, m) => runDictation(m[1])],
];

window.__et = app;
let renderToken = 0;
async function render() {
  const token = ++renderToken;
  abortActiveSession();
  const hash = location.hash || '#/';
  const running = /^#\/(run|practice|dictation)/.test(hash);
  document.body.classList.toggle('running', running);
  clear(root);
  if (!app.state) await app.reload();
  if (token !== renderToken) return;
  drawTabs(hash);
  for (const [re, fn] of ROUTES) {
    const m = hash.match(re);
    if (m) { try { await fn(root, m); } catch (e) { console.error(e); root.appendChild(h('div', { class: 'page' }, h('div', { class: 'card' }, h('p', { class: 'warn' }, 'Щось пішло не так: ' + e.message)))); } window.scrollTo(0, 0); return; }
  }
  location.hash = '#/';
}

window.addEventListener('hashchange', async () => { await app.reload(); await render(); });

// Автозапуск лише при «холодному» відкритті застосунку (нова сесія браузера).
function maybeAutoStart() {
  try {
    const first = !sessionStorage.getItem('et-auto');
    sessionStorage.setItem('et-auto', '1');
    const atHome = !location.hash || location.hash === '#' || location.hash === '#/';
    if (!first || !atHome || !app.state.settings.autoStart || app.pool.items.size === 0) return false;
    location.hash = '#/run';
    return true;
  } catch (e) { return false; }
}

(async function boot() {
  await app.reload();
  if (!maybeAutoStart()) await render();
  persistStorage();
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && !window.AndroidBridge) {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* офлайн-режим недоступний */ });
  }
})().catch((e) => { console.error(e); toast('Помилка запуску: ' + e.message, 8000); });
