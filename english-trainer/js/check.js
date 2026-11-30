// Перевірка відповідей: нормалізація, порівняння, діф, класифікація помилок.

const AUX = new Set(['do', 'does', 'did', 'am', 'is', 'are', 'was', 'were', 'be', 'been', 'have', 'has', 'had', 'will', 'would', 'can', 'could', 'must', 'should', 'not']);
const ARTICLES = new Set(['a', 'an', 'the']);
const PREPS = new Set(['at', 'on', 'in', 'to', 'for', 'of', 'from', 'with', 'by', 'about', 'into']);

export function clean(s) {
  return String(s)
    .replace(/[’‘`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—-]/g, ' ')
    .toLowerCase();
}

// Базові токени без розкриття скорочень (для відображення діфа).
export function rawTokens(s) {
  return clean(s).replace(/[^a-z0-9'\s]/g, ' ').split(/\s+/).filter(Boolean);
}

const PRON_S = new Set(['he', 'she', 'it', 'that', 'there', 'here', 'what', 'who', 'where', 'how', 'when', 'why', 'this']);

// Повертає масив можливих розкриттів скорочень (кожен — масив токенів).
export function variants(s) {
  const toks = rawTokens(s);
  let results = [[]];
  const push = (opts) => {
    const next = [];
    for (const r of results) for (const o of opts) next.push([...r, ...o]);
    results = next.slice(0, 16);
  };
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    const prev = toks[i - 1];
    if (t === "can't" || t === 'cannot') push([['can', 'not']]);
    else if (t === "won't") push([['will', 'not']]);
    else if (t === "shan't") push([['shall', 'not']]);
    else if (t === "ain't") push([['is', 'not']]);
    else if (t.endsWith("n't")) push([[t.slice(0, -3), 'not']]);
    else if (t === "i'm") push([['i', 'am']]);
    else if (t === "let's") push([['let', 'us']]);
    else if (t.endsWith("'re")) push([[t.slice(0, -3), 'are']]);
    else if (t.endsWith("'ve")) push([[t.slice(0, -3), 'have']]);
    else if (t.endsWith("'ll")) push([[t.slice(0, -3), 'will']]);
    else if (t.endsWith("'d")) push([[t.slice(0, -2), 'would'], [t.slice(0, -2), 'had']]);
    else if (t.endsWith("'s") && PRON_S.has(t.slice(0, -2))) push([[t.slice(0, -2), 'is'], [t.slice(0, -2), 'has']]);
    else push([[t]]);
    void prev;
  }
  return results;
}

export function normKey(tokens) { return tokens.join(' '); }

export function sameSentence(a, b) {
  const va = variants(a).map(normKey);
  const vb = new Set(variants(b).map(normKey));
  return va.some((k) => vb.has(k));
}

// Відстань Дамерау–Левенштейна (перестановка сусідніх літер = 1).
export function lev(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...new Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[m][n];
}

// LCS-діф двох масивів токенів. Повертає множини індексів, що не збіглися.
export function diffTokens(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) {
    dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  }
  const badA = new Set(a.map((_, i) => i));
  const badB = new Set(b.map((_, i) => i));
  let i = 0, j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) { badA.delete(i); badB.delete(j); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return { badA, badB };
}

function bestExpected(answer, expecteds) {
  const at = rawTokens(answer);
  let best = expecteds[0], bestScore = Infinity;
  for (const e of expecteds) {
    const et = rawTokens(e);
    const { badA, badB } = diffTokens(at, et);
    const score = badA.size + badB.size;
    if (score < bestScore) { bestScore = score; best = e; }
  }
  return best;
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Підсвічує розбіжності. Повертає { answerHtml, expectedHtml }.
export function renderDiff(answer, expected) {
  const at = String(answer).trim().split(/\s+/).filter(Boolean);
  const et = String(expected).trim().split(/\s+/).filter(Boolean);
  const norm = (w) => clean(w).replace(/[^a-z0-9']/g, '');
  const { badA, badB } = diffTokens(at.map(norm), et.map(norm));
  const mk = (toks, bad, cls) => toks.map((w, i) => (bad.has(i) ? `<span class="${cls}">${escapeHtml(w)}</span>` : escapeHtml(w))).join(' ');
  return { answerHtml: mk(at, badA, 'dw-bad'), expectedHtml: mk(et, badB, 'dw-good') };
}

// Класифікація помилки за розбіжностями. known — множина відомих слів (для опечаток).
export function classify(answer, expected, itemTag, known) {
  const at = rawTokens(answer), et = rawTokens(expected);
  const found = [];
  if (at.length === et.length && [...at].sort().join(' ') === [...et].sort().join(' ') && at.join(' ') !== et.join(' ')) {
    found.push('word_order');
  } else {
    const { badA, badB } = diffTokens(at, et);
    const wrong = [...badA].map((i) => at[i]);
    const miss = [...badB].map((i) => et[i]);
    const all = [...wrong, ...miss];
    if (all.some((w) => ARTICLES.has(w))) found.push('articles');
    if (all.some((w) => PREPS.has(w))) found.push('prepositions');
    if (all.some((w) => AUX.has(w))) found.push('aux');
    // замінені слова зі спільним коренем → форма слова
    for (const w of wrong) for (const m of miss) {
      if (w === m) continue;
      const stem = Math.min(3, w.length, m.length);
      if (w.slice(0, stem) === m.slice(0, stem) && !ARTICLES.has(w) && !PREPS.has(w) && !AUX.has(w)) {
        const adj = /^(more|most)$/.test(w) || /(er|est)$/.test(m) || /(er|est)$/.test(w);
        found.push(adj ? 'adj_form' : 'verb_form');
      }
    }
    // слова, яких немає в жодному словнику → правопис
    for (const w of wrong) {
      if (known && !known.has(w) && !AUX.has(w)) {
        if (miss.some((m) => lev(w, m) <= 2)) found.push('spelling');
      }
    }
    if (!found.length && (wrong.length || miss.length)) found.push(itemTag || 'vocab');
  }
  if (itemTag && found.includes(itemTag)) return itemTag;
  if (itemTag === 'tense' && (found.includes('aux') || found.includes('verb_form'))) return 'tense';
  if (itemTag === 'calque' && found.length) return 'calque';
  return found[0] || itemTag || 'other';
}

// Основна перевірка вільної відповіді. expecteds — усі прийнятні варіанти.
export function checkText(answer, expecteds, { tag, known } = {}) {
  const a = String(answer).trim();
  if (!a) return { ok: false, empty: true, expected: expecteds[0], errType: tag || 'other' };
  for (const e of expecteds) {
    if (sameSentence(a, e)) return { ok: true, expected: e, answer: a };
  }
  const best = bestExpected(a, expecteds);
  // опечатка: різниця в одному слові, якого не існує в наших словниках
  const at = rawTokens(a), et = rawTokens(best);
  if (at.length === et.length) {
    const idx = at.map((w, i) => (w === et[i] ? -1 : i)).filter((i) => i >= 0);
    if (idx.length === 1) {
      const w = at[idx[0]], m = et[idx[0]];
      if (lev(w, m) <= 1 && w.length > 3 && known && !known.has(w) && !AUX.has(w)) {
        return { ok: true, soft: true, errType: 'spelling', expected: best, answer: a };
      }
    }
  }
  const errType = classify(a, best, tag, known);
  return { ok: false, expected: best, answer: a, errType };
}

// strict: для диктанту правопис і є метою, тому опечатки не прощаємо.
export function checkWord(answer, word, strict = false) {
  const a = clean(answer).trim().replace(/\s+/g, ' ');
  const w = clean(word).trim().replace(/\s+/g, ' ');
  if (!a) return { ok: false, empty: true, expected: word, errType: 'spelling' };
  if (a === w) return { ok: true, expected: word, answer: answer.trim() };
  if (!strict && lev(a, w) <= 1 && w.length >= 5) return { ok: true, soft: true, errType: 'spelling', expected: word, answer: answer.trim() };
  return { ok: false, expected: word, answer: answer.trim(), errType: lev(a, w) <= 2 ? 'spelling' : 'vocab' };
}
