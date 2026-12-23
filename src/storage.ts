import type { Consent } from './consent';
import { itemByKey } from './pool';
import type { ModeId, Session } from './types';

/** localStorage wrapper that never throws (private mode, sandboxed frames...). */
function get<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function set(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore: the game still works, it just won't remember */
  }
}

/** The daily has one save per day, so past days keep their result. */
const sessionKey = (mode: ModeId, date?: string) => `sbguess:session:${mode}${mode === 'daily' && date ? `:${date}` : ''}`;

/** Load a saved session, dropping it if it points at items that no longer exist. */
export function loadSession(mode: Exclude<ModeId, 'daily'>): Session | null {
  return valid(get<Session>(sessionKey(mode)), mode);
}
/** Load one day's daily. The undated key is where older versions kept their only daily. */
export function loadDaily(date: string): Session | null {
  const s = valid(get<Session>(sessionKey('daily', date)) ?? get<Session>(sessionKey('daily')), 'daily');
  return s?.date === date ? s : null;
}
function valid(s: Session | null, mode: ModeId): Session | null {
  return s && s.mode === mode && Array.isArray(s.keys) && s.keys.every((k) => itemByKey(k)) ? s : null;
}
export const saveSession = (s: Session) => set(sessionKey(s.mode, s.date), s);

const CONSENT_KEY = 'sbguess:consent';
export const loadConsent = (): Partial<Consent> | null => get<Partial<Consent>>(CONSENT_KEY);
export const saveConsent = (c: Consent) => set(CONSENT_KEY, c);

export interface Stats {
  survivalBest: number;
  dailyPlayed: number;
  dailyWon: number;
  dailyStreak: number;
  dailyBestStreak: number;
  /** Last daily date counted, so a day is never counted twice. */
  lastDaily: string | null;
}

const STATS_KEY = 'sbguess:stats';
const EMPTY: Stats = { survivalBest: 0, dailyPlayed: 0, dailyWon: 0, dailyStreak: 0, dailyBestStreak: 0, lastDaily: null };

export const loadStats = (): Stats => ({ ...EMPTY, ...(get<Partial<Stats>>(STATS_KEY) ?? {}) });
export const saveStats = (s: Stats) => set(STATS_KEY, s);
