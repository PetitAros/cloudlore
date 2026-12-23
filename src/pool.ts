import generated from './data/items.generated.json';
import { CURATED_ITEMS, DECOYS } from './items';
import type { SearchEntry } from './search';
import type { GeneratedItem, Item } from './types';

/** Lowercase, drop apostrophes, collapse everything that isn't a letter or digit. */
export const normalize = (s: string): string =>
  s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Drop private-use characters: icons from Hypixel's own font, which show as empty boxes elsewhere. */
const stripIcons = (s: string): string => s.replace(/[\uE000-\uF8FF]/g, '').replace(/ {2,}/g, ' ');

const curatedNames = new Set(CURATED_ITEMS.map((i) => normalize(i.name)));

const GENERATED: Item[] = (generated as GeneratedItem[])
  .filter((g) => !curatedNames.has(normalize(g.name)))
  .map((g) => ({
    ...g, name: stripIcons(g.name).trim(), lore: g.lore.map(stripIcons), rarity: stripIcons(g.rarity),
    aliases: [], source: 'generated',
  }));

/** Every playable item: curated first, then generated. */
export const POOL: Item[] = [...CURATED_ITEMS, ...GENERATED];
export const HAS_GENERATED = GENERATED.length > 0;

const BY_KEY = new Map(POOL.map((i) => [i.key, i]));
export const itemByKey = (key: string): Item | undefined => BY_KEY.get(key);

/** What the guess box searches: real items (with aliases) and decoys, one entry per name. */
export const ANSWERS: SearchEntry[] = [
  ...new Map([...DECOYS.map((name) => ({ name })), ...POOL].map((i): [string, SearchEntry] => [i.name, i])).values(),
];

export const isCorrect = (item: Item, guess: string): boolean => {
  const g = normalize(guess);
  return g.length > 0 && [item.name, ...item.aliases].some((a) => normalize(a) === g);
};
