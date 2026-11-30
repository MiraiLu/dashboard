// Час навчання, серія днів, тижневі години та прогноз досягнення B2.
import { db } from './db.js';
import { dayKey, startOfDay, DAY } from './srs.js';

export async function addAppMinutes(minutes) {
  if (minutes <= 0) return;
  const id = `app:${dayKey()}`;
  const row = (await db.get('time', id)) || { id, date: dayKey(), minutes: 0, source: 'app' };
  row.minutes += minutes;
  await db.put('time', row);
}

export async function addManualMinutes(minutes, note = '', date = dayKey()) {
  const id = `m:${Date.now()}`;
  await db.put('time', { id, date, minutes, source: 'manual', note });
}

export async function addListening({ title, minutes, date = dayKey() }) {
  const id = `l:${Date.now()}`;
  await db.put('listening', { id, date, title, minutes });
}

function weekStart(ts) {
  const d = new Date(startOfDay(ts));
  const dow = (d.getDay() + 6) % 7; // понеділок = 0
  d.setDate(d.getDate() - dow);
  return d.getTime();
}

function keyToTs(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
}

export function computeProgress({ logRows, timeRows, listenRows, settings, now = Date.now() }) {
  const minutesByDay = new Map();
  const add = (k, m) => minutesByDay.set(k, (minutesByDay.get(k) || 0) + m);
  timeRows.forEach((r) => add(r.date, r.minutes));
  listenRows.forEach((r) => add(r.date, r.minutes));

  const active = new Set();
  logRows.forEach((r) => active.add(dayKey(r.ts)));
  timeRows.forEach((r) => { if (r.minutes > 0) active.add(r.date); });
  listenRows.forEach((r) => { if (r.minutes > 0) active.add(r.date); });

  // серія днів
  let streak = 0;
  let cursor = startOfDay(now);
  if (!active.has(dayKey(cursor))) cursor -= DAY;
  while (active.has(dayKey(cursor))) { streak++; cursor -= DAY; }

  let best = 0, run = 0, prev = null;
  [...active].map(keyToTs).sort((a, b) => a - b).forEach((ts) => {
    run = prev !== null && Math.round((ts - prev) / DAY) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = ts;
  });

  // години по тижнях (останні 8)
  const thisWeek = weekStart(now);
  const weeks = [];
  for (let i = 7; i >= 0; i--) {
    const start = thisWeek - i * 7 * DAY;
    let mins = 0;
    for (let d = 0; d < 7; d++) mins += minutesByDay.get(dayKey(start + d * DAY)) || 0;
    weeks.push({ start, hours: mins / 60 });
  }

  const totalMinutes = [...minutesByDay.values()].reduce((a, b) => a + b, 0);
  const totalHours = (settings.hoursBase || 0) + totalMinutes / 60;

  // темп: години за останні 28 днів / кількість тижнів у вікні
  const firstTs = [...active].map(keyToTs).sort((a, b) => a - b)[0];
  const spanDays = firstTs ? Math.max(7, Math.min(28, Math.round((startOfDay(now) - firstTs) / DAY) + 1)) : 0;
  let recentMin = 0;
  for (let d = 0; d < 28; d++) recentMin += minutesByDay.get(dayKey(now - d * DAY)) || 0;
  const pace = spanDays ? (recentMin / 60) / (spanDays / 7) : 0; // годин на тиждень

  const forecast = (target) => {
    const left = Math.max(0, target - totalHours);
    if (left === 0) return { done: true, ts: now };
    if (pace < 0.1) return null;
    return { done: false, ts: now + (left / pace) * 7 * DAY, weeks: left / pace };
  };

  const todayMin = minutesByDay.get(dayKey(now)) || 0;
  const weekHours = weeks[weeks.length - 1].hours;
  return { streak, best, weeks, totalHours, pace, forecast, todayMin, weekHours, activeDays: active.size, minutesByDay };
}

// Слабкі типи помилок за останні 30 днів.
export function weakTypes(logRows, now = Date.now(), days = 30) {
  const since = now - days * DAY;
  const counts = {};
  let total = 0;
  for (const r of logRows) {
    if (r.ts < since || r.ok || !r.errType) continue;
    counts[r.errType] = (counts[r.errType] || 0) + 1;
    total++;
  }
  const list = Object.entries(counts).map(([type, n]) => ({ type, n, share: n / Math.max(1, total) })).sort((a, b) => b.n - a.n);
  return { list, total, top: list.filter((x) => x.n >= 3).slice(0, 3).map((x) => x.type) };
}
