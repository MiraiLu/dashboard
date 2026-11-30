// Побудова щоденної черги та режим вправ.
import { h, clear, shuffle, pluralUa } from './ui.js';
import { db } from './db.js';
import { review, dayKey, intervalLabel } from './srs.js';
import { checkText, checkWord, renderDiff, escapeHtml } from './check.js';
import { TOPIC_BY_ID, TAGS, TAG_HINTS, blankSentence } from './content.js';
import { cardFor } from './pool.js';
import { speak, hasTTS } from './tts.js';
import { addAppMinutes } from './progress.js';

export const FORM_LABELS = {
  tr_type: 'Переклад UA → EN', tr_tiles: 'Переклад із карток', en_ua: 'EN → UA', cloze: 'Пропуск',
  cloze_type: 'Пропуск (вписати)', fix: 'Знайди помилку', v_en_ua: 'Слово EN → UA', v_ua_en: 'Слово UA → EN',
  v_cloze: 'Слово в реченні', v_listen: 'Диктант слова', v_listen_choice: 'Слово на слух', g_listen: 'Диктант речення', rule: 'Правило',
};

// ---------- черга ----------
function topicKey(it) { return it.topic ? `t:${it.topic}` : `${it.kind}:${(it.unitTitles || [''])[0]}`; }

function interleave(list) {
  const q = shuffle(list);
  for (let i = 1; i < q.length; i++) {
    if (topicKey(q[i]) === topicKey(q[i - 1])) {
      const j = q.findIndex((x, k) => k > i && topicKey(x) !== topicKey(q[i - 1]));
      if (j > 0) [q[i], q[j]] = [q[j], q[i]];
    }
  }
  return q;
}

export function buildQueue(state, pool, weak, { size, focusTag = null, minimum = 10, excludeIds = new Set() } = {}) {
  const now = Date.now();
  const today = dayKey(now);
  const all = [...pool.items.values()].filter((it) => !excludeIds.has(it.id));
  const cardOf = (it) => state.cards.get(it.id);
  const isNew = (it) => { const c = cardOf(it); return !c || c.isNew; };
  const weakSet = new Set(weak || []);
  const bias = (it) => (it.tag && weakSet.has(it.tag) ? -0.6 : 0) + Math.random();

  let cand = all;
  if (focusTag) cand = all.filter((it) => it.kind !== 'r' && (it.tag === focusTag || (focusTag === 'spelling' && it.kind === 'v')));

  const due = cand.filter((it) => { const c = cardOf(it); return c && !c.isNew && c.due <= now; })
    .sort((a, b) => cardOf(a).due - cardOf(b).due).slice(0, size);

  const newToday = [...state.cards.values()].filter((c) => c.introduced === today).length;
  let budget = focusTag ? size : Math.max(0, state.settings.newPerDay - newToday);
  budget = Math.min(budget, size - due.length);

  const newBy = { g: [], b: [], v: [], r: [] };
  cand.filter(isNew).sort((a, b) => bias(a) - bias(b)).forEach((it) => newBy[it.kind].push(it));
  const cycle = ['g', 'g', 'g', 'v', 'b', 'g', 'v', 'r'];
  const caps = { r: 2, v: 3, b: 3, g: 99 };
  const taken = { g: 0, b: 0, v: 0, r: 0 };
  const picked = [];
  const takeNew = (n, ignoreCaps) => {
    let guard = 0;
    while (picked.length < n && guard++ < 200) {
      let progressed = false;
      for (const k of cycle) {
        if (picked.length >= n) break;
        if (newBy[k].length && (ignoreCaps || taken[k] < caps[k])) { picked.push(newBy[k].shift()); taken[k]++; progressed = true; }
      }
      if (!progressed) break;
    }
  };
  takeNew(budget, false);

  const chosen = new Set([...due, ...picked].map((x) => x.id));
  const extras = cand.filter((it) => !chosen.has(it.id) && !isNew(it) && it.kind !== 'r')
    .sort((a, b) => (bias(a) - bias(b)) + ((cardOf(a).step - cardOf(b).step) * 0.15));
  let queue = [...due, ...picked];
  const target = Math.min(size, Math.max(queue.length, minimum));
  for (const it of extras) { if (queue.length >= target) break; queue.push(it); chosen.add(it.id); }
  if (queue.length < Math.min(size, minimum)) {
    const before = picked.length;
    takeNew(before + (Math.min(size, minimum) - queue.length), true);
    queue = [...due, ...picked, ...queue.filter((x) => !due.includes(x) && !picked.includes(x))];
  }
  const counts = { due: due.length, fresh: picked.length, extra: Math.max(0, queue.length - due.length - picked.length) };
  return { items: interleave(queue), counts };
}

// ---------- вибір форми вправи ----------
function uaDistractors(item, pool, n = 3) {
  const same = [], other = [];
  for (const it of pool.items.values()) {
    if (it.kind !== 'g' || it.id === item.id || it.ua === item.ua) continue;
    (it.topic === item.topic ? same : other).push(it.ua);
  }
  const uniq = [...new Set([...shuffle(same), ...shuffle(other)])];
  return uniq.slice(0, n);
}

function availableForms(item, pool, card) {
  const f = {};
  const fresh = !card || card.reps === 0;
  if (item.kind === 'g') {
    const hasGap = !!(item.gap && blankSentence(item.en[0], item.gap));
    const hasOpts = hasGap && item.opts && item.opts.length >= 2;
    if (fresh) {
      if (hasOpts) f.cloze = 3;
      f.tr_tiles = 3;
      if (uaDistractors(item, pool).length >= 3) f.en_ua = 2;
      if (item.bad) f.fix = 1;
    } else {
      f.tr_type = 3; f.tr_tiles = 1.5;
      if (hasOpts) f.cloze = 2;
      if (hasGap) f.cloze_type = 1.2;
      if (item.bad) f.fix = 2;
      if (uaDistractors(item, pool).length >= 3) f.en_ua = 1;
    }
    f.g_listen = 0;
  } else if (item.kind === 'b') {
    const hasGap = !!(item.gap && blankSentence(item.en[0], item.gap));
    if (fresh) { if (hasGap) f.cloze = 3; if (item.bad) f.fix = 1.5; } else { if (item.bad) f.fix = 3; if (hasGap) f.cloze = 2; }
    f.g_listen = 0;
  } else if (item.kind === 'v') {
    const ctxOk = !!item.ctx && new RegExp(`(?<![A-Za-z])${item.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z])`, 'i').test(item.ctx);
    if (item.ua) {
      if (fresh) { f.v_en_ua = 3; } else { f.v_en_ua = 1.2; f.v_ua_en = 3; }
    }
    if (ctxOk) f.v_cloze = fresh ? 1 : 2;
    if (hasTTS()) { f.v_listen = fresh ? 0.6 : 1.5; f.v_listen_choice = 0; }
  } else if (item.kind === 'r') {
    f.rule = 1;
  }
  return f;
}

export function chooseForm(item, pool, card, forced) {
  const f = availableForms(item, pool, card);
  if (forced && forced in f) return forced;
  const entries = Object.entries(f).filter(([, v]) => v > 0);
  if (!entries.length) return null;
  const last = card && card.lastForm;
  const w = entries.map(([k, v]) => [k, k === last && entries.length > 1 ? v * 0.25 : v]);
  const sum = w.reduce((a, [, v]) => a + v, 0);
  let r = Math.random() * sum;
  for (const [k, v] of w) { r -= v; if (r <= 0) return k; }
  return w[0][0];
}

// ---------- форми ----------
const textInputAttrs = { autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done' };

function label(text) { return h('div', { class: 'q-label' }, text); }

function idk(done, item, expected, errType) {
  return h('button', { class: 'btn ghost', onclick: () => done({ ok: false, skipped: true, expected, errType: errType || item.tag || 'other' }) }, 'Не знаю');
}

function wireEnter(el, submit) {
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } });
}

function inputRow(placeholder, submit, rows = 2, value = '') {
  const ta = h('textarea', { class: 'input big', rows, placeholder, ...textInputAttrs }, value);
  wireEnter(ta, submit);
  return ta;
}

const FORMS = {
  tr_type(item, ctx, done) {
    const submit = () => {
      const r = checkText(ta.value, item.en, { tag: item.tag, known: ctx.pool.known });
      if (r.empty) { ta.focus(); return; }
      done(r);
    };
    const ta = inputRow('Напиши англійською', submit);
    return { el: h('div', { class: 'form' }, label('Переклади англійською'), h('div', { class: 'q-text' }, item.ua), ta,
      h('div', { class: 'row' }, idk(done, item, item.en[0]), h('button', { class: 'btn primary grow', onclick: submit }, 'Перевірити'))), focus: () => ta.focus() };
  },

  tr_tiles(item, ctx, done) {
    const words = item.en[0].replace(/[.?!]+$/, '').split(' ');
    const lower = new Set(words.map((w) => w.toLowerCase()));
    const dpool = [];
    const addD = (s) => String(s || '').replace(/[.?!,]+/g, ' ').split(/\s+/).forEach((w) => { if (w && !lower.has(w.toLowerCase())) dpool.push(w); });
    addD(item.bad); (item.opts || []).forEach(addD);
    const dist = [...new Set(shuffle(dpool))].slice(0, 3);
    let tiles = shuffle([...words, ...dist]).map((w, i) => ({ w, i }));
    let chosen = [];
    const ansEl = h('div', { class: 'tile-answer' });
    const bankEl = h('div', { class: 'tile-bank' });
    const goBtn = h('button', { class: 'btn primary grow', onclick: () => submit() }, 'Перевірити');
    const draw = () => {
      clear(ansEl); clear(bankEl);
      if (!chosen.length) ansEl.appendChild(h('span', { class: 'muted' }, 'Торкайся слів, щоб скласти речення'));
      chosen.forEach((t) => ansEl.appendChild(h('button', { class: 'chip', onclick: () => { chosen = chosen.filter((x) => x !== t); draw(); } }, t.w)));
      tiles.filter((t) => !chosen.includes(t)).forEach((t) => bankEl.appendChild(h('button', { class: 'chip', onclick: () => { chosen.push(t); draw(); } }, t.w)));
      goBtn.disabled = !chosen.length;
    };
    const submit = () => {
      if (!chosen.length) return;
      done(checkText(chosen.map((t) => t.w).join(' '), item.en, { tag: item.tag, known: ctx.pool.known }));
    };
    draw();
    return { el: h('div', { class: 'form' }, label('Склади переклад із карток'), h('div', { class: 'q-text' }, item.ua), ansEl, bankEl,
      h('div', { class: 'row' }, idk(done, item, item.en[0]), goBtn)) };
  },

  en_ua(item, ctx, done) {
    const opts = shuffle([item.ua, ...uaDistractors(item, ctx.pool)]);
    const btns = opts.map((o) => h('button', { class: 'opt', onclick: () => done(o === item.ua ? { ok: true, expected: item.ua } : { ok: false, expected: item.ua, answer: o, errType: 'comprehension' }) }, o));
    return { el: h('div', { class: 'form' }, label('Обери правильний переклад'), h('div', { class: 'q-text' }, item.en[0]),
      h('button', { class: 'say', onclick: () => ctx.say(item.en[0]) }, 'Прослухати'), h('div', { class: 'opts' }, btns), idk(done, item, item.ua)) };
  },

  cloze(item, ctx, done) {
    const b = blankSentence(item.en[0], item.gap);
    const opts = shuffle(item.opts);
    const btns = opts.map((o) => h('button', { class: 'opt', onclick: () => {
      if (o === item.gap) return done({ ok: true, expected: item.gap, answer: o });
      const filled = b.before + o + b.after;
      const r = checkText(filled, item.en, { tag: item.tag, known: ctx.pool.known });
      done({ ok: false, expected: item.gap, answer: o, errType: r.errType || item.tag || 'other' });
    } }, o));
    return { el: h('div', { class: 'form' }, label('Обери пропущене'), item.ua ? h('div', { class: 'q-ctx' }, item.ua) : null,
      h('div', { class: 'q-text' }, b.before, h('span', { class: 'blank' }, '     '), b.after),
      h('div', { class: 'opts' }, btns), idk(done, item, item.gap)) };
  },

  cloze_type(item, ctx, done) {
    const b = blankSentence(item.en[0], item.gap);
    const submit = () => {
      const v = input.value.trim();
      if (!v) { input.focus(); return; }
      const r = checkText(b.before + v + b.after, item.en, { tag: item.tag, known: ctx.pool.known });
      done({ ...r, expected: item.gap, answer: v });
    };
    const input = h('input', { class: 'input big', type: 'text', placeholder: 'Впиши пропущене', ...textInputAttrs });
    wireEnter(input, submit);
    return { el: h('div', { class: 'form' }, label('Впиши пропущене'), item.ua ? h('div', { class: 'q-ctx' }, item.ua) : null,
      h('div', { class: 'q-text' }, b.before, h('span', { class: 'blank' }, '     '), b.after), input,
      h('div', { class: 'row' }, idk(done, item, item.gap), h('button', { class: 'btn primary grow', onclick: submit }, 'Перевірити'))), focus: () => input.focus() };
  },

  fix(item, ctx, done) {
    const trick = Math.random() < 0.15 && item.bad;
    const shown = trick ? item.en[0] : item.bad;
    const submit = () => {
      const v = ta.value.trim();
      if (!v) { ta.focus(); return; }
      const r = checkText(v, item.en, { tag: item.tag, known: ctx.pool.known });
      if (!r.ok && v.toLowerCase() === shown.toLowerCase() && !trick) r.errType = item.tag || r.errType;
      done(r);
    };
    const ta = inputRow('Виправлене речення', submit, 3, shown);
    const none = h('button', { class: 'btn ghost', onclick: () => done(trick ? { ok: true, expected: item.en[0], answer: shown } : { ok: false, expected: item.en[0], answer: item.bad, errType: item.tag || 'other', missed: true }) }, 'Помилок немає');
    return { el: h('div', { class: 'form' }, label('Знайди помилку й виправ речення'), item.ua ? h('div', { class: 'q-ctx' }, item.ua) : null, ta,
      h('div', { class: 'row' }, none, h('button', { class: 'btn primary grow', onclick: submit }, 'Перевірити'))), focus: () => { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } };
  },

  v_en_ua(item, ctx, done) {
    const others = [...ctx.pool.items.values()].filter((x) => x.kind === 'v' && x.ua && x.ua !== item.ua && x.id !== item.id).map((x) => x.ua);
    const dist = [...new Set(shuffle(others))].slice(0, 3);
    const opts = shuffle([item.ua, ...dist]);
    if (opts.length < 2) return FORMS.v_ua_en(item, ctx, done);
    const btns = opts.map((o) => h('button', { class: 'opt', onclick: () => done(o === item.ua ? { ok: true, expected: item.ua } : { ok: false, expected: item.ua, answer: o, errType: 'vocab' }) }, o));
    return { el: h('div', { class: 'form' }, label('Що означає слово?'), h('div', { class: 'q-text big' }, item.w, item.pos ? h('span', { class: 'pos' }, ` ${item.pos}`) : null),
      h('div', { class: 'opts' }, btns), idk(done, item, item.ua, 'vocab')) };
  },

  v_ua_en(item, ctx, done) {
    const submit = () => { const r = checkWord(input.value, item.w, false); if (r.empty) { input.focus(); return; } done(r); };
    const input = h('input', { class: 'input big', type: 'text', placeholder: 'Англійською', ...textInputAttrs });
    wireEnter(input, submit);
    return { el: h('div', { class: 'form' }, label('Напиши англійською'), h('div', { class: 'q-text big' }, item.ua, item.pos ? h('span', { class: 'pos' }, ` ${item.pos}`) : null), input,
      h('div', { class: 'row' }, idk(done, item, item.w, 'vocab'), h('button', { class: 'btn primary grow', onclick: submit }, 'Перевірити'))), focus: () => input.focus() };
  },

  v_cloze(item, ctx, done) {
    const m = new RegExp(`(?<![A-Za-z])${item.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z])`, 'i').exec(item.ctx);
    const before = item.ctx.slice(0, m.index), actual = m[0], after = item.ctx.slice(m.index + actual.length);
    const submit = () => { const r = checkWord(input.value, actual, false); if (r.empty) { input.focus(); return; } done({ ...r, errType: r.ok ? r.errType : 'vocab' }); };
    const input = h('input', { class: 'input big', type: 'text', placeholder: 'Впиши слово', ...textInputAttrs });
    wireEnter(input, submit);
    return { el: h('div', { class: 'form' }, label('Впиши пропущене слово'), item.ua ? h('div', { class: 'q-ctx' }, `Підказка: ${item.ua}`) : null,
      h('div', { class: 'q-text' }, before, h('span', { class: 'blank' }, '     '), after), input,
      h('div', { class: 'row' }, idk(done, item, actual, 'vocab'), h('button', { class: 'btn primary grow', onclick: submit }, 'Перевірити'))), focus: () => input.focus() };
  },

  v_listen(item, ctx, done) {
    const submit = () => { const r = checkWord(input.value, item.w, true); if (r.empty) { input.focus(); return; } done(r); };
    const input = h('input', { class: 'input big', type: 'text', placeholder: 'Що ти почув(ла)?', ...textInputAttrs });
    wireEnter(input, submit);
    const play = (slow) => ctx.say(item.w, slow);
    setTimeout(() => play(false), 250);
    return { el: h('div', { class: 'form' }, label('Послухай і впиши слово'),
      h('div', { class: 'row center' }, h('button', { class: 'btn soft', onclick: () => play(false) }, 'Прослухати'), h('button', { class: 'btn soft', onclick: () => play(true) }, 'Повільніше')), input,
      h('div', { class: 'row' }, idk(done, item, item.w, 'spelling'), h('button', { class: 'btn primary grow', onclick: submit }, 'Перевірити'))), focus: () => input.focus() };
  },

  g_listen(item, ctx, done) {
    const submit = () => {
      const r = checkText(ta.value, item.en, { tag: item.tag, known: ctx.pool.known });
      if (r.empty) { ta.focus(); return; }
      done(r);
    };
    const ta = inputRow('Напиши, що почув(ла)', submit);
    const play = (slow) => ctx.say(item.en[0], slow);
    setTimeout(() => play(false), 250);
    return { el: h('div', { class: 'form' }, label('Послухай і запиши речення'),
      h('div', { class: 'row center' }, h('button', { class: 'btn soft', onclick: () => play(false) }, 'Прослухати'), h('button', { class: 'btn soft', onclick: () => play(true) }, 'Повільніше')), ta,
      h('div', { class: 'row' }, idk(done, item, item.en[0], 'spelling'), h('button', { class: 'btn primary grow', onclick: submit }, 'Перевірити'))), focus: () => ta.focus() };
  },

  v_listen_choice(item, ctx, done) {
    const others = [...ctx.pool.items.values()].filter((x) => x.kind === 'v' && x.id !== item.id && x.w !== item.w)
      .sort((a, b) => Math.abs(a.w.length - item.w.length) - Math.abs(b.w.length - item.w.length) + (Math.random() - 0.5) * 3).slice(0, 3).map((x) => x.w);
    const opts = shuffle([item.w, ...others]);
    const play = (slow) => ctx.say(item.w, slow);
    setTimeout(() => play(false), 250);
    const btns = opts.map((o) => h('button', { class: 'opt', onclick: () => done(o === item.w ? { ok: true, expected: item.w } : { ok: false, expected: item.w, answer: o, errType: 'vocab' }) }, o));
    return { el: h('div', { class: 'form' }, label('Яке слово ти почув(ла)?'),
      h('div', { class: 'row center' }, h('button', { class: 'btn soft', onclick: () => play(false) }, 'Прослухати'), h('button', { class: 'btn soft', onclick: () => play(true) }, 'Повільніше')),
      h('div', { class: 'opts' }, btns), idk(done, item, item.w, 'vocab')) };
  },

  rule(item, ctx, done) {
    const topic = TOPIC_BY_ID[item.topic];
    const ex = topic.items.slice(0, 2).map((it) => h('div', { class: 'ex' }, h('div', null, it[1]), h('div', { class: 'muted' }, it[0])));
    const reveal = h('div', { class: 'rule-body hidden' },
      topic.rule.split('\n').map((p) => h('p', null, p)), h('div', { class: 'ex-box' }, ex),
      h('div', { class: 'row' },
        h('button', { class: 'btn ghost grow', onclick: () => done({ ok: false, expected: '', errType: 'other', rule: true }, { skipFeedback: true }) }, 'Ще ні'),
        h('button', { class: 'btn primary grow', onclick: () => done({ ok: true, expected: '', rule: true }, { skipFeedback: true }) }, 'Знаю')));
    const show = h('button', { class: 'btn primary wide', onclick: () => { reveal.classList.remove('hidden'); show.remove(); } }, 'Показати правило');
    return { el: h('div', { class: 'form' }, label('Згадай правило'), h('div', { class: 'q-text' }, topic.name), h('div', { class: 'q-ctx' }, topic.q), show, reveal) };
  },
};

// ---------- зворотний зв'язок ----------
function enSentence(item) { return item.kind === 'v' ? item.w : item.en[0]; }

function feedbackEl(item, form, r, ctx, nextCard) {
  const head = r.ok ? (r.soft ? 'Правильно, але є помилка в написанні' : 'Правильно') : (r.skipped ? 'Відповідь' : 'Неправильно');
  const box = h('div', { class: 'fb ' + (r.ok ? 'ok' : 'bad') }, h('div', { class: 'fb-head' }, head));
  const typedForms = ['tr_type', 'tr_tiles', 'fix', 'g_listen'];

  if (!r.ok && typedForms.includes(form) && r.answer && !r.skipped) {
    const d = renderDiff(r.answer, r.expected);
    box.appendChild(h('div', { class: 'fb-line' }, h('span', { class: 'fb-k' }, 'Твоя відповідь'), h('span', { html: d.answerHtml })));
    box.appendChild(h('div', { class: 'fb-line' }, h('span', { class: 'fb-k' }, 'Правильно'), h('span', { html: d.expectedHtml })));
  } else if (r.soft && r.answer) {
    const d = renderDiff(r.answer, r.expected);
    box.appendChild(h('div', { class: 'fb-line' }, h('span', { class: 'fb-k' }, 'Ти написав(ла)'), h('span', { html: d.answerHtml })));
    box.appendChild(h('div', { class: 'fb-line' }, h('span', { class: 'fb-k' }, 'Правильно'), h('span', { html: d.expectedHtml })));
  } else if (form === 'fix' && r.missed) {
    box.appendChild(h('div', { class: 'fb-line' }, h('span', { class: 'fb-k' }, 'Було'), h('span', { html: escapeHtml(item.bad) })));
    box.appendChild(h('div', { class: 'fb-line' }, h('span', { class: 'fb-k' }, 'Правильно'), h('span', { html: `<b>${escapeHtml(item.en[0])}</b>` })));
  } else if (!r.ok) {
    if (r.answer) box.appendChild(h('div', { class: 'fb-line' }, h('span', { class: 'fb-k' }, 'Твоя відповідь'), h('span', { class: 'dw-bad' }, r.answer)));
    box.appendChild(h('div', { class: 'fb-line' }, h('span', { class: 'fb-k' }, 'Правильно'), h('span', { class: 'dw-good' }, r.expected)));
  }

  if (item.kind === 'g' || item.kind === 'b') {
    box.appendChild(h('div', { class: 'fb-full' },
      h('div', { class: 'fb-en' }, item.en[0]), item.ua ? h('div', { class: 'muted' }, item.ua) : null,
      h('button', { class: 'say', onclick: () => ctx.say(item.en[0]) }, 'Прослухати')));
  } else if (item.kind === 'v') {
    box.appendChild(h('div', { class: 'fb-full' },
      h('div', { class: 'fb-en' }, item.w, item.pos ? h('span', { class: 'pos' }, ` ${item.pos}`) : null), item.ua ? h('div', { class: 'muted' }, item.ua) : null,
      item.ctx ? h('div', { class: 'muted' }, item.ctx) : null,
      h('button', { class: 'say', onclick: () => ctx.say(item.w) }, 'Прослухати')));
  }

  if ((!r.ok || r.soft) && r.errType) {
    box.appendChild(h('div', { class: 'fb-tag' }, h('span', { class: 'tagchip' }, TAGS[r.errType] || r.errType), h('span', null, TAG_HINTS[r.errType] || '')));
  }
  if (item.topic && TOPIC_BY_ID[item.topic]) {
    const t = TOPIC_BY_ID[item.topic];
    const det = h('details', { class: 'fb-rule' }, h('summary', null, `Правило · ${t.name}`), t.rule.split('\n').map((p) => h('p', null, p)));
    if (!r.ok) det.open = true;
    box.appendChild(det);
  }
  box.appendChild(h('div', { class: 'fb-next muted' }, `Повернеться: ${intervalLabel(nextCard)}`));
  return box;
}

// ---------- сесія ----------
let activeSession = null;
export function abortActiveSession() { if (activeSession) { activeSession.abort(); activeSession = null; } }

export function runSession(root, state, pool, initial, opts = {}) {
  const { title = 'Сесія', onExit, refill, forceForm } = opts;
  const queue = initial.map((it) => ({ item: it, retry: false }));
  const stats = { total: 0, ok: 0, soft: 0, errs: {}, newCards: 0, minutes: 0, startedAt: Date.now() };
  let idx = 0, last = Date.now(), pendingMs = 0, aborted = false;
  const known = pool.known;
  const ctx = {
    pool, known,
    say: (text, slow) => speak(text, { accent: state.settings.accent, rate: slow ? 0.6 : state.settings.ttsRate }),
  };

  const tick = () => {
    const now = Date.now();
    if (!document.hidden) pendingMs += Math.min(now - last, 90000);
    last = now;
  };
  const flush = async () => {
    const m = pendingMs / 60000;
    pendingMs = 0;
    stats.minutes += m;
    await addAppMinutes(m);
  };

  const session = { abort: () => { aborted = true; flush(); } };
  activeSession = session;

  const total = () => queue.length;

  function shell(inner) {
    clear(root);
    const pct = Math.round((idx / Math.max(1, total())) * 100);
    root.appendChild(h('div', { class: 'run' },
      h('div', { class: 'run-top' },
        h('button', { class: 'icon-btn', 'aria-label': 'Вийти', onclick: () => { tick(); flush(); activeSession = null; onExit && onExit(stats, true); } }, '✕'),
        h('div', { class: 'bar' }, h('div', { class: 'bar-fill', style: { width: pct + '%' } })),
        h('div', { class: 'run-count' }, `${Math.min(idx + 1, total())}/${total()}`)),
      h('div', { class: 'run-body' }, inner)));
  }

  function showCard() {
    if (aborted) return;
    if (idx >= queue.length) return finish();
    const entry = queue[idx];
    const item = entry.item;
    const card = cardFor(state, item.id);
    let form = entry.form || chooseForm(item, pool, card, forceForm);
    if (!form) { idx++; return showCard(); }
    entry.form = form;
    const built = FORMS[form](item, ctx, (result, o) => answer(entry, form, result, o || {}));
    shell(built.el);
    last = Date.now();
    if (built.focus) setTimeout(built.focus, 60);
  }

  async function answer(entry, form, r, o) {
    if (entry.answered) return;
    entry.answered = true;
    tick();
    const item = entry.item;
    const prev = cardFor(state, item.id);
    const ok = !!r.ok;
    let next = prev;
    if (!(entry.retry && !ok)) {
      next = review(prev, ok, Date.now(), { retry: entry.retry });
      if (prev.isNew) { next.introduced = dayKey(); stats.newCards++; }
      next.lastForm = form;
    }
    state.cards.set(item.id, next);
    await db.put('cards', next);
    const errType = (!ok || r.soft) ? (r.errType || item.tag || 'other') : null;
    await db.put('log', {
      ts: Date.now(), itemId: item.id, kind: item.kind, topic: item.topic || null, form, tag: item.tag || null,
      ok, soft: !!r.soft, errType, answer: r.answer || '', expected: r.expected || '', retry: !!entry.retry,
    });
    if (!entry.retry) {
      stats.total++;
      if (ok) stats.ok++;
      if (r.soft) stats.soft++;
      if (errType) stats.errs[errType] = (stats.errs[errType] || 0) + 1;
    }
    flush();
    if (!ok && !entry.retry) {
      const at = Math.min(idx + 4, queue.length);
      queue.splice(at, 0, { item, retry: true });
    }
    if (o.skipFeedback) { idx++; showCard(); return; }
    const fb = feedbackEl(item, form, r, ctx, next);
    const nextBtn = h('button', { class: 'btn primary wide', onclick: () => { tick(); idx++; showCard(); } }, idx + 1 >= queue.length ? 'Завершити' : 'Далі');
    const body = root.querySelector('.run-body');
    body.querySelectorAll('input,textarea,button.opt,button.chip,.btn').forEach((e) => { e.disabled = true; });
    body.querySelectorAll('button.opt').forEach((e) => {
      const t = e.textContent;
      if (t === String(r.expected)) e.classList.add('correct');
      else if (r.answer && t === String(r.answer)) e.classList.add('wrong');
    });
    body.appendChild(fb);
    body.appendChild(nextBtn);
    nextBtn.focus({ preventScroll: true });
    fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function finish() {
    tick(); flush();
    activeSession = null;
    clear(root);
    const errList = Object.entries(stats.errs).sort((a, b) => b[1] - a[1]);
    const mins = Math.max(1, Math.round(stats.minutes));
    root.appendChild(h('div', { class: 'run' },
      h('div', { class: 'run-body summary' },
        h('h2', null, 'Сесію завершено'),
        h('div', { class: 'stats3' },
          h('div', null, h('b', null, `${stats.ok}/${stats.total}`), h('span', null, 'правильно')),
          h('div', null, h('b', null, String(mins)), h('span', null, pluralUa(mins, 'хвилина', 'хвилини', 'хвилин'))),
          h('div', null, h('b', null, String(stats.newCards)), h('span', null, 'нових'))),
        errList.length ? h('div', { class: 'card' }, h('div', { class: 'card-title' }, 'Де були помилки'),
          errList.map(([t, n]) => h('div', { class: 'row-between' }, h('span', null, TAGS[t] || t), h('b', null, String(n))))) : h('p', { class: 'muted' }, 'Без помилок. Чудово!'),
        h('div', { class: 'col' },
          refill ? h('button', { class: 'btn soft wide', onclick: async () => {
            const more = await refill();
            if (!more.length) { return; }
            more.forEach((it) => queue.push({ item: it, retry: false }));
            last = Date.now(); showCard();
          } }, 'Ще кілька хвилин') : null,
          h('button', { class: 'btn primary wide', onclick: () => onExit && onExit(stats, false) }, 'Готово')))));
  }

  const vis = () => { if (document.hidden) { tick(); } else { last = Date.now(); } };
  document.addEventListener('visibilitychange', vis);
  const origAbort = session.abort;
  session.abort = () => { document.removeEventListener('visibilitychange', vis); origAbort(); };

  showCard();
  return session;
}
