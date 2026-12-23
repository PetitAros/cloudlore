// Draws the pixel-art logo and favicon: a little tree growing out of the right of a
// cloud, with a question mark on the cloud.
// Run with: node scripts/make-logo.mjs   (writes public/logo.svg and public/favicon.svg)
import { writeFileSync } from 'node:fs';
import { canvas } from './pixel-canvas.mjs';

const OUTLINE = '#24444a';
// Each ramp goes from light to dark.
const CLOUD = ['#ffffff', '#fdeee5', '#f8d3bf', '#e5ab94'];
const LEAF = ['#b9dcb0', '#7dba9d', '#4a9187', '#2c6068'];
const BARK = ['#d9976f', '#a9583c', '#74392c'];

function logo() {
  const c = canvas(48);
  // Trunk: leans a little, widens into roots, with a branch on the right.
  const left = [32, 32, 32, 32, 31, 31, 31, 31, 31, 30, 29];
  const right = [35, 35, 35, 35, 35, 35, 35, 35, 35, 36, 37];
  left.forEach((l, i) => {
    for (let x = l; x <= right[i]; x++) c.set(x, 20 + i, BARK[x === l ? 0 : x >= right[i] - 1 ? 2 : 1]);
  });
  [[36, 24], [37, 23], [38, 22], [39, 21], [36, 23], [37, 22], [38, 21]].forEach(([x, y], i) => c.set(x, y, BARK[i < 4 ? 2 : 1]));
  // Crown
  c.puffs([[40.5, 16, 5.5], [25.5, 16, 6], [34, 9.5, 7.5], [31.5, 16.5, 5]], LEAF);
  // Cloud, in front of the roots
  c.puffs([
    [17.5, 31, 7.4], [33.5, 33, 6.5], [7.5, 38, 5.5], [40.5, 38, 5.5],
    [14.5, 37, 7], [34, 38, 7], [24.5, 37.5, 8],
  ], CLOUD, 44);
  c.stamp(20, 31, ['.#####.', '#######', '##...##', '.....##', '....##.', '...##..', '...##..', '.......', '...##..', '...##..'], OUTLINE);
  c.outline(OUTLINE);
  return c.svg();
}

function favicon() {
  const c = canvas(16);
  for (let y = 7; y < 11; y++) { c.set(10, y, BARK[1]); c.set(11, y, BARK[2]); }
  c.puffs([[11, 4.5, 3.4]], LEAF);
  c.puffs([[12, 12, 2.6], [4, 12, 2.6], [6.5, 11, 4]], CLOUD.slice(0, 3).concat(CLOUD[2]), 15);
  c.stamp(5, 9, ['##.', '..#', '.#.', '...', '.#.'], OUTLINE);
  c.outline(OUTLINE);
  return c.svg();
}

writeFileSync('public/logo.svg', logo());
writeFileSync('public/favicon.svg', favicon());
