/**
 * Small deterministic helpers: string hashing, a seeded PRNG and the daily pick.
 * Everything here is pure, so the same date gives the same item on every device.
 */

/** cyrb53: fast 53-bit string hash with good spread. */
export function hash(str: string, seed = 0): number {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

/** mulberry32: seeded PRNG returning floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates shuffle with an injectable random source. */
export function shuffle<T>(arr: readonly T[], rand: () => number = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
}

/** Local calendar date as YYYY-MM-DD (not UTC, so the daily flips at the player's midnight). */
export function dateKey(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Local midnight of a YYYY-MM-DD day. */
export function parseDay(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

/** The day `n` days after `key` (before it when negative). */
export function addDays(key: string, n: number): string {
  const d = parseDay(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

/** True for a real date with a daily: from launch day up to today. */
export const isPlayable = (key: string, today = dateKey()): boolean =>
  /^\d{4}-\d\d-\d\d$/.test(key) && dateKey(parseDay(key)) === key && key >= LAUNCH && key <= today;

/** Calendar page for a YYYY-MM month: its days, after one null per empty cell (weeks start on Monday). */
export function monthCells(month: string): (string | null)[] {
  const first = `${month}-01`;
  const cells: (string | null)[] = new Array<null>((parseDay(first).getDay() + 6) % 7).fill(null);
  for (let day = first; day.startsWith(month); day = addDays(day, 1)) cells.push(day);
  return cells;
}

/** First day with a daily. It is puzzle #1, and past days can be played back to it. */
export const LAUNCH = '2026-12-22';
/** Puzzle number: days since launch day (1-based). */
export function dayNumber(key: string = dateKey()): number {
  const toUtc = (k: string) => {
    const [y, m, d] = k.split('-').map(Number);
    return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1);
  };
  return Math.round((toUtc(key) - toUtc(LAUNCH)) / 86_400_000) + 1;
}

/**
 * Daily pick by "rendezvous hashing": score every item with hash(date + key)
 * and take the lowest. Adding items to the pool only changes the days a new
 * item happens to win, instead of reshuffling every future (and past) day.
 */
export function pickDaily<T extends { key: string }>(items: readonly T[], day: string): T | undefined {
  let best: T | undefined;
  let bestScore = Infinity;
  for (const it of items) {
    const s = hash(`${day}|${it.key}`);
    if (s < bestScore) {
      bestScore = s;
      best = it;
    }
  }
  return best;
}

/** Milliseconds until the next local midnight. */
export function msUntilMidnight(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next.getTime() - now.getTime();
}
