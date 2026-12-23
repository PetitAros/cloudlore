#!/usr/bin/env node
/**
 * Builds src/data/items.generated.json, the big item pool for the game.
 *
 *   npm run fetch-items                    # default: NotEnoughUpdates item repo (full tooltips)
 *   npm run fetch-items -- --source hypixel  # official Hypixel API (stats only, no ability text)
 *
 * Run it whenever you want fresher data. The game works without it (curated items only).
 * Note: changing the pool can change which item a future daily picks, but past days only
 * change if a newly added item happens to "win" that date (see pickDaily in src/rng.ts).
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync, strFromU8 } from 'fflate';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../src/data/items.generated.json');
const NEU_ZIP = 'https://codeload.github.com/NotEnoughUpdates/NotEnoughUpdates-REPO/zip/refs/heads/master';
const HYPIXEL_ITEMS = 'https://api.hypixel.net/v2/resources/skyblock/items';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const source = arg('source', 'neu');

/* ---------- shared filters ---------- */

const strip = (s) => s.replace(/§./g, '');

const TIERS = ['COMMON', 'UNCOMMON', 'RARE', 'EPIC', 'LEGENDARY', 'MYTHIC', 'DIVINE', 'SPECIAL', 'VERY SPECIAL'];
const TIER_CODE = { COMMON: '§f', UNCOMMON: '§a', RARE: '§9', EPIC: '§5', LEGENDARY: '§6', MYTHIC: '§d', DIVINE: '§b', SPECIAL: '§c', 'VERY SPECIAL': '§c' };

/** Item kinds worth guessing. "DUNGEON " is stripped before matching. */
const CATEGORIES = new Set([
  'SWORD', 'LONGSWORD', 'BOW', 'HELMET', 'CHESTPLATE', 'LEGGINGS', 'BOOTS', 'NECKLACE', 'CLOAK', 'BELT',
  'GLOVES', 'BRACELET', 'ACCESSORY', 'HATCESSORY', 'DRILL', 'PICKAXE', 'GAUNTLET', 'AXE', 'HOE', 'SHOVEL',
  'FISHING ROD', 'FISHING WEAPON', 'WAND', 'DEPLOYABLE', 'REFORGE STONE', 'POWER STONE', 'CARNIVAL MASK',
]);

/** Names we never want as answers (cosmetics, pets, minions...). */
const BAD_NAME = /^\[Lvl|Skin\b|Minion|Rune\b|\bDye\b|Sack\b|Backpack|Talisman Bag|Enchanted Book|Recombobulator|Fragment$|Shard\b|Barn Skin/i;

/** Tooltip lines that add noise or give the answer away. */
const BAD_LINE = /Gear Score|can be reforged|Requires |Gemstones?:|^Cost|Right-click to view|Click to |Soulbound|Kills:|Obtained|Item Value|Dungeon Item Quality|Shift|Upgrade Level|COOP|Co-op|Recipe|This item can|Stack|Not Installed|with part|^installed\.$|^\s*\(\d+\/\d+\)\s*$/i;

function parseRarity(line) {
  const clean = strip(line.replace(/§k[^§]*/g, '')).trim();
  const tier = [...TIERS].sort((a, b) => b.length - a.length).find((t) => clean.startsWith(t));
  if (!tier) return null;
  const category = clean.slice(tier.length).trim().replace(/^DUNGEON\s+/, '');
  return { tier, category, clean };
}

function cleanLore(lines) {
  const out = [];
  for (const raw of lines) {
    const line = raw.replace(/§k[^§]*/g, '');
    const text = strip(line).trim();
    if (text === '') {
      if (out.length && out[out.length - 1] !== '') out.push('');
      continue;
    }
    if (BAD_LINE.test(text)) continue;
    out.push(line);
  }
  const capped = out.slice(0, 18);
  while (capped.length && capped[capped.length - 1] === '') capped.pop();
  while (capped.length && capped[0] === '') capped.shift();
  return capped;
}

function finish(items) {
  const seen = new Set();
  const out = [];
  for (const it of items.sort((a, b) => a.key.localeCompare(b.key))) {
    const n = it.name.toLowerCase();
    if (seen.has(n)) continue;
    seen.add(n);
    out.push(it);
  }
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(out, null, 0).replace(/},{/g, '},\n{') + '\n');
  console.log(`Wrote ${out.length} items to ${OUT}`);
}

/* ---------- source: NotEnoughUpdates repo ---------- */

async function fromNeu() {
  console.log('Downloading the NotEnoughUpdates item repo (this can take a minute)...');
  const res = await fetch(NEU_ZIP);
  if (!res.ok) throw new Error(`NEU repo download failed: HTTP ${res.status}`);
  const zip = new Uint8Array(await res.arrayBuffer());
  console.log(`Downloaded ${(zip.length / 1e6).toFixed(1)} MB, reading items...`);
  const files = unzipSync(zip, { filter: (f) => /\/items\/[^/]+\.json$/.test(f.name) });

  const items = [];
  for (const [path, data] of Object.entries(files)) {
    let j;
    try { j = JSON.parse(strFromU8(data)); } catch { continue; }
    const key = j.internalname ?? path.split('/').pop().replace(/\.json$/, '');
    if (!key || /[;-]/.test(key)) continue; // pets, enchant books, runes have ";" in their id
    const name = strip(j.displayname ?? '').trim();
    if (!name || BAD_NAME.test(name)) continue;
    const lore = Array.isArray(j.lore) ? j.lore : [];
    const rarityLine = [...lore].reverse().find((l) => strip(l).trim() !== '');
    const r = rarityLine && parseRarity(rarityLine);
    if (!r || !CATEGORIES.has(r.category)) continue;
    const body = cleanLore(lore.slice(0, lore.lastIndexOf(rarityLine)));
    if (!body.some((l) => l !== '')) continue;
    items.push({ key, name, lore: body, rarity: rarityLine.replace(/§k[^§]*/g, '').trim() });
  }
  finish(items);
}

/* ---------- source: official Hypixel API (stats only) ---------- */

const STAT_LABELS = {
  DAMAGE: ['Damage', '§c'], STRENGTH: ['Strength', '§c'], DEFENSE: ['Defense', '§a'], HEALTH: ['Health', '§a'],
  INTELLIGENCE: ['Intelligence', '§a'], CRITICAL_CHANCE: ['Crit Chance', '§c', '%'], CRITICAL_DAMAGE: ['Crit Damage', '§c', '%'],
  WALK_SPEED: ['Speed', '§a'], FEROCITY: ['Ferocity', '§c'], ATTACK_SPEED: ['Bonus Attack Speed', '§c', '%'],
  TRUE_DEFENSE: ['True Defense', '§a'], MAGIC_FIND: ['Magic Find', '§a'], MINING_SPEED: ['Mining Speed', '§a'],
  MINING_FORTUNE: ['Mining Fortune', '§a'], SEA_CREATURE_CHANCE: ['Sea Creature Chance', '§c', '%'],
  FISHING_SPEED: ['Fishing Speed', '§a'], ABILITY_DAMAGE_PERCENT: ['Ability Damage', '§c', '%'],
};
const title = (k) => k.toLowerCase().split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

async function fromHypixel() {
  console.log('Fetching the official Hypixel SkyBlock item list...');
  const res = await fetch(HYPIXEL_ITEMS);
  if (!res.ok) throw new Error(`Hypixel API failed: HTTP ${res.status}`);
  const { items = [] } = await res.json();
  const out = [];
  for (const it of items) {
    const stats = Object.entries(it.stats ?? {}).filter(([, v]) => typeof v === 'number' && v !== 0);
    if (stats.length < 2 || !it.name || BAD_NAME.test(it.name)) continue;
    const tier = (it.tier ?? 'COMMON').replace('_', ' ');
    const category = (it.category ?? '').replace('_', ' ');
    const lore = stats.map(([k, v]) => {
      const [label, color, unit = ''] = STAT_LABELS[k] ?? [title(k), '§a'];
      return `§7${label}: ${color}${v > 0 ? '+' : ''}${v}${unit}`;
    });
    if (category) lore.push('', `§7Category: §f${title(category.replace(' ', '_'))}`);
    out.push({ key: it.id, name: strip(it.name), lore, rarity: `${TIER_CODE[tier] ?? '§f'}§l${tier} ${category}`.trim() });
  }
  finish(out);
}

(source === 'hypixel' ? fromHypixel() : fromNeu()).catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
