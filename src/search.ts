/** Typo-tolerant item search for the guess box. Pure: no DOM. */

/** Lowercase letters and digits only; apostrophes vanish, like `normalize` in pool.ts. */
interface Word { text: string; start: number; end: number; letters: number }

export interface SearchEntry { name: string; aliases?: readonly string[] }

export interface SearchResult {
  name: string;
  /** Parts of `name` that matched, as [start, end) offsets. */
  marks: [number, number][];
  /** The alias that matched, when the name itself did not. */
  via?: string;
  typos: number;
}

/**
 * Damerau-Levenshtein distance (the unrestricted version): insertions, deletions,
 * substitutions and swaps of neighbouring letters each cost 1.
 * Returns the distance from `a` to every prefix of `b`; the last value is the full distance.
 */
export function prefixDistances(a: string, b: string): number[] {
  const inf = a.length + b.length;
  // Row and column 0 are sentinels, so d[i + 1][j + 1] compares the first i and j letters.
  const d = Array.from({ length: a.length + 2 }, () => new Array<number>(b.length + 2).fill(inf));
  const get = (i: number, j: number) => d[i]?.[j] ?? inf;
  const put = (i: number, j: number, v: number) => { const row = d[i]; if (row) row[j] = v; };
  for (let i = 0; i <= a.length; i++) put(i + 1, 1, i);
  for (let j = 0; j <= b.length; j++) put(1, j + 1, j);
  const lastRow = new Map<string, number>();
  for (let i = 1; i <= a.length; i++) {
    let lastCol = 0;
    for (let j = 1; j <= b.length; j++) {
      const row = lastRow.get(b.charAt(j - 1)) ?? 0;
      const col = lastCol;
      const same = a[i - 1] === b[j - 1];
      if (same) lastCol = j;
      put(i + 1, j + 1, Math.min(
        get(i, j) + (same ? 0 : 1),
        get(i + 1, j) + 1,
        get(i, j + 1) + 1,
        get(row, col) + (i - row - 1) + 1 + (j - col - 1),
      ));
    }
    lastRow.set(a.charAt(i - 1), i);
  }
  return (d[a.length + 1] ?? []).slice(1);
}

export const damerauLevenshtein = (a: string, b: string): number => prefixDistances(a, b)[b.length] ?? 0;

/** How many typos a word of this length may contain. */
const allowedTypos = (length: number): number => (length < 4 ? 0 : length < 7 ? 1 : 2);

/** The set of characters in a string, as bits. */
function letterSet(s: string): number {
  let bits = 0;
  for (let i = 0; i < s.length; i++) bits |= 1 << (s.charCodeAt(i) % 32);
  return bits;
}

/** True when more letters are missing than typos can explain, so the slow comparison can be skipped. */
function tooDifferent(typed: number, name: number, max: number): boolean {
  let missing = typed & ~name;
  let n = 0;
  for (; missing; missing &= missing - 1) n++;
  return n > max;
}

function split(s: string): Word[] {
  return [...s.matchAll(/[a-z0-9'’]+/gi)]
    .map((m) => {
      const text = m[0].toLowerCase().replace(/['’]/g, '');
      return { text, start: m.index, end: m.index + m[0].length, letters: letterSet(text) };
    })
    .filter((w) => w.text);
}

interface Match { score: number; typos: number; marks: [number, number][] }

/** End offset in `source` of the first `count` letters of `w`, skipping apostrophes. */
function endOf(source: string, w: Word, count: number): number {
  let i = w.start;
  for (let seen = 0; i < w.end && seen < count; i++) if (!/['’]/.test(source.charAt(i))) seen++;
  return i;
}

/** Best way for one typed word to match the start (or inside) of one name word. */
function matchWord(t: Word, w: Word): { typos: number; from: number; to: number; cost: number } | null {
  const typed = t.text;
  const word = w.text;
  if (word.startsWith(typed)) return { typos: 0, from: 0, to: typed.length, cost: word === typed ? 0 : 2 };
  const inside = typed.length >= 3 ? word.indexOf(typed) : -1;
  if (inside > 0) return { typos: 0, from: inside, to: inside + typed.length, cost: 40 };
  const max = allowedTypos(typed.length);
  if (!max || word.length < typed.length - max || tooDifferent(t.letters, w.letters, max)) return null;
  const row = prefixDistances(typed, word.slice(0, typed.length + max));
  const typos = Math.min(...row);
  if (typos > max) return null;
  // Among equally good prefixes, prefer the one closest in length to what was typed.
  let to = 0;
  row.forEach((v, j) => { if (v === typos && Math.abs(j - typed.length) <= Math.abs(to - typed.length)) to = j; });
  // People rarely get the first letter wrong: "dragn" is Dragon before Ragnarock.
  return { typos, from: 0, to, cost: typos * 100 + (word[0] === typed[0] ? 0 : 50) };
}

function matchName(typed: Word[], source: string, words: Word[]): Match | null {
  const best: Match[] = [];

  // 1. Every typed word matches a different word of the name, in any order.
  const used = new Set<number>();
  const marks: [number, number][] = [];
  let score = 0;
  let typos = 0;
  let previous = -1;
  const complete = typed.every((t) => {
    let pick: { k: number; cost: number; m: NonNullable<ReturnType<typeof matchWord>> } | null = null;
    for (const [k, w] of words.entries()) {
      if (used.has(k)) continue;
      const m = matchWord(t, w);
      if (!m) continue;
      const cost = m.cost + (k === previous + 1 ? 0 : 10);
      if (!pick || cost < pick.cost) pick = { k, cost, m };
    }
    if (!pick) return false;
    const { k, m, cost } = pick;
    const w = words[k];
    if (!w) return false;
    used.add(k);
    previous = k;
    score += cost;
    typos += m.typos;
    marks.push([m.from ? endOf(source, w, m.from) : w.start, endOf(source, w, m.to)]);
    return true;
  });
  if (complete) best.push({ score, typos, marks });

  const joined = typed.map((t) => t.text).join('');
  const all = words.map((w) => w.text).join('');

  // 2. Spaces in the wrong place: "witherblade", "hyper ion".
  if (joined.length >= 5 && words.length + typed.length > 2) {
    const max = allowedTypos(joined.length);
    const skip = tooDifferent(letterSet(joined), letterSet(all), max);
    const row = skip ? [Infinity] : prefixDistances(joined, all.slice(0, joined.length + max));
    const t = Math.min(...row);
    if (t <= max) {
      let left = row.lastIndexOf(t);
      const m = words.flatMap((w): [number, number][] => {
        const n = Math.min(left, w.text.length);
        left -= n;
        return n > 0 ? [[w.start, endOf(source, w, n)]] : [];
      });
      best.push({ score: 15 + t * 100, typos: t, marks: m });
    }
  }

  // 3. Initials: "aotd".
  if (typed.length === 1 && joined.length >= 2 && words.length >= joined.length) {
    const initials = words.map((w) => w.text.charAt(0)).join('');
    if (initials.startsWith(joined)) {
      best.push({
        score: initials === joined ? 5 : 30,
        typos: 0,
        marks: words.slice(0, joined.length).map((w) => [w.start, endOf(source, w, 1)]),
      });
    }
  }
  return best.sort((a, b) => a.score - b.score)[0] ?? null;
}

/** Build a search function over a fixed list. Results come best first. */
export function createSearch(entries: readonly SearchEntry[]): (query: string) => SearchResult[] {
  const index = entries.map((e) => ({
    name: e.name,
    words: split(e.name),
    aliases: (e.aliases ?? []).map((a) => ({ alias: a, words: split(a) })),
  }));
  return (query) => {
    const typed = split(query);
    if (!typed.length) return [];
    const found: (SearchResult & { score: number })[] = [];
    for (const e of index) {
      const own = matchName(typed, e.name, e.words);
      let hit = own && { name: e.name, ...own } as SearchResult & { score: number } | null;
      for (const a of e.aliases) {
        const m = matchName(typed, a.alias, a.words);
        if (m && (!hit || m.score + 1 < hit.score)) hit = { name: e.name, marks: [], via: a.alias, typos: m.typos, score: m.score + 1 };
      }
      if (hit) found.push(hit);
    }
    // Once something matches as typed, two-typo guesses are only noise.
    const clean = found.some((f) => f.typos === 0);
    return found
      .filter((f) => !clean || f.typos < 2)
      .sort((a, b) => a.score - b.score || a.name.length - b.name.length || a.name.localeCompare(b.name));
  };
}
