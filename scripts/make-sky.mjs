// Draws the background: three cloud strips that repeat sideways, the sun (or moon) and the stars.
// Run with: node scripts/make-sky.mjs   (writes public/sky/*.svg)
import { mkdirSync, writeFileSync } from 'node:fs';
import { canvas } from './pixel-canvas.mjs';

const SCALE = 4; // one art pixel is 4 screen pixels, like the panels
const TILE = 480;

// [light, dark] for each tone. Text sits on these: keep them all readable (see DESIGN.md).
const NEAR = { a: ['#fffaf5', '#34525a'], b: ['#fdeee5', '#2b464c'], c: ['#fadfd0', '#243c42'], d: ['#f6cfba', '#1f353a'] };
const MID = { a: ['#fff3ea', '#2b464c'], b: ['#fce5d8', '#253e44'], c: ['#fad9c8', '#203639'], d: ['#f7cdb8', '#1d3237'] };
const FAR = { a: ['#fbe0d2', '#223a40'], b: ['#f9d9c9', '#1f353a'], c: ['#f8d2bf', '#1c3136'], d: ['#f6cab4', '#1a2e33'] };
const RAMP = ['a', 'b', 'c', 'd'];

/** Small seeded generator, so the sky comes out the same every time. */
function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Soft shading: bright on top of the whole cloud, darker towards its base. Single puffs only
 * nudge the tone, otherwise they look like boulders.
 */
const soft = (top, base) => (light, _x, y) => {
  const v = (y - top) / (base - top) + light * 0.3;
  return RAMP[v < 0.42 ? 0 : v < 0.72 ? 1 : v < 0.98 ? 2 : 3];
};

/** One cumulus: a dome of tall puffs, then a low skirt of small ones with round ends. */
function cloud(c, rnd, x, base, w) {
  const dome = [[-0.2, 0.15, 0.19], [0.17, 0.13, 0.17], [-0.02, 0.2, 0.2]]
    .map(([dx, up, r]) => [x + w * (dx + (rnd() - 0.5) * 0.08), base - w * up, w * r * (0.92 + rnd() * 0.16)]);
  const skirt = [[-0.43, 0.07], [0.43, 0.07], [-0.31, 0.105], [0.32, 0.1], [-0.12, 0.12], [0.1, 0.12]]
    .map(([dx, r]) => { const R = w * r * (0.9 + rnd() * 0.2); return [x + w * dx, base - R * 0.8, R]; });
  c.puffs([...dome, ...skirt], soft(base - w * 0.38, base), Math.round(base));
}

function strip(height, seed, list) {
  const c = canvas(TILE, height, { wrap: true });
  const rnd = random(seed);
  for (const [x, base, w] of list) cloud(c, rnd, x, base, w);
  return c;
}

/** The bank of clouds along the bottom of the screen. */
function bank() {
  const h = 96;
  const c = canvas(TILE, h, { wrap: true });
  const rnd = random(11);
  for (const [n, base, w, shift] of [[5, 52, 104, 0], [6, 76, 96, 45], [5, 100, 112, 20]]) {
    // Solid cloud behind each row, so no sky shows through; the next row hides its flat base.
    for (let y = base - 14; y < h; y++) for (let x = 0; x < TILE; x++) c.set(x, y, 'c');
    for (let i = 0; i < n; i++) cloud(c, rnd, shift + ((i + rnd() * 0.35) * TILE) / n, base + rnd() * 6, w * (0.85 + rnd() * 0.3));
  }
  return c;
}

function sun() {
  const c = canvas(76);
  for (const [r, tone] of [[37, 'h'], [30, 'g'], [22, 's']]) c.puffs([[38, 38, r]], [tone, tone, tone, tone]);
  c.puffs([[36, 36, 17]], ['t', 't', 't', 't']);
  return c;
}

function stars() {
  const c = canvas(240, 150);
  const rnd = random(5);
  for (let i = 0; i < 46; i++) {
    const [x, y] = [Math.floor(rnd() * 236) + 2, Math.floor(rnd() * 146) + 2];
    c.set(x, y, 'x');
    if (i % 9 === 0) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c.set(x + a, y + b, 'y');
  }
  return c;
}

mkdirSync('public/sky', { recursive: true });
const write = (name, c, theme) => writeFileSync(`public/sky/${name}.svg`, c.svg({ theme, scale: SCALE }));
write('far', strip(130, 3, [[40, 28, 52], [128, 74, 40], [205, 22, 38], [292, 58, 58], [382, 26, 44], [440, 92, 50], [215, 112, 46]]), FAR);
write('mid', strip(150, 8, [[70, 62, 92], [232, 124, 78], [330, 40, 70], [432, 108, 98]]), MID);
write('near', bank(), NEAR);
write('sun', sun(), { h: ['#f8d5bd', '#1d3338'], g: ['#fadcbc', '#22393d'], s: ['#fbe6b4', '#35504f'], t: ['#fdeec8', '#395452'] });
write('stars', stars(), { x: ['#0000', '#fbe6b4'], y: ['#0000', '#4d6f74'] });
