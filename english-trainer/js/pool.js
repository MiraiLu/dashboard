// Збирає пул вправ лише з пройдених юнітів + завантажує стан.
import { db, getMeta } from './db.js';
import { TOPICS, TOPIC_BY_ID } from './content.js';
import { newCard } from './srs.js';

export const DEFAULT_SETTINGS = {
  accent: 'en-GB',
  ttsRate: 0.9,
  sessionSize: 15,
  newPerDay: 8,
  targetHours: 375,
  hoursBase: 0,
  aiKey: '',
  autoStart: true,
};

export async function loadState() {
  const [books, units, cardRows, settings] = await Promise.all([
    db.all('books'), db.all('units'), db.all('cards'), getMeta('settings', {}),
  ]);
  units.sort((a, b) => a.bookId.localeCompare(b.bookId) || (a.num - b.num) || (a.from - b.from));
  return {
    books, units,
    cards: new Map(cardRows.map((c) => [c.id, c])),
    settings: { ...DEFAULT_SETTINGS, ...settings },
  };
}

// ---------- автоматичні «знайди помилку» з речень підручника ----------
const NOT_VERBS = new Set(['is', 'was', 'always', 'sometimes', 'perhaps', 'this', 'less', 'across', 'besides', 'yes', 'its', 'us', 'does', 'has', 'goes']);
const ING = (b) => (b.endsWith('e') && !b.endsWith('ee') ? b.slice(0, -1) + 'ing' : b + 'ing');

function baseOf(third) {
  if (third.endsWith('ies')) return third.slice(0, -3) + 'y';
  if (/(sh|ch|x|ss|zz)es$/.test(third)) return third.slice(0, -2);
  if (third.endsWith('oes')) return third.slice(0, -2);
  return third.slice(0, -1);
}

export function mutateSentence(s) {
  const toks = s.split(' ');
  const strip = (w) => w.replace(/[.,?!]+$/g, '');
  if (/^(He|She|It)$/.test(toks[0])) {
    for (let i = 1; i <= 3 && i < toks.length; i++) {
      const w = strip(toks[i]);
      if (/^[a-z]{3,}s$/.test(w) && !NOT_VERBS.has(w) && !/^(my|his|her|our|their)$/.test(toks[i - 1])) {
        const base = baseOf(w);
        if (base.length < 2) continue;
        const copy = toks.slice();
        copy[i] = toks[i].replace(w, base);
        return { bad: copy.join(' '), gap: w, tag: 'verb_form', opts: [w, base, ING(base)] };
      }
      if (/^[a-z]{3,}$/.test(w) && !/^(always|usually|often|never|sometimes|also|really|just|only|still|not|already|never)$/.test(w)) break;
    }
  }
  const m = s.match(/\b(doesn't|does not) ([a-z]{3,})\b/);
  if (m) {
    const base = m[2];
    return { bad: s.replace(m[0], `${m[1]} ${base}s`), gap: base, tag: 'verb_form', opts: [base, base + 's', ING(base)] };
  }
  return null;
}

// ---------- пул ----------
export function buildPool(units) {
  const items = new Map();
  const topicUnits = new Map();
  const known = new Set();
  const addKnown = (str) => String(str || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z' ]/g, ' ').split(/\s+/).forEach((w) => w && known.add(w));

  for (const t of TOPICS) for (const it of t.items) { addKnown(it[1]); addKnown(it[3]); (it[5] || []).forEach(addKnown); (it[6] || []).forEach(addKnown); }

  const done = units.filter((u) => u.done);
  for (const u of done) {
    for (const tid of u.topics || []) {
      if (!TOPIC_BY_ID[tid]) continue;
      if (!topicUnits.has(tid)) topicUnits.set(tid, []);
      topicUnits.get(tid).push(u);
    }
    addKnown(u.text);
    (u.sentences || []).forEach(addKnown);
    (u.vocab || []).forEach((v) => addKnown(v.w));
  }

  for (const [tid, us] of topicUnits) {
    const topic = TOPIC_BY_ID[tid];
    items.set(`r:${tid}`, { id: `r:${tid}`, kind: 'r', topic: tid, tag: null, unitTitles: us.map((u) => u.title) });
    topic.items.forEach((it, i) => {
      const [ua, en, gap, bad, tag, opts, alt] = it;
      const id = `g:${tid}:${i}`;
      items.set(id, { id, kind: 'g', topic: tid, ua, en: [en, ...(alt || [])], gap, bad, tag, opts, unitTitles: us.map((u) => u.title) });
    });
  }

  for (const u of done) {
    let count = 0;
    (u.sentences || []).forEach((s, i) => {
      if (count >= 8) return;
      const mu = mutateSentence(s);
      if (!mu) return;
      count++;
      const id = `b:${u.id}:${i}`;
      items.set(id, { id, kind: 'b', topic: null, en: [s], gap: mu.gap, bad: mu.bad, tag: mu.tag, opts: mu.opts, unitTitles: [u.title] });
    });
    for (const v of u.vocab || []) {
      if (!v.sel) continue;
      const id = `v:${u.id}:${v.w}`;
      items.set(id, { id, kind: 'v', topic: null, w: v.w, pos: v.pos, ua: (v.ua || '').trim(), ctx: v.ctx || '', tag: 'vocab', unitTitles: [u.title] });
    }
  }
  return { items, known, topicUnits };
}

export function cardFor(state, id) {
  return state.cards.get(id) || newCard(id);
}

export function topicName(id) { return (TOPIC_BY_ID[id] || {}).name || id; }
