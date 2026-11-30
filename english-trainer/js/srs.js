// Інтервальне повторення з фіксованими сходинками: 1 → 3 → 7 → 30 → 90 → 180 днів.
// Помилка скидає картку на початок. Прогрес зараховується лише коли картка «настала».
export const LADDER = [1, 3, 7, 30, 90, 180];
export const DAY = 86400000;

export function startOfDay(ts = Date.now()) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function dayKey(ts = Date.now()) {
  const d = new Date(ts);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function newCard(id, meta = {}) {
  return { id, step: 0, due: 0, reps: 0, lapses: 0, last: 0, isNew: true, ...meta };
}

export function isDue(card, now = Date.now()) {
  if (card.isNew) return false;
  return card.due <= now;
}

// Повертає оновлену картку. firstTryOfSession — чи це перша спроба в цій сесії.
export function review(card, correct, now = Date.now(), { retry = false } = {}) {
  const c = { ...card };
  const wasDue = c.isNew || c.due <= now;
  c.last = now;
  c.reps += 1;
  if (!correct) {
    c.lapses += 1;
    c.step = 0;
    c.due = startOfDay(now) + DAY; // завтра
    c.isNew = false;
    return c;
  }
  if (retry) return c; // повторна спроба після помилки в цій же сесії — крок не змінюємо
  if (wasDue) {
    c.step = Math.min(c.step + 1, LADDER.length);
    c.due = startOfDay(now) + LADDER[c.step - 1] * DAY;
  }
  c.isNew = false;
  return c;
}

export function intervalLabel(card) {
  if (card.isNew) return 'нова';
  const days = Math.max(0, Math.round((card.due - startOfDay()) / DAY));
  if (days <= 0) return 'сьогодні';
  if (days === 1) return 'завтра';
  return `через ${days} дн.`;
}

// 0..1: наскільки добре засвоєно (для відображення біля теми)
export function mastery(cards) {
  if (!cards.length) return 0;
  const sum = cards.reduce((a, c) => a + (c.isNew ? 0 : Math.min(c.step, 4) / 4), 0);
  return sum / cards.length;
}
