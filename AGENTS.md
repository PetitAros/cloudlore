# Agent guide

Guidance for anyone, human or AI, changing this repository. The structure is soft: these are
defaults, not laws. Follow them unless there is a good reason not to, and if the structure
changes, update this file and the layout section of `README.md` in the same change.

Read `README.md` for what the game does. Read `GIT_GUIDELINES.md` before committing; unlike this
file, its rules are strict.

## Where things go

| Path | Responsibility |
|---|---|
| `src/types.ts` | Shared types |
| `src/items.ts` | Hand-written items and decoy names |
| `src/pool.ts` | Merging item sources, answer matching |
| `src/rng.ts` | Hashing, seeded randomness, daily pick, dates |
| `src/game.ts` | Modes and game rules |
| `src/tooltip.ts` | § colour codes to HTML, clue reveal |
| `src/config.ts` | Site owner details and analytics ID |
| `src/legal.ts` | Terms and privacy text; keep it true to what the site does |
| `src/consent.ts` | Cookie choice rules |
| `src/analytics.ts` | The only place that talks to Google Analytics, never before consent |
| `src/ads.ts` | The single AdSense banner. Keep it small and away from buttons |
| `src/search.ts` | Fuzzy item search, no DOM |
| `src/combobox.ts` | The guess box's suggestion list; touches only the elements it is given |
| `src/sprites.ts` | Our own pixel art as text grids, to SVG |
| `src/storage.ts` | The only place that touches `localStorage` |
| `src/main.ts` | The page: routing, rendering, events. Only it and `combobox.ts` touch the DOM |
| `src/style.css` | All styles; follow `DESIGN.md` for look and wording |
| `public/` | Static files copied as is; the art comes from `scripts/make-logo.mjs` and `scripts/make-sky.mjs`. `third-party-notices.txt` holds required licence notices; `fonts/` holds our two fonts with their licences |
| `src/data/` | Generated data, never edited by hand |
| `scripts/` | Node scripts run by hand, not shipped in the app |
| `tests/` | Logic tests |

## Structure

- Keep game rules pure: everything except `main.ts`, `combobox.ts` and `storage.ts` should run in Node without a browser.
- Nothing imports `main.ts`. Avoid circular imports.
- Prefer extending an existing module. Add a file when a responsibility is genuinely new, and
  a folder only when several files belong together.
- Keep `src/` flat while it stays easy to scan.
- Keep it a static site with no backend. Discuss runtime dependencies before adding them; there are none today
  apart from optional Google Analytics and AdSense. The Ko-fi button is a plain link; do not bring its script back.

## Handle with care

- `hash` and `pickDaily` in `src/rng.ts`: changing them changes everyone's daily item.
- Storage keys and the `Session` shape: changing them can break players' saved games and stats.
- `src/data/items.generated.json`: change `scripts/fetch-items.mjs`, then run `npm run fetch-items`.

## Before finishing

```bash
npm run typecheck
npm test
```

Add or update tests in `tests/` when game rules change. Run `npm run build` too when touching
the build config, `index.html` or dependencies.
