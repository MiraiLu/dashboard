// Екрани застосунку.
import { h, clear, toast, confirmDialog, promptDialog, fmtHours, fmtMonthYear, pluralUa } from './ui.js';
import { db, exportAll, importAll, wipeAll, setMeta, persistStorage } from './db.js';
import { TOPICS, TOPIC_BY_ID, TAGS, detectTopics } from './content.js';
import { buildQueue, FORM_LABELS } from './session.js';
import { computeProgress, weakTypes, addManualMinutes, addListening } from './progress.js';
import { readPdf, detectUnits, buildUnitFromPages, contextFor } from './pdfimport.js';
import { translateWords } from './ai.js';
import { hasTTS, englishVoices } from './tts.js';
import { dayKey, DAY, startOfDay } from './srs.js';

const page = (title, ...children) => h('div', { class: 'page' }, title ? h('h1', null, title) : null, ...children);
const card = (title, ...children) => h('section', { class: 'card' }, title ? h('div', { class: 'card-title' }, title) : null, ...children);
const fmtDate = (ts) => new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'short' }).format(new Date(ts));

// ======================= ГОЛОВНА =======================
export function homeView(root, app) {
  const { state, pool } = app;
  const prog = computeProgress({ logRows: app.log, timeRows: app.timeRows, listenRows: app.listenRows, settings: state.settings });
  const weak = weakTypes(app.log);
  const q = buildQueue(state, pool, weak.top, { size: state.settings.sessionSize });
  const doneUnits = state.units.filter((u) => u.done).length;
  const hasPool = pool.items.size > 0;
  const mins = Math.max(5, Math.round(q.items.length * 0.8));

  const hero = hasPool
    ? card(null,
      h('div', { class: 'hero-title' }, 'Сьогоднішня сесія'),
      h('div', { class: 'hero-sub' }, `≈ ${mins} хв · ${q.items.length} ${pluralUa(q.items.length, 'вправа', 'вправи', 'вправ')}`),
      h('button', { class: 'btn primary xl wide', onclick: () => { location.hash = '#/run'; } }, 'Почати'),
      h('div', { class: 'hero-meta muted' }, `Повторення: ${q.counts.due} · нові: ${q.counts.fresh} · додатково: ${q.counts.extra}`))
    : card('Почни звідси',
      h('ol', { class: 'steps' },
        h('li', null, 'Додай підручник: PDF обробляється лише на цьому пристрої.'),
        h('li', null, 'Познач юніти, які вже пройшла з викладачем.'),
        h('li', null, 'Щодня роби коротку сесію: вправи з’являться лише з пройденого.')),
      h('button', { class: 'btn primary wide', onclick: () => { location.hash = '#/units'; } }, state.books.length ? 'Позначити пройдені юніти' : 'Додати підручник'),
      state.books.length && !doneUnits ? h('p', { class: 'muted' }, 'Підручник додано, але жоден юніт ще не позначено пройденим.') : null);

  const stats = h('div', { class: 'stats3' },
    h('div', null, h('b', null, String(prog.streak)), h('span', null, pluralUa(prog.streak, 'день поспіль', 'дні поспіль', 'днів поспіль'))),
    h('div', null, h('b', null, fmtHours(prog.weekHours)), h('span', null, 'год цього тижня')),
    h('div', null, h('b', null, String(Math.round(prog.todayMin)), h('small', null, ' хв')), h('span', null, 'сьогодні')));

  const weakCard = weak.list.length && weak.top.length
    ? card('Слабкі місця',
      weak.list.slice(0, 3).map((w) => h('div', { class: 'row-between' },
        h('span', null, TAGS[w.type] || w.type),
        h('span', { class: 'muted' }, `${w.n} ${pluralUa(w.n, 'помилка', 'помилки', 'помилок')}`),
        h('button', { class: 'btn small soft', onclick: () => { location.hash = `#/practice/${w.type}`; } }, 'Тренувати'))))
    : null;

  const f = prog.forecast(state.settings.targetHours);
  const forecast = h('div', { class: 'card compact muted' },
    prog.totalHours <= 0 && !f ? 'Прогноз B2 з’явиться, коли набереться трохи годин.'
      : !f ? `Набрано ${fmtHours(prog.totalHours)} год із ~${state.settings.targetHours}. Занімайся регулярно, і з’явиться прогноз B2.`
        : f.done ? 'Орієнтовний обсяг годин для B2 уже набрано.'
          : `Набрано ${fmtHours(prog.totalHours)} год із ~${state.settings.targetHours}. За поточного темпу B2 — приблизно ${fmtMonthYear(f.ts)}.`);

  root.appendChild(h('div', { class: 'page' },
    h('div', { class: 'topbar' }, h('h1', null, 'Англійська'), h('button', { class: 'icon-btn', 'aria-label': 'Налаштування', onclick: () => { location.hash = '#/settings'; } }, '⚙')),
    hero, stats, weakCard, forecast));
}

// ======================= ЮНІТИ =======================
export function unitsView(root, app) {
  const { state } = app;
  const status = h('div', { class: 'muted' });
  const fileInput = h('input', { type: 'file', accept: 'application/pdf', class: 'hidden', onchange: async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    status.textContent = 'Читаю PDF…';
    try {
      const res = await readPdf(file, (i, n) => { status.textContent = `Читаю PDF: сторінка ${i} із ${n}`; });
      const chars = res.pages.reduce((a, p) => a + p.length, 0);
      const units = detectUnits(res.pages, res.outline);
      app.draft = {
        name: file.name.replace(/\.pdf$/i, ''), level: 'A2', pages: res.pages, units: units.map((u) => ({ ...u, use: true })),
        scan: chars / Math.max(1, res.numPages) < 80, viaOutline: res.outline.length > 1,
      };
      location.hash = '#/import';
    } catch (err) {
      status.textContent = '';
      toast('Не вдалося прочитати PDF: ' + (err && err.message ? err.message : err), 5000);
    }
    e.target.value = '';
  } });

  const books = state.books.map((b) => {
    const units = state.units.filter((u) => u.bookId === b.id);
    const done = units.filter((u) => u.done).length;
    return card(null,
      h('div', { class: 'book-head' },
        h('div', null, h('div', { class: 'book-name' }, b.name), h('div', { class: 'muted' }, `${b.level} · пройдено ${done} із ${units.length}`)),
        h('div', { class: 'row gap' },
          h('button', { class: 'icon-btn', 'aria-label': 'Перейменувати', onclick: async () => { const n = await promptDialog('Назва підручника', { value: b.name }); if (n && n.trim()) { b.name = n.trim(); await db.put('books', b); app.rerender(); } } }, '✎'),
          h('button', { class: 'icon-btn', 'aria-label': 'Видалити підручник', onclick: async () => {
            if (!(await confirmDialog(`Видалити «${b.name}» разом з юнітами? Прогрес повторень цього підручника теж зникне.`, { ok: 'Видалити', danger: true }))) return;
            for (const u of units) await db.del('units', u.id);
            const ids = new Set(units.map((u) => u.id));
            for (const c of [...state.cards.values()]) if ([...ids].some((id) => c.id.startsWith(`b:${id}:`) || c.id.startsWith(`v:${id}:`))) await db.del('cards', c.id);
            await db.del('books', b.id);
            app.rerender();
          } }, '×')),
      ),
      units.length ? h('div', { class: 'unit-list' }, units.map((u) => unitRow(u, app))) : h('p', { class: 'muted' }, 'Юнітів немає. Додай вручну.'),
      h('button', { class: 'btn small ghost', onclick: async () => {
        const t = await promptDialog('Назва юніту', { placeholder: 'Наприклад: Unit 5 · Food' });
        if (!t || !t.trim()) return;
        const maxNum = units.reduce((a, u) => Math.max(a, u.num || 0), 0);
        const u = { id: `${b.id}-m${Date.now()}`, bookId: b.id, num: maxNum + 1, title: t.trim(), from: 0, to: 0, done: false, topics: [], vocab: [], sentences: [], text: '', manual: true };
        await db.put('units', u);
        location.hash = `#/unit/${u.id}`;
      } }, '+ Додати юніт вручну'));
  });

  root.appendChild(page('Юніти',
    h('p', { class: 'muted' }, 'Познач юніти, які ти вже пройшла з викладачем. Вправи будуть лише з них.'),
    books.length ? books : card(null, h('p', null, 'Підручників ще немає.')),
    h('div', { class: 'col' }, h('button', { class: 'btn primary wide', onclick: () => fileInput.click() }, 'Додати підручник (PDF)'), status, fileInput),
    h('p', { class: 'muted small' }, 'PDF читається в браузері. Файл нікуди не відправляється й не зберігається, лише видобутий текст.')));
}

function unitRow(u, app) {
  const sw = h('input', { type: 'checkbox', class: 'switch', checked: !!u.done, 'aria-label': 'Пройдено', onchange: async () => {
    u.done = sw.checked; u.doneAt = u.done ? Date.now() : null;
    await db.put('units', u);
    toast(u.done ? 'Юніт відкрито для вправ' : 'Юніт приховано з вправ');
    app.reload().then(() => { /* оновити лічильники при поверненні */ });
  } });
  return h('div', { class: 'unit-row' },
    h('a', { class: 'unit-link', href: `#/unit/${u.id}` }, h('div', { class: 'unit-title' }, u.title),
      h('div', { class: 'muted small' }, `${(u.topics || []).length} тем · ${(u.vocab || []).filter((v) => v.sel).length} слів`)),
    h('label', { class: 'switch-wrap' }, sw, h('span', { class: 'muted small' }, 'пройдено')));
}

// ======================= ІМПОРТ =======================
export function importView(root, app) {
  const d = app.draft;
  if (!d) { location.hash = '#/units'; return; }
  const list = h('div', { class: 'col' });
  const draw = () => {
    clear(list);
    d.units.forEach((u, i) => {
      const use = h('input', { type: 'checkbox', checked: u.use, onchange: () => { u.use = use.checked; } });
      const title = h('input', { class: 'input', value: u.title, onchange: () => { u.title = title.value; } });
      const from = h('input', { class: 'input num', type: 'number', min: 1, max: d.pages.length, value: u.from + 1, onchange: () => { u.from = Math.max(0, Math.min(d.pages.length - 1, +from.value - 1)); } });
      const to = h('input', { class: 'input num', type: 'number', min: 1, max: d.pages.length, value: u.to + 1, onchange: () => { u.to = Math.max(u.from, Math.min(d.pages.length - 1, +to.value - 1)); } });
      list.appendChild(h('div', { class: 'imp-row' }, h('label', { class: 'imp-use' }, use), h('div', { class: 'imp-main' }, title,
        h('div', { class: 'row gap center' }, h('span', { class: 'muted small' }, 'сторінки'), from, h('span', null, '–'), to)),
      h('button', { class: 'icon-btn', 'aria-label': 'Прибрати', onclick: () => { d.units.splice(i, 1); draw(); } }, '×')));
    });
  };
  draw();
  const name = h('input', { class: 'input', value: d.name, onchange: () => { d.name = name.value; } });
  const level = h('select', { class: 'input', onchange: () => { d.level = level.value; } }, ['A2', 'B1', 'B1+', 'B2'].map((l) => h('option', { value: l, selected: l === d.level }, l)));
  root.appendChild(page('Новий підручник',
    card(null, h('label', { class: 'field' }, h('span', null, 'Назва'), name), h('label', { class: 'field' }, h('span', null, 'Рівень'), level),
      h('p', { class: 'muted' }, `Сторінок: ${d.pages.length}. ${d.units.length ? `Знайдено юнітів: ${d.units.length}${d.viaOutline ? ' (за закладками)' : ' (за заголовками)'}.` : 'Юніти автоматично не знайдено.'}`)),
    d.scan ? card(null, h('p', { class: 'warn' }, 'У PDF майже немає тексту: схоже на скан. Текст витягти не вдасться. Додай юніти вручну й обери теми самостійно.')) : null,
    d.units.length ? card('Знайдені юніти', h('p', { class: 'muted small' }, 'Перевір назви й межі сторінок. Прибери зайве.'), list) : null,
    h('div', { class: 'col' },
      h('button', { class: 'btn soft wide', onclick: () => { const last = d.units[d.units.length - 1]; const from = last ? Math.min(d.pages.length - 1, last.to + 1) : 0; d.units.push({ num: d.units.length + 1, title: `Unit ${d.units.length + 1}`, from, to: Math.min(d.pages.length - 1, from + 5), use: true }); draw(); } }, '+ Додати юніт'),
      h('button', { class: 'btn primary wide', onclick: async (e) => {
        e.target.disabled = true; e.target.textContent = 'Зберігаю…';
        const bookId = `b${Date.now()}`;
        await db.put('books', { id: bookId, name: d.name.trim() || 'Підручник', level: d.level, pageCount: d.pages.length, addedAt: Date.now() });
        let n = 0;
        for (const u of d.units.filter((x) => x.use)) {
          const built = buildUnitFromPages(d.pages, u.from, u.to);
          const topics = detectTopics(built.text).map((t) => t.id);
          await db.put('units', { id: `${bookId}-${n++}`, bookId, num: u.num, title: u.title, from: u.from, to: u.to, done: false, topics, topicsAuto: topics, ...built });
        }
        app.draft = null;
        toast('Підручник додано');
        location.hash = '#/units';
      } }, 'Зберегти підручник'),
      h('button', { class: 'btn ghost wide', onclick: () => { app.draft = null; location.hash = '#/units'; } }, 'Скасувати'))));
}

// ======================= ЮНІТ =======================
export function unitView(root, app, id) {
  const u = app.state.units.find((x) => x.id === id);
  if (!u) { location.hash = '#/units'; return; }
  const book = app.state.books.find((b) => b.id === u.bookId);
  const save = () => db.put('units', u);

  const topicBox = h('div', { class: 'chips' });
  const drawTopics = () => {
    clear(topicBox);
    const sel = new Set(u.topics || []);
    const auto = new Set(u.topicsAuto || []);
    [...TOPICS].sort((a, b) => (sel.has(b.id) - sel.has(a.id))).forEach((t) => {
      topicBox.appendChild(h('button', { class: 'tchip' + (sel.has(t.id) ? ' on' : ''), onclick: async () => {
        if (sel.has(t.id)) u.topics = u.topics.filter((x) => x !== t.id); else u.topics = [...(u.topics || []), t.id];
        await save(); drawTopics();
      } }, t.name, auto.has(t.id) && !sel.has(t.id) ? ' ·авто' : ''));
    });
  };
  drawTopics();

  const vocabBox = h('div', { class: 'vocab' });
  const drawVocab = () => {
    clear(vocabBox);
    if (!(u.vocab || []).length) { vocabBox.appendChild(h('p', { class: 'muted' }, 'Слів немає. Додай нижче.')); return; }
    u.vocab.forEach((v, i) => {
      const cb = h('input', { type: 'checkbox', checked: !!v.sel, 'aria-label': v.w, onchange: async () => { v.sel = cb.checked; await save(); } });
      const ua = h('input', { class: 'input small', value: v.ua || '', placeholder: 'переклад', autocomplete: 'off', onchange: async () => { v.ua = ua.value.trim(); await save(); } });
      vocabBox.appendChild(h('div', { class: 'v-row' }, cb, h('div', { class: 'v-main' }, h('div', null, h('b', null, v.w), v.pos ? h('span', { class: 'pos' }, ` ${v.pos}`) : null, v.auto === 'freq' ? h('span', { class: 'muted small' }, ' · частотне') : null), v.ctx ? h('div', { class: 'muted small' }, v.ctx) : null), ua,
        h('button', { class: 'icon-btn', 'aria-label': 'Видалити слово', onclick: async () => { u.vocab.splice(i, 1); await save(); drawVocab(); } }, '×')));
    });
  };
  drawVocab();

  const newW = h('input', { class: 'input', placeholder: 'слово англійською', autocomplete: 'off', autocapitalize: 'off' });
  const newUa = h('input', { class: 'input', placeholder: 'переклад (необов’язково)', autocomplete: 'off' });

  const doneSw = h('input', { type: 'checkbox', class: 'switch', checked: !!u.done, onchange: async () => { u.done = doneSw.checked; u.doneAt = u.done ? Date.now() : null; await save(); toast(u.done ? 'Юніт відкрито для вправ' : 'Юніт приховано з вправ'); } });

  root.appendChild(page(null,
    h('a', { class: 'back', href: '#/units' }, '← Юніти'),
    card(null,
      h('label', { class: 'field' }, h('span', null, 'Назва'), h('input', { class: 'input', value: u.title, onchange: async (e) => { u.title = e.target.value; await save(); } })),
      h('div', { class: 'row-between' }, h('div', null, h('div', { class: 'muted small' }, book ? book.name : ''), h('b', null, 'Пройдено')), h('label', { class: 'switch-wrap' }, doneSw)),
      u.done ? null : h('p', { class: 'muted small' }, 'Вправи з цього юніту з’являться, коли позначиш його пройденим.')),
    card('Граматика юніту', h('p', { class: 'muted small' }, 'Теми визначені автоматично за текстом. Виправ, якщо треба. Вправи беруться з вибраних тем.'), topicBox),
    card('Лексика', h('p', { class: 'muted small' }, 'Обрані слова потрапляють у повторення. Додай переклад, щоб були вправи EN↔UA.'), vocabBox,
      h('div', { class: 'row gap wrap' },
        h('button', { class: 'btn small soft', onclick: async (e) => {
          const key = app.state.settings.aiKey;
          if (!key) { toast('Додай ключ Anthropic API в налаштуваннях'); return; }
          const todo = (u.vocab || []).filter((v) => v.sel && !v.ua).slice(0, 40);
          if (!todo.length) { toast('Усі вибрані слова вже мають переклад'); return; }
          e.target.disabled = true; e.target.textContent = 'Перекладаю…';
          try {
            const map = await translateWords(key, todo);
            let n = 0;
            todo.forEach((v) => { const t = map[v.w.toLowerCase()]; if (t) { v.ua = t; n++; } });
            await save(); drawVocab(); toast(`Перекладено: ${n}. Перевір, будь ласка.`);
          } catch (err) { toast(String(err.message || err), 6000); }
          e.target.disabled = false; e.target.textContent = 'Перекласти порожні (ШІ)';
        } }, 'Перекласти порожні (ШІ)')),
      h('div', { class: 'add-word' }, newW, newUa, h('button', { class: 'btn soft', onclick: async () => {
        const w = newW.value.trim().toLowerCase();
        if (!w) return;
        u.vocab = u.vocab || [];
        if (u.vocab.some((v) => v.w === w)) { toast('Це слово вже є'); return; }
        u.vocab.unshift({ w, pos: '', sel: true, ua: newUa.value.trim(), ctx: contextFor(w, u.sentences || []), auto: 'manual' });
        newW.value = ''; newUa.value = '';
        await save(); drawVocab();
      } }, 'Додати'))),
    u.manual ? null : card('Сторінки', h('p', { class: 'muted small' }, `Видобуто речень: ${(u.sentences || []).length}. Сторінки в PDF: ${u.from + 1}–${u.to + 1}.`),
      h('button', { class: 'btn small ghost', onclick: async () => {
        const text = u.text || '';
        const rescan = detectTopics(text).map((t) => t.id);
        u.topicsAuto = rescan; await save(); drawTopics(); toast('Теми оновлено за текстом');
      } }, 'Оновити авто-теми')),
    h('button', { class: 'btn danger wide', onclick: async () => {
      if (!(await confirmDialog(`Видалити юніт «${u.title}»?`, { ok: 'Видалити', danger: true }))) return;
      await db.del('units', u.id);
      location.hash = '#/units';
    } }, 'Видалити юніт')));
}

// ======================= ЖУРНАЛ ПОМИЛОК =======================
export function journalView(root, app) {
  const weak = weakTypes(app.log, Date.now(), 30);
  const since = Date.now() - 30 * DAY;
  const attempts = app.log.filter((r) => r.ts >= since && !r.retry);
  const errors = app.log.filter((r) => r.errType && !r.retry).sort((a, b) => b.ts - a.ts);
  const filter = { type: null };
  const listBox = h('div', { class: 'col' });
  const chipBox = h('div', { class: 'chips' });
  const drawList = () => {
    clear(listBox); clear(chipBox);
    chipBox.appendChild(h('button', { class: 'tchip' + (!filter.type ? ' on' : ''), onclick: () => { filter.type = null; drawList(); } }, 'Усі'));
    weak.list.forEach((w) => chipBox.appendChild(h('button', { class: 'tchip' + (filter.type === w.type ? ' on' : ''), onclick: () => { filter.type = w.type; drawList(); } }, TAGS[w.type] || w.type)));
    const rows = errors.filter((r) => !filter.type || r.errType === filter.type).slice(0, 40);
    if (!rows.length) listBox.appendChild(h('p', { class: 'muted' }, 'Помилок поки немає.'));
    rows.forEach((r) => listBox.appendChild(h('div', { class: 'err-row' },
      h('div', { class: 'row-between' }, h('span', { class: 'tagchip' }, TAGS[r.errType] || r.errType), h('span', { class: 'muted small' }, `${fmtDate(r.ts)} · ${FORM_LABELS[r.form] || r.form}${r.soft ? ' · опечатка' : ''}`)),
      r.answer ? h('div', null, h('span', { class: 'dw-bad' }, r.answer)) : null,
      h('div', null, h('span', { class: 'dw-good' }, r.expected || '—')),
      r.topic && TOPIC_BY_ID[r.topic] ? h('div', { class: 'muted small' }, TOPIC_BY_ID[r.topic].name) : null)));
  };
  drawList();

  const max = Math.max(1, ...weak.list.map((w) => w.n));
  root.appendChild(page('Помилки',
    weak.list.length ? card('За останні 30 днів',
      h('p', { class: 'muted small' }, `Спроб: ${attempts.length}. Помилок: ${weak.total}. Саме ці типи частіше потрапляють у твої сесії.`),
      weak.list.map((w) => h('div', { class: 'weak-row' },
        h('div', { class: 'row-between' }, h('span', null, TAGS[w.type] || w.type), h('b', null, String(w.n))),
        h('div', { class: 'meter' }, h('div', { class: 'meter-fill', style: { width: Math.round((w.n / max) * 100) + '%' } })),
        h('button', { class: 'btn small soft', onclick: () => { location.hash = `#/practice/${w.type}`; } }, 'Тренувати 10 вправ'))))
      : card(null, h('p', null, 'Журнал порожній. Помилки з’являться після перших сесій; вони групуються за типом.')),
    card('Останні помилки', chipBox, listBox)));
}

// ======================= АУДІЮВАННЯ =======================
export function audioView(root, app) {
  const { pool, state } = app;
  const title = h('input', { class: 'input', placeholder: 'Що слухала? (подкаст, відео, урок)', autocomplete: 'off' });
  const mins = h('input', { class: 'input num', type: 'number', min: 1, max: 600, value: 15, inputmode: 'numeric' });
  const rows = [...app.listenRows].sort((a, b) => b.id.localeCompare(a.id)).slice(0, 8);
  const weekMin = app.listenRows.filter((r) => r.date >= dayKey(Date.now() - 6 * DAY)).reduce((a, r) => a + r.minutes, 0);
  const vocabCount = [...pool.items.values()].filter((i) => i.kind === 'v').length;
  const sentCount = [...pool.items.values()].filter((i) => i.kind === 'g' || i.kind === 'b').length;
  const tts = hasTTS();
  const noVoice = tts && englishVoices().length === 0;

  const dictBtn = (label, sub, route, enabled) => h('button', { class: 'dict', disabled: !enabled, onclick: () => { location.hash = route; } }, h('b', null, label), h('span', { class: 'muted small' }, sub));

  root.appendChild(page('Аудіювання',
    card('Журнал прослуханого',
      h('p', { class: 'muted small' }, `За 7 днів: ${weekMin} хв. Ці хвилини входять у загальний час навчання.`),
      title, h('div', { class: 'row gap center' }, mins, h('span', null, 'хв'), h('button', { class: 'btn primary grow', onclick: async () => {
        const m = Math.round(+mins.value);
        if (!title.value.trim() || !(m > 0)) { toast('Вкажи назву й хвилини'); return; }
        await addListening({ title: title.value.trim(), minutes: m });
        toast('Записано');
        app.rerender();
      } }, 'Записати')),
      rows.length ? h('div', { class: 'col tight' }, rows.map((r) => h('div', { class: 'row-between' },
        h('span', null, r.title, h('span', { class: 'muted small' }, ` · ${r.date.slice(5).replace('-', '.')}`)),
        h('span', { class: 'row gap center' }, h('b', null, `${r.minutes} хв`), h('button', { class: 'icon-btn', 'aria-label': 'Видалити', onclick: async () => { await db.del('listening', r.id); app.rerender(); } }, '×'))))) : null),
    card('Диктант: впізнавання на слух',
      !tts ? h('p', { class: 'warn' }, 'Цей браузер не підтримує озвучення тексту.') : null,
      noVoice ? h('p', { class: 'muted small' }, 'Якщо озвучення мовчить, встанови англійський голос: налаштування Android → Мова та введення → Синтез мовлення.') : null,
      h('p', { class: 'muted small' }, 'Лише слова й речення з пройдених юнітів.'),
      h('div', { class: 'col' },
        dictBtn('Слова: впиши', vocabCount ? `${vocabCount} слів доступно` : 'Додай слова в юнітах', '#/dictation/words-type', tts && vocabCount > 0),
        dictBtn('Слова: обери з чотирьох', vocabCount >= 4 ? 'Швидше, без набору' : 'Потрібно хоча б 4 слова', '#/dictation/words-choice', tts && vocabCount >= 4),
        dictBtn('Речення: впиши', sentCount ? `${sentCount} речень доступно` : 'Познач юніт пройденим', '#/dictation/sentences', tts && sentCount > 0)))));
}

// ======================= ПРОГРЕС =======================
export function progressView(root, app) {
  const { state } = app;
  const prog = computeProgress({ logRows: app.log, timeRows: app.timeRows, listenRows: app.listenRows, settings: state.settings });
  const bars = (() => {
    const max = Math.max(1, ...prog.weeks.map((w) => w.hours));
    const W = 320, H = 110, bw = 28, gap = (W - bw * 8) / 7;
    const parts = prog.weeks.map((w, i) => {
      const bh = Math.max(2, Math.round((w.hours / max) * (H - 28)));
      const x = Math.round(i * (bw + gap));
      const last = i === prog.weeks.length - 1;
      return `<rect x="${x}" y="${H - 18 - bh}" width="${bw}" height="${bh}" rx="4" class="${last ? 'bar-now' : 'bar-old'}"/>` +
        `<text x="${x + bw / 2}" y="${H - 4}" text-anchor="middle" class="axis">${new Date(w.start).getDate()}.${String(new Date(w.start).getMonth() + 1).padStart(2, '0')}</text>` +
        (w.hours > 0 ? `<text x="${x + bw / 2}" y="${H - 22 - bh}" text-anchor="middle" class="axis val">${fmtHours(w.hours)}</text>` : '');
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Години за тиждень, останні 8 тижнів">${parts}</svg>`;
  })();

  const t = state.settings.targetHours;
  const row = (label, target) => {
    const f = prog.forecast(target);
    return h('div', { class: 'row-between' }, h('span', null, label), h('b', null, !f ? '—' : f.done ? 'вже набрано' : fmtMonthYear(f.ts)));
  };

  const cards = [...app.pool.items.values()].map((it) => state.cards.get(it.id)).filter(Boolean);
  const learned = cards.filter((c) => !c.isNew);
  const young = learned.filter((c) => c.step <= 2).length;
  const mature = learned.filter((c) => c.step >= 3).length;
  const sched = [];
  for (let d = 0; d < 7; d++) {
    const s = startOfDay() + d * DAY;
    sched.push({ d, n: learned.filter((c) => (d === 0 ? c.due < s + DAY : c.due >= s && c.due < s + DAY)).length });
  }
  const smax = Math.max(1, ...sched.map((x) => x.n));

  const minutes = h('input', { class: 'input num', type: 'number', min: 1, max: 600, value: 60, inputmode: 'numeric' });
  const note = h('input', { class: 'input', placeholder: 'Напр.: урок із викладачем', autocomplete: 'off' });
  const manual = app.timeRows.filter((r) => r.source === 'manual').sort((a, b) => b.id.localeCompare(a.id)).slice(0, 5);

  root.appendChild(page('Прогрес',
    h('div', { class: 'stats3' },
      h('div', null, h('b', null, String(prog.streak)), h('span', null, `серія днів (рекорд ${prog.best})`)),
      h('div', null, h('b', null, fmtHours(prog.totalHours)), h('span', null, `годин із ~${t}`)),
      h('div', null, h('b', null, fmtHours(prog.pace)), h('span', null, 'год на тиждень'))),
    card('Години за тиждень', h('div', { class: 'chart', html: bars }), h('p', { class: 'muted small' }, 'Час у застосунку, ручні записи й аудіювання. Рахується активний час, а не час із відкритою вкладкою.')),
    card('Коли B2',
      h('div', { class: 'meter big' }, h('div', { class: 'meter-fill', style: { width: Math.min(100, Math.round((prog.totalHours / t) * 100)) + '%' } })),
      h('p', { class: 'muted small' }, `Орієнтир: 350–400 годин від A2 до B2. Прогноз рахується за твоїм темпом останніх тижнів.`),
      row('Якщо вистачить 350 год', 350), row(`Орієнтир (${t} год)`, t), row('Якщо знадобиться 400 год', 400),
      prog.pace < 0.1 ? h('p', { class: 'muted small' }, 'Поки мало даних про темп.') : null),
    card('Повторення', h('div', { class: 'stats3' },
      h('div', null, h('b', null, String(learned.length)), h('span', null, 'карток у роботі')),
      h('div', null, h('b', null, String(young)), h('span', null, 'вчу')),
      h('div', null, h('b', null, String(mature)), h('span', null, 'закріплено'))),
    h('div', { class: 'sched' }, sched.map((x) => h('div', { class: 'sched-col' }, h('div', { class: 'sched-bar', style: { height: Math.max(3, Math.round((x.n / smax) * 56)) + 'px' } }), h('div', { class: 'small' }, String(x.n)), h('div', { class: 'muted tiny' }, x.d === 0 ? 'сьогодні' : fmtDate(startOfDay() + x.d * DAY).replace(/\s?р\.$/, ''))))),
    h('p', { class: 'muted small' }, 'Розклад на 7 днів: скільки карток настане.')),
    card('Додати час вручну', h('p', { class: 'muted small' }, 'Урок із викладачем, домашка, читання. Усе, що рахується в ~350–400 годин.'),
      h('div', { class: 'row gap center' }, minutes, h('span', null, 'хв')), note,
      h('button', { class: 'btn primary wide', onclick: async () => {
        const m = Math.round(+minutes.value);
        if (!(m > 0)) { toast('Вкажи хвилини'); return; }
        await addManualMinutes(m, note.value.trim());
        toast('Записано'); app.rerender();
      } }, 'Записати'),
      manual.length ? h('div', { class: 'col tight' }, manual.map((r) => h('div', { class: 'row-between' }, h('span', null, `${r.date.slice(5).replace('-', '.')} · ${r.minutes} хв`, r.note ? h('span', { class: 'muted small' }, ` · ${r.note}`) : null),
        h('button', { class: 'icon-btn', 'aria-label': 'Видалити', onclick: async () => { await db.del('time', r.id); app.rerender(); } }, '×')))) : null)));
}

// ======================= НАЛАШТУВАННЯ =======================
export function settingsView(root, app) {
  const s = app.state.settings;
  const saveSettings = async () => { await setMeta('settings', s); toast('Збережено'); };
  const num = (key, min, max, step = 1) => { const i = h('input', { class: 'input num', type: 'number', min, max, step, value: s[key], inputmode: 'decimal', onchange: async () => { const v = +i.value; if (!isNaN(v) && v >= min && v <= max) { s[key] = v; await saveSettings(); } else i.value = s[key]; } }); return i; };
  const accent = h('select', { class: 'input', onchange: async () => { s.accent = accent.value; await saveSettings(); } },
    [['en-GB', 'Британська'], ['en-US', 'Американська']].map(([v, l]) => h('option', { value: v, selected: s.accent === v }, l)));
  const key = h('input', { class: 'input', type: 'password', value: s.aiKey || '', placeholder: 'sk-ant-…', autocomplete: 'off', onchange: async () => { s.aiKey = key.value.trim(); await saveSettings(); } });
  const file = h('input', { type: 'file', accept: 'application/json', class: 'hidden', onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!(await confirmDialog('Замінити всі поточні дані даними з копії?', { ok: 'Замінити', danger: true }))) return;
      await importAll(data); toast('Дані відновлено'); await app.reload(); app.rerender();
    } catch (err) { toast(String(err.message || err), 5000); }
    e.target.value = '';
  } });

  root.appendChild(page('Налаштування',
    h('a', { class: 'back', href: '#/' }, '← Назад'),
    card('Сесія',
      h('label', { class: 'row-between' }, h('span', null, 'Одразу починати сесію, коли відкриваю застосунок'),
        (() => { const sw = h('input', { type: 'checkbox', class: 'switch', checked: !!s.autoStart, onchange: async () => { s.autoStart = sw.checked; await saveSettings(); } }); return sw; })()),
      h('label', { class: 'field' }, h('span', null, 'Вправ у сесії (≈ 0,8 хв кожна)'), num('sessionSize', 6, 40)),
      h('label', { class: 'field' }, h('span', null, 'Нових карток на день'), num('newPerDay', 0, 30)),
      h('p', { class: 'muted small' }, 'Якщо повторень накопичується забагато, зменш кількість нових.')),
    card('Озвучення', h('label', { class: 'field' }, h('span', null, 'Акцент'), accent), h('label', { class: 'field' }, h('span', null, 'Швидкість (0,5–1,2)'), num('ttsRate', 0.5, 1.2, 0.1))),
    card('Мета й прогноз',
      h('label', { class: 'field' }, h('span', null, 'Годин до B2 (орієнтир 350–400)'), num('targetHours', 200, 600, 5)),
      h('label', { class: 'field' }, h('span', null, 'Годин, уже набраних до застосунку'), num('hoursBase', 0, 1000, 1))),
    card('Переклад слів через ШІ (необов’язково)',
      h('p', { class: 'muted small' }, 'Вставляєш власний ключ Anthropic API; він зберігається лише в цьому браузері, а запити йдуть напряму з телефона. Потрібен для автоперекладу слів у юнітах. Без нього переклад вписується вручну.'), key),
    card('Резервна копія',
      h('p', { class: 'muted small' }, 'Усі дані лежать лише в браузері цього пристрою. Якщо очистити дані сайту, вони зникнуть. Роби копію час від часу.'),
      h('div', { class: 'col' },
        h('button', { class: 'btn soft wide', onclick: async () => {
          const data = await exportAll();
          const name = `english-trainer-${dayKey()}.json`;
          if (window.AndroidBridge && window.AndroidBridge.saveFile) { window.AndroidBridge.saveFile(name, 'application/json', JSON.stringify(data)); return; }
          const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
          const a = h('a', { href: URL.createObjectURL(blob), download: name });
          document.body.appendChild(a); a.click(); a.remove();
        } }, 'Зберегти копію у файл'),
        h('button', { class: 'btn soft wide', onclick: () => file.click() }, 'Відновити з файлу'), file,
        h('button', { class: 'btn ghost wide', onclick: async () => { const ok = await persistStorage(); toast(ok ? 'Браузер збереже дані надійно' : 'Браузер не підтвердив постійне сховище'); } }, 'Захистити дані від автоочищення'),
        h('button', { class: 'btn danger wide', onclick: async () => {
          if (!(await confirmDialog('Видалити ВСІ дані: підручники, прогрес, журнали?', { ok: 'Видалити все', danger: true }))) return;
          await wipeAll(); toast('Усе видалено'); await app.reload(); location.hash = '#/';
        } }, 'Видалити всі дані'))),
    h('p', { class: 'muted small center' }, 'English Trainer · дані лишаються на твоєму пристрої. Читання PDF: pdf.js (Apache 2.0).')));
}

