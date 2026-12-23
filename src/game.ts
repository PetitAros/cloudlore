import { isCorrect, itemByKey, POOL } from './pool';
import { dateKey, pickDaily, shuffle } from './rng';
import type { Item, ModeId, Session } from './types';

export const MAX_CLUE = 4;
export const CLASSIC_ROUNDS = 10;
export const SURVIVAL_LIVES = 3;

/** Points for a correct answer: 4 at clue 1, down to 1 at clue 4. */
export const pointsFor = (clue: number): number => MAX_CLUE + 1 - clue;

export interface ModeInfo {
  id: ModeId;
  title: string;
  blurb: string;
}

export const MODES: ModeInfo[] = [
  { id: 'daily', title: 'Daily item', blurb: 'One item for everyone, new every day. Each wrong guess reveals a clue. 4 tries.' },
  { id: 'classic', title: 'Classic', blurb: '10 random items. Take clues when you need them, fewer clues means more points.' },
  { id: 'survival', title: 'Survival', blurb: 'Endless items, 3 lives. Giving up costs a life. How far can you go?' },
];

function base(mode: ModeId, keys: string[]): Session {
  return {
    mode, keys, index: 0, clue: 1, points: 0,
    lives: mode === 'survival' ? SURVIVAL_LIVES : 0,
    results: [], done: false, message: null,
  };
}

/**
 * "Notable" items for Daily and Classic: hand-written items, plus generated items
 * that are Epic or better and not accessories/cosmetics. Survival uses everything.
 */
const NOTABLE_TIERS = /^(EPIC|LEGENDARY|MYTHIC|DIVINE)\b/;
const SKIP_CATEGORIES = /\b(ACCESSORY|CARNIVAL MASK|POWER STONE)$/;
export function isNotable(item: Item): boolean {
  if (item.source === 'curated') return true;
  const r = item.rarity.replace(/§./g, '').trim();
  return NOTABLE_TIERS.test(r) && !SKIP_CATEGORIES.test(r);
}
export const NOTABLE: Item[] = POOL.filter(isNotable);

/** `date` only matters for the daily: today, unless a past day is being played. */
export function newSession(mode: ModeId, pool?: readonly Item[], date = dateKey()): Session {
  if (mode === 'daily') {
    const item = pickDaily(pool ?? NOTABLE, date);
    return { ...base('daily', item ? [item.key] : []), date, misses: 0 };
  }
  if (mode === 'classic') {
    return base('classic', shuffle(pool ?? NOTABLE).slice(0, CLASSIC_ROUNDS).map((i) => i.key));
  }
  return base('survival', [randomKey(pool ?? POOL, new Set())]);
}

function randomKey(pool: readonly Item[], avoid: Set<string>): string {
  const left = pool.filter((i) => !avoid.has(i.key));
  const from = left.length ? left : pool;
  const pick = from[Math.floor(Math.random() * from.length)];
  return pick?.key ?? '';
}

export function currentItem(s: Session): Item {
  const key = s.keys[s.index];
  const item = key === undefined ? undefined : itemByKey(key);
  if (!item) throw new Error(`No item for round ${s.index}`);
  return item;
}

export const isAnswered = (s: Session): boolean => s.results.length > s.index;

function finishRound(s: Session, points: number, text: string, tone: 'ok' | 'bad' | 'dim'): Session {
  const item = currentItem(s);
  const lives = s.mode === 'survival' && points === 0 ? s.lives - 1 : s.lives;
  const next: Session = {
    ...s,
    lives,
    points: s.points + points,
    results: [...s.results, { key: item.key, name: item.name, points, clue: s.clue }],
    message: { text, tone },
  };
  // Daily ends after its one item; survival ends when out of lives.
  if (s.mode === 'daily' || (s.mode === 'survival' && lives <= 0)) next.done = true;
  return next;
}

export function guess(s: Session, text: string): Session {
  if (s.done || isAnswered(s) || !text.trim()) return s;
  const item = currentItem(s);

  if (isCorrect(item, text)) {
    const p = pointsFor(s.clue);
    return finishRound(s, p, `Correct! +${p} point${p > 1 ? 's' : ''}.`, 'ok');
  }

  // Daily: a wrong guess costs a try and reveals the next clue.
  if (s.mode === 'daily') {
    const misses = (s.misses ?? 0) + 1;
    if (s.clue >= MAX_CLUE) return finishRound({ ...s, misses }, 0, `Out of tries. It was ${item.name}.`, 'bad');
    return { ...s, misses, clue: s.clue + 1, message: { text: `Not "${text.trim()}". New clue unlocked.`, tone: 'bad' } };
  }

  const more = s.clue < MAX_CLUE ? ' or take a clue' : '';
  return { ...s, message: { text: `Not "${text.trim()}". Try again${more}.`, tone: 'bad' } };
}

export const nextClue = (s: Session): Session =>
  s.mode !== 'daily' && s.clue < MAX_CLUE && !isAnswered(s) ? { ...s, clue: s.clue + 1, message: null } : s;

export function giveUp(s: Session): Session {
  if (s.done || isAnswered(s)) return s;
  const item = currentItem(s);
  const s2 = s.mode === 'daily' ? { ...s, misses: (s.misses ?? 0) + (MAX_CLUE - s.clue + 1) } : s;
  return finishRound(s2, 0, `It was ${item.name}.`, 'dim');
}

export function nextRound(s: Session, pool: readonly Item[] = POOL): Session {
  if (!isAnswered(s) || s.done) return s;
  const index = s.index + 1;
  if (s.mode === 'survival') {
    const keys = [...s.keys, randomKey(pool, new Set(s.keys))];
    return { ...s, keys, index, clue: 1, message: null };
  }
  return { ...s, index, clue: 1, message: null, done: index >= s.keys.length };
}

export function maxPoints(s: Session): number {
  return s.mode === 'classic' ? s.keys.length * pointsFor(1) : pointsFor(1);
}

export function verdict(s: Session): string {
  if (s.mode === 'survival') {
    const n = s.results.filter((r) => r.points > 0).length;
    return n >= 25 ? 'SkyBlock veteran' : n >= 12 ? 'Solid grinder' : n >= 5 ? 'Getting there' : 'Back to the Hub';
  }
  const r = s.points / maxPoints(s);
  return r >= 0.8 ? 'SkyBlock veteran' : r >= 0.5 ? 'Solid grinder' : r >= 0.25 ? 'Getting there' : 'Back to the Hub';
}

/** The daily streak as of `today`: the saved number goes stale once a whole day is missed. */
export function currentStreak(saved: { dailyStreak: number; lastDaily: string | null }, today = new Date()): number {
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  return saved.lastDaily === dateKey(today) || saved.lastDaily === dateKey(yesterday) ? saved.dailyStreak : 0;
}

export type TryResult = 'missed' | 'found' | 'unused';

/** What happened on each of the daily's tries, in order. */
export function dailyTries(s: Session): TryResult[] {
  const solved = (s.results[0]?.points ?? 0) > 0;
  const misses = Math.min(s.misses ?? 0, MAX_CLUE);
  return Array.from({ length: MAX_CLUE }, (_, k) => (k < misses ? 'missed' : k === misses && solved ? 'found' : 'unused'));
}

const SQUARES: Record<TryResult, string> = { missed: '🟧', found: '🟦', unused: '⬜' };

/** Wordle-style text to share the daily: one square per try. The page draws the same tries as pixel art. */
export function dailyShare(s: Session, day: number): string {
  const tries = dailyTries(s);
  const at = tries.indexOf('found');
  return `Cloudlore #${day} ${at < 0 ? 'X' : at + 1}/${MAX_CLUE}\n${tries.map((t) => SQUARES[t]).join('')}`;
}
