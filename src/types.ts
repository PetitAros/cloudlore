/**
 * An item as the game sees it. Tooltip text uses Minecraft § colour codes
 * (§c red, §a green, §6 gold, §l bold...), exactly like the in-game lore.
 */
export interface Item {
  /** Stable unique key (curated: "curated:<name>", generated: the SkyBlock item id). */
  key: string;
  /** Canonical name, revealed when the round is answered. No colour codes. */
  name: string;
  /** Other accepted answers (case and punctuation are ignored). */
  aliases: string[];
  /**
   * Tooltip body lines. Blank lines split it into blocks:
   * block 1 is clue 1 (usually the stats), the other blocks are clue 2.
   */
  lore: string[];
  /** Rarity line, e.g. "§6§lLEGENDARY DUNGEON SWORD". Revealed at clue 3. */
  rarity: string;
  /** Optional extra hint shown at clue 3 (curated items only). */
  hint?: string;
  source: 'curated' | 'generated';
}

/** Shape of src/data/items.generated.json, written by scripts/fetch-items.mjs. */
export interface GeneratedItem {
  key: string;
  name: string;
  lore: string[];
  rarity: string;
}

export type ModeId = 'daily' | 'classic' | 'survival';

export interface RoundResult {
  key: string;
  name: string;
  /** Points earned, 0 when missed. */
  points: number;
  /** Clue level the round ended on. */
  clue: number;
}

export interface Session {
  mode: ModeId;
  /** Item keys for this session, in play order. Survival appends as it goes. */
  keys: string[];
  index: number;
  clue: number;
  points: number;
  lives: number;
  results: RoundResult[];
  done: boolean;
  message: { text: string; tone: 'ok' | 'bad' | 'dim' } | null;
  /** Daily only: the local date this session belongs to (YYYY-MM-DD). */
  date?: string;
  /** Daily only: wrong guesses so far, used for the share grid. */
  misses?: number;
}
