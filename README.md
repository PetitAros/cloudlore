# Cloudlore

*Guess the SkyBlock item.* A fan-made guessing game for Hypixel SkyBlock players. Each round shows an item tooltip with
the name hidden; you type which item it is. Not affiliated with Hypixel.

## Modes

| Mode | How it works |
|---|---|
| **Daily item** (`#daily`) | One item for everyone, new every day at local midnight. Each wrong guess unlocks the next clue; 4 tries. Copy a Wordle-style result to share. Tracks played / solved / streak. Past days, back to 22 December 2026, can be played from the calendar (`#days`, `#daily/2026-12-22`) without touching the streak. |
| **Classic** (`#classic`) | 10 random items. Take clues when you want them: 4 points with no clue, down to 1. |
| **Survival** (`#survival`) | Endless random items from the whole pool, 3 lives. Giving up costs a life. Best run is saved. |

Daily and Classic use the "notable" items (the hand-written ones, plus Epic-or-better items that
aren't accessories or cosmetics). Survival uses all ~1,900 items.

## Clues

1. The first block of the tooltip (usually the stats)
2. The rest of the tooltip (abilities, effects)
3. The rarity line (and a hint for hand-written items)
4. First letter, word count and length

Words from the item's own name are masked in generated tooltips.

## How the daily item is picked

`pickDaily` in `src/rng.ts` scores every item with `hash(date + "|" + itemKey)` and picks the
lowest score ("rendezvous hashing"). Everyone with the same build gets the same item for the same
date, with no server. Adding items only changes the days where a new item happens to win, so
updating the item list barely reshuffles past or future dailies.

The date is the player's **local** date, so the daily flips at their midnight.

## Run it

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm run dev           # local dev server with hot reload
npm test              # game logic tests (daily determinism, scoring, modes, tooltips)
npm run build         # type-check + production build into dist/
npm run fetch-items   # refresh the big item list (see below)
```

`dist/` is a static site. Every push to `main` is tested, built and published to
https://petitaros.github.io/cloudlore/ by `.github/workflows/deploy.yml`.

## Before publishing: legal pages and analytics

Check `src/config.ts`: your name or alias, a contact (update it with the domain's email address), the host, and (if you want visit
counts) a Google Analytics 4 measurement ID. Missing details are highlighted on the legal pages.

- Without an ID there is no analytics and no cookie banner.
- With one, visitors are asked first. Nothing from Google Analytics loads until they accept, and
  "Cookie settings" in the footer lets them change their mind.
- In Google Analytics, open the web stream's enhanced measurement settings and turn off "Page
  changes based on browser history events": the site reports its own screens.
- Ads work the same way: nothing shows until both AdSense IDs are set. See below.
- Changing what is collected means updating `src/legal.ts` too.
- The item data's MIT licence notice is in `public/third-party-notices.txt`. Keep it, and add any new source there.

### Ads (Google AdSense)

One small banner (320x50 on phones, 468x60 on larger screens) at the foot of the page, asking for
non-personalised ads only.

1. Publish the site on your own domain, then add that domain in AdSense.
2. Create `public/ads.txt` with the line AdSense gives you
   (`google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`). It also proves you own the site.
3. In AdSense, open "Privacy & messaging" and publish the European regulations message with a
   "Do not consent" button. **Do this before turning ads on**: our own banner only covers analytics.
4. Keep "Auto ads" off, or Google will add more ads by itself.
5. Create a display ad unit, then put `ca-pub-...` and the unit's number in `src/config.ts`.

`npm run dev` shows an empty box instead of an ad. Never click your own ads on the live site.

## Item data

- `src/items.ts`: hand-written items with tuned clues. Always included; they win over a generated
  item with the same name.
- `src/data/items.generated.json`: the big pool, written by `scripts/fetch-items.mjs`.

```bash
npm run fetch-items                      # NotEnoughUpdates item repo on GitHub: full tooltips
npm run fetch-items -- --source hypixel  # official Hypixel API (/v2/resources/skyblock/items): stats only
```

The script keeps gear-like items (weapons, armor, equipment, tools, accessories, deployables,
reforge stones...), drops pets, books, minions, skins and cosmetics, and strips noisy tooltip lines.
Tweak `CATEGORIES`, `BAD_NAME` and `BAD_LINE` at the top of the script to change what's kept.

### Adding a hand-written item

Tooltip lines use Minecraft § colour codes (`§c` red, `§a` green, `§6` gold, `§l` bold...).
A blank line separates clue 1 from clue 2.

```ts
{
  name: 'Hyperion',
  aliases: ['hype'],
  rarity: '§6§lLEGENDARY DUNGEON SWORD',
  lore: ['§7Damage: §c+260', '§7Intelligence: §b+350', '', '§7Deals §c+50% §7damage to Wither mobs.'],
  hint: 'The mage favourite from Floor VII',
},
```

## Project layout

```
index.html                     page shell
scripts/fetch-items.mjs        builds src/data/items.generated.json
scripts/make-logo.mjs          draws the logo and favicon
scripts/make-sky.mjs           draws the background clouds, sun and stars
scripts/pixel-canvas.mjs       pixel drawing helpers for both
src/types.ts                   Item, Session and stats types
src/items.ts                   hand-written items + decoy names
src/pool.ts                    merges curated + generated items, answer matching
src/rng.ts                     hashing, seeded RNG, daily pick, dates
src/game.ts                    modes and pure game rules
src/tooltip.ts                 § colour codes -> HTML, clue reveal
src/storage.ts                 saved sessions and stats (localStorage)
src/config.ts                  site owner, contact, host and analytics ID
src/legal.ts                   terms of use, privacy and cookies text
src/consent.ts                 how long a cookie choice lasts
src/analytics.ts               Google Analytics, only after consent
src/ads.ts                     one small AdSense banner, off by default
src/search.ts                  typo-tolerant item search (Damerau-Levenshtein)
src/combobox.ts                the guess box and its suggestion list
src/sprites.ts                 pixel art, drawn as text -> SVG
src/main.ts                    menu, routing (#daily/#days/#classic/#survival), rendering
src/style.css                  look
public/                        logo, favicon and sky, written by the two scripts above, fonts, and third-party notices
DESIGN.md                      visual identity: idea, colours, type, rules
tests/game.test.ts             logic tests (npm test)
```
