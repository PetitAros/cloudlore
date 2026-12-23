# Cloudlore: visual identity

**The idea.** You hover a mystery item in your inventory and its tooltip pops up with the name
missing. The slot and the tooltip are the heart of the game screen; the menu is a title screen.

**The mood.** A cosy pixel game at sunrise: chunky shapes, soft colours, calm.

## Originality

Video game coded, but not Minecraft or Hypixel coded. Not used, on purpose: their logos, textures,
item sprites, fonts, blocky grass islands, the dark purple tooltip with its gradient frame, or the
exact Minecraft text colours. All pixel art is ours (`src/sprites.ts`, `scripts/make-logo.mjs`).
"SkyBlock" and "Hypixel" only appear in plain text, to say what the quiz is about and that it
isn't affiliated.

## Logo

A little tree growing out of the right side of a cloud, with a question mark in the middle of the
cloud. `public/logo.svg` is a
48px grid: show it at 48, 96, 144 or 192px so its pixels stay sharp. `public/favicon.svg` is a
simpler 16px version for tiny sizes. Edit `scripts/make-logo.mjs` and run it, not the SVGs. Keep it
a round tree on a cloud: a square tree on a grass block would look like Minecraft.

## Sky

Three layers of still clouds sit in front of the sun; at night the sun becomes a moon and
stars come out. Edit and run `scripts/make-sky.mjs`. Text sits directly on the clouds, so keep their
tones close to the sky colours: light in light mode, dark in dark mode.

## Colour

Tokens live at the top of `src/style.css`. Dark mode is the same sky before sunrise.

| Role | Token | Light | Dark |
|---|---|---|---|
| Sky (background) | `--sky` | `#f8d3bf` | `#1b3035` |
| Paper (panels, fields) | `--paper` | `#fffaf5` | `#2f4b50` |
| Ink (text) | `--ink` | `#24444a` | `#fdeee5` |
| Accent (main action) | `--accent` | `#2c6068` | `#f4bfa3` |
| Butter (clues, small highlights) | `--butter` | `#fbe6b4` | `#fbe6b4` |
| Tooltip | `--tip` | `#24444a` | same |
| Tooltip frame | `--tip-edge` | `#f4bfa3` | same |

`--c0` to `--cf` redraw the game's § colours in this palette: hues stay recognisable because they
are clues, but they are softened. Keep text contrast at 4.5:1 or more.

## Type

- **Jersey 15**: title, headings, buttons, scores and tooltip text. One weight only. Any
  replacement must keep 5 and S, 8 and B clearly apart: the numbers are clues.
- **Figtree**: descriptions, messages and small print. Nothing under 14px.

## Shapes and motion

- Everything sits on a 4px pixel (`--px`): borders, stepped corners, button lips. No rounded
  corners, no blurred shadows.
- Hidden information is a row of blank pixels, always the same length so it gives nothing away.
- Motion moves in whole pixels: the mystery item bobs, buttons press down. Nothing else loops, the sky
  stays still, and all motion stops for players who ask for reduced motion.

## Accessibility

- Every screen has one `h1`, its own tab title, and works with the keyboard alone.
- Pixel art is decorative: whatever it says is also in text or an `aria-label`.
- Guesses, new clues and results are read out through the `#live` region (`announce` in `main.ts`).
- Redrawing drops focus, so call `focusIfLost` after it. Never move focus away from the guess box.

## Voice

Short, calm, plain. On the page, the daily's tries are pixel tiles. The copied
text uses 🟧 for a miss, 🟦 for solved and ⬜ for unused tries.
