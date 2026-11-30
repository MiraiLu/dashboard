// Імпорт PDF підручника повністю в браузері: файл нікуди не завантажується.
import * as pdfjsLib from '../vendor/pdfjs/pdf.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;

export async function readPdf(file, onProgress = () => {}) {
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const tc = await page.getTextContent();
    pages.push(linesFromItems(tc.items, page.getViewport({ scale: 1 }).width).join('\n'));
    onProgress(i, pdf.numPages);
    page.cleanup();
  }
  let outline = [];
  try { outline = await readOutline(pdf); } catch (e) { outline = []; }
  return { pages, outline, numPages: pdf.numPages };
}

// Групує текстові фрагменти в рядки за вертикальною позицією. Якщо сторінка двоколонкова
// (у багатьох рядках є широкий проміжок біля центру), спершу читає ліву колонку, потім праву.
export function linesFromItems(items, pageWidth = 0) {
  const rows = [];
  for (const it of items) {
    if (!it.str || !it.str.trim()) continue;
    const x = it.transform[4], y = it.transform[5];
    let row = rows.find((r) => Math.abs(r.y - y) < 3);
    if (!row) { row = { y, parts: [] }; rows.push(row); }
    row.parts.push({ x, w: it.width || 0, str: it.str });
  }
  rows.sort((a, b) => b.y - a.y);
  const maxX = Math.max(pageWidth, ...rows.flatMap((r) => r.parts.map((p) => p.x + p.w)));
  const gap = Math.max(14, maxX * 0.03);
  const mid = maxX / 2;
  for (const r of rows) {
    r.parts.sort((a, b) => a.x - b.x);
    r.segs = [];
    let cur = null;
    for (const p of r.parts) {
      if (cur && p.x - cur.x1 <= gap) { cur.text += (p.x - cur.x1 > 1 ? ' ' : '') + p.str; cur.x1 = p.x + p.w; }
      else { cur = { x0: p.x, x1: p.x + p.w, text: p.str }; r.segs.push(cur); }
    }
  }
  const crosses = rows.filter((r) => r.segs.some((a, i) => { const b = r.segs[i + 1]; return b && a.x1 <= mid * 1.12 && b.x0 >= mid * 0.88; })).length;
  const clean = (t) => t.replace(/\s+/g, ' ').trim();
  if (crosses >= 4 && crosses >= rows.length * 0.3) {
    const left = [], right = [];
    for (const r of rows) {
      const l = r.segs.filter((s) => s.x0 < mid * 0.9).map((s) => s.text).join(' ');
      const rt = r.segs.filter((s) => s.x0 >= mid * 0.9).map((s) => s.text).join(' ');
      if (clean(l)) left.push(clean(l));
      if (clean(rt)) right.push(clean(rt));
    }
    return left.concat(right);
  }
  return rows.map((r) => clean(r.segs.map((s) => s.text).join(' '))).filter(Boolean);
}

async function readOutline(pdf) {
  const outline = await pdf.getOutline();
  if (!outline) return [];
  const flat = [];
  const walk = (nodes, depth) => {
    for (const n of nodes) {
      flat.push({ title: n.title || '', dest: n.dest, depth });
      if (n.items && depth < 1) walk(n.items, depth + 1);
    }
  };
  walk(outline, 0);
  const res = [];
  for (const n of flat) {
    try {
      let dest = n.dest;
      if (typeof dest === 'string') dest = await pdf.getDestination(dest);
      if (!Array.isArray(dest)) continue;
      const ref = dest[0];
      const page = typeof ref === 'object' ? await pdf.getPageIndex(ref) : ref;
      res.push({ title: n.title, page });
    } catch (e) { /* пропускаємо пошкоджену закладку */ }
  }
  return res;
}

// ---------- пошук юнітів ----------
const HEAD_UNIT = /^\s*(?:unit|module|lesson|chapter)\s+(\d{1,2})\b\s*[:.\-–—]?\s*(.{0,60})$/i;
const HEAD_LESSON = /^\s*(\d{1,2})\s?[A-F]\s+([A-Z][\w' ,&-]{2,50})$/;

function headingScan(pages, re) {
  const found = [];
  pages.forEach((text, p) => {
    const lines = text.split('\n').slice(0, 8);
    for (const line of lines) {
      const m = line.match(re);
      if (m) { found.push({ num: +m[1], title: (m[2] || '').trim(), page: p }); break; }
    }
  });
  return found;
}

// Залишає перший безперервний блок кожного номера (далі — ключі відповідей тощо).
function collapse(found) {
  const seen = new Set();
  const out = [];
  let last = null;
  for (const f of found) {
    if (last && last.num === f.num) continue;
    if (seen.has(f.num)) { last = f; continue; }
    seen.add(f.num);
    out.push(f);
    last = f;
  }
  return out;
}

export function detectUnits(pages, outline = []) {
  const n = pages.length;
  let starts = [];
  const olUnits = outline.filter((o) => /^\s*(unit|module|lesson)?\s*\d{1,2}\b/i.test(o.title) || /\bunit\b/i.test(o.title));
  if (olUnits.length >= 2) {
    starts = olUnits.map((o, i) => {
      const m = o.title.match(/(\d{1,2})/);
      const title = o.title.replace(/\s+/g, ' ').trim();
      return { num: m ? +m[1] : i + 1, title, page: o.page, fromOutline: true };
    });
    starts = collapse(starts.sort((a, b) => a.page - b.page));
  }
  if (starts.length < 2) {
    for (const re of [HEAD_UNIT, HEAD_LESSON]) {
      const c = collapse(headingScan(pages, re));
      if (c.length >= 2) { starts = c; break; }
    }
  }
  starts.sort((a, b) => a.page - b.page);
  return starts.map((s, i) => {
    const to = i + 1 < starts.length ? starts[i + 1].page - 1 : n - 1;
    const base = s.fromOutline ? s.title : `Unit ${s.num}${s.title ? ' · ' + s.title : ''}`;
    return { num: s.num, title: base, from: s.page, to: Math.max(s.page, to) };
  });
}

// ---------- речення ----------
export function extractSentences(text, max = 80) {
  const flat = text.replace(/-\n(?=[a-z])/g, '').replace(/\n+/g, ' ').replace(/\s+/g, ' ');
  const parts = flat.split(/(?<=[.?!])\s+(?=[A-Z])/);
  const seen = new Set();
  const out = [];
  for (let s of parts) {
    s = s.trim();
    const words = s.split(' ');
    if (words.length < 4 || words.length > 16) continue;
    if (!/^[A-Z]/.test(s) || !/[.?!]$/.test(s)) continue;
    if (/[_…]|\.{2,}|[()[\]{}/|\\@#*=<>]|\d/.test(s)) continue;
    if (/^(unit|exercise|page|track|listen|read|write|speak|complete|match|choose|work|look|use|answer|tick|circle|underline)\b/i.test(s)) continue;
    if (!/^[A-Za-z' ,.?!"’‘“”;:-]+$/.test(s)) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"'));
    if (out.length >= max) break;
  }
  return out;
}

// ---------- лексика ----------
const POS = '(?:n|v|adj|adv|prep|pron|conj|det|exclam|phr v|phr|modal v|aux v|interj|num)';
const VOCAB_LINE = new RegExp(`^\\s*([A-Za-z][A-Za-z' \\-]{1,34}?)\\s*\\(\\s*(${POS})(?:[\\s,;/)]|$)`);

const STOP = new Set(('about above after again against all also always am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers herself him himself his how i if in into is it its itself just let like me more most my myself no nor not now of off on once only or other our ours out over own same she should so some such than that the their theirs them then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours yourself also another around away back because come day does done even every first get give going good great into know last left life long look made make many may much must never new next off often old one people place put right said say see seem should since still take tell think three time two use want way well went work year yes yet'.split(' ')));

export function extractVocab(text) {
  const entries = [];
  const seen = new Set();
  for (const line of text.split('\n')) {
    const m = line.match(VOCAB_LINE);
    if (!m) continue;
    const w = m[1].trim().toLowerCase();
    if (w.length < 2 || seen.has(w)) continue;
    seen.add(w);
    entries.push({ w, pos: m[2], sel: true, auto: 'list' });
  }
  if (entries.length >= 5) return entries.slice(0, 80);
  // запасний варіант: частотні змістовні слова (за замовчуванням не вибрані)
  const counts = new Map();
  for (const t of text.toLowerCase().match(/\b[a-z]{4,}\b/g) || []) {
    if (STOP.has(t)) continue;
    counts.set(t, (counts.get(t) || 0) + 1);
  }
  const ranked = [...counts.entries()].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, 40);
  const extra = ranked.filter(([w]) => !seen.has(w)).map(([w]) => ({ w, pos: '', sel: false, auto: 'freq' }));
  return entries.concat(extra);
}

export function contextFor(word, sentences) {
  const re = new RegExp(`(?<![A-Za-z])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z])`, 'i');
  const hit = sentences.find((s) => re.test(s));
  return hit || '';
}

// ---------- збір юніту з діапазону сторінок ----------
export function buildUnitFromPages(pages, from, to) {
  const text = pages.slice(from, to + 1).join('\n');
  const sentences = extractSentences(text);
  const vocab = extractVocab(text).map((v) => ({ ...v, ua: '', ctx: contextFor(v.w, sentences) }));
  return { text: text.slice(0, 90000), sentences, vocab };
}
