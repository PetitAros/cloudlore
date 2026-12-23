import type { Item } from './types';

/**
 * Hand-written items with clues tuned by hand. They are always in the pool and
 * win over a generated item with the same name.
 *
 * Lore uses Minecraft § colour codes. A blank line ("") splits clue 1 from clue 2.
 * Stats come from the community wiki and may lag behind game updates.
 */
type Curated = Omit<Item, 'key' | 'source'>;

const CURATED: Curated[] = [
  {
    name: 'Wither Cloak Sword',
    aliases: ['wither cloak'],
    rarity: '§5§lEPIC DUNGEON SWORD',
    lore: [
      '§7Damage: §c+190', '§7Strength: §c+135', '§7Defense: §a+250', '',
      '§6Ability: Creeper Veil §e§lRIGHT CLICK',
      '§7Spawns a layered veil that blocks damage. Each hit eats a layer and costs Vitality.',
      "§7You can't attack or regain Vitality while it's up.",
    ],
    hint: 'A sword that drops from Floor VII chests',
  },
  {
    name: 'Astraea',
    aliases: [],
    rarity: '§6§lLEGENDARY DUNGEON SWORD',
    lore: [
      '§7Damage: §c+270', '§7Strength: §c+150', '§7Defense: §a+250', '§7True Defense: §f+20',
      '§7Ferocity: §c+30', '§7Intelligence: §b+50', '',
      '§7Deals §c+50% §7damage to Wither mobs.',
      '§7Grants §c+1 Damage §7and §a+2 Defense §7per §cCatacombs §7level.',
    ],
    hint: "A Necron's Blade variant, the tank one",
  },
  {
    name: 'Florid Zombie Sword',
    aliases: ['florid'],
    rarity: '§6§lLEGENDARY SWORD',
    lore: [
      '§7Damage: §c+165', '§7Strength: §c+88', '§7Intelligence: §b+110', '',
      '§6Ability: Instant Heal §e§lRIGHT CLICK',
      '§7Heal yourself for §c500 §7and nearby players for §c100§7.',
      '§8Vitality Cost: §425',
    ],
    hint: 'The final upgrade of a healing sword line',
  },
  {
    name: 'Jingle Bells',
    aliases: ['jingle bell'],
    rarity: '§9§lRARE',
    lore: [
      '§7Angers every monster within §a10 §7blocks and makes them run at you.', '',
      '§7Costs §b50% §7of your max mana.', '§8Cooldown: §a1s',
    ],
    hint: 'A festive item tanks use to pull aggro',
  },
  {
    name: 'Overflux Power Orb',
    aliases: ['overflux'],
    rarity: '§5§lEPIC DEPLOYABLE',
    lore: [
      '§7Deploy for §a60s§7: buffs up to §a5 §7players within §a18 §7blocks.', '',
      '§7Heals you §c50 HP/s §7and others §c25 HP/s§7.',
      '§7+§c100 Health Regen§7, §c+25 Strength§7, §b+100% §7base mana regen.',
      '§7Costs §b50% §7max mana and §c50 Vitality§7. Needs Wolf Slayer VI.',
    ],
    hint: 'The middle step of a deployable orb line',
  },
  {
    name: 'SOS Flare',
    aliases: ['sos'],
    rarity: '§6§lLEGENDARY DEPLOYABLE',
    lore: [
      '§7Deploy for §a3 minutes§7: buffs up to §a8 §7players within §a40 §7blocks.', '',
      '§b+125% §7base mana regen, §c+25 Vitality§7, §f+30 True Defense§7.',
      '§c+10 Ferocity§7, §e+5 Attack Speed§7.',
      '§7Only heals on the Crimson Isle and in Kuudra. Needs Blaze Slayer VII.',
    ],
    hint: 'The final form of a Blaze Slayer deployable',
  },
  {
    name: 'Reaper Mask',
    aliases: ['reaper'],
    rarity: '§6§lLEGENDARY HELMET',
    lore: [
      '§7Health: §c+150', '§7Defense: §a+100', '§7Intelligence: §b+100', '§7Vitality: §4+60',
      '§7Mending: §a+60', '',
      '§6Ability: Evil Incarnate',
      '§7While worn, Zombie Armor triggers on every hit.',
      '§7Stores and summons §a2 §7extra necromancer souls.',
    ],
    hint: 'A helmet upgraded with Revenant materials',
  },
  {
    name: 'Shadow Fury',
    aliases: ['withered shadow fury'],
    rarity: '§6§lLEGENDARY DUNGEON SWORD',
    lore: [
      '§6Ability: §e§lRIGHT CLICK §7Teleports you to up to §a5 §7enemies within §a12 §7blocks.', '',
      '§7Each enemy is rooted so you can hit it.', '§8Cooldown: §a15s',
    ],
    hint: 'A Floor V sword, popular with melee players',
  },
  {
    name: 'Topaz Drill KGR-12',
    aliases: ['topaz drill'],
    rarity: '§5§lEPIC DRILL',
    lore: [
      '§7Grants §d+15% ᠅ Gemstone Powder §7while held.', '',
      '§7Burns 1 Fuel per block, 2 for Aquamarine, Citrine, Onyx and Peridot.',
      '§7At HOTM VI it can be forged into the next drill of its line.',
    ],
    hint: 'A gemstone drill, the step before Jasper',
  },
  {
    name: 'Gemstone Drill LT-522',
    aliases: ['gemstone drill', 'lt-522', 'lt522'],
    rarity: '§9§lRARE DRILL',
    lore: [
      '§8Breaking Power 8', '',
      '§7Grants §d+10% ᠅ Gemstone Powder §7while held.',
      '§7Takes fuel tanks, engines and an upgrade module.',
    ],
    hint: 'An early gemstone drill',
  },
  {
    name: 'Flaming Chestplate',
    aliases: ['flaming chest'],
    rarity: '§9§lRARE CHESTPLATE',
    lore: [
      '§7Sea Creature Chance: §c+3%', '',
      '§7Damage taken from §cLava Sea Creatures §7is reduced by §a5% §7and damage dealt is increased by §c1.1x§7.',
      '§7Drops from a Lava Flame.',
    ],
    hint: 'Part of a lava fishing set',
  },
  {
    name: 'Searing Stone',
    aliases: ['searing'],
    rarity: '§9§lRARE REFORGE STONE',
    lore: [
      '§7Applies the §9Strengthened §7reforge to equipment.', '',
      '§7Legendary: §a+8 Defense§7, §c+6 Strength§7.',
      '§7Requires Mining XXIV.',
    ],
    hint: 'A reforge stone for necklaces, cloaks, belts and gloves',
  },
  {
    name: 'Shiny Prism',
    aliases: ['prism'],
    rarity: '§9§lRARE REFORGE STONE',
    lore: [
      '§7Applies the §9Glistening §7reforge to equipment.', '',
      '§7Legendary: §b+6 Intelligence§7, §6+12 Mining Fortune§7.',
      '§7Requires Mining XXIV.',
    ],
    hint: 'A mining equipment reforge stone',
  },
  {
    name: 'Bulky Stone',
    aliases: ['bulky'],
    rarity: '§5§lEPIC REFORGE STONE',
    lore: [
      '§7Applies a Health and Defense reforge to a melee weapon.', '',
      '§7The stats it gives are tiny, so almost nobody uses it.',
      '§7Found by talking to the Treasure Hunter.',
    ],
    hint: 'A reforge stone players usually skip',
  },
];

export const CURATED_ITEMS: Item[] = CURATED.map((c) => ({
  ...c,
  key: `curated:${c.name}`,
  source: 'curated',
}));

/** Wrong answers for the autocomplete, used when the generated pool is empty. */
export const DECOYS: string[] = [
  'Hyperion', 'Scylla', 'Valkyrie', "Necron's Blade", "Bonzo's Mask", 'Spirit Mask',
  'Terminator', "Giant's Sword", 'Livid Dagger', 'Mana Flux Power Orb', 'Plasmaflux Power Orb',
  'Alert Flare', 'Warning Flare', 'Jasper Drill X', 'Ruby Drill TX-15', "Divan's Drill",
  'Moogma Leggings', 'Taurus Helmet', 'Slug Boots', 'Dragon Claw', 'Blaze Wax',
  "Necron's Handle", 'Zombie Sword', 'Ornate Zombie Sword', 'Atomsplit Katana', 'Juju Shortbow',
];
