// A tiny pixel-art canvas shared by make-logo.mjs and make-sky.mjs.

/** `wrap` makes drawings that leave one side come back on the other, for tiles that repeat. */
export function canvas(width, height = width, { wrap = false } = {}) {
  const px = new Map();
  const at = (x, y) => px.get(`${x},${y}`);
  const set = (x, y, c) => {
    const X = wrap ? ((x % width) + width) % width : x;
    if (X >= 0 && y >= 0 && X < width && y < height) px.set(`${X},${y}`, c);
  };
  return {
    set,
    /**
     * Overlapping balls [cx, cy, r], lit from the top left; later ones sit in front.
     * `ramp` goes from light to dark, or is a function (light, x, y) => colour.
     * `floor` cuts them flat.
     */
    puffs(balls, ramp, floor = height) {
      for (const [cx, cy, r] of balls) {
        for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(floor, cy + r); y++) {
          for (let x = Math.floor(cx - r); x < cx + r; x++) {
            const dx = (x + 0.5 - cx) / r;
            const dy = (y + 0.5 - cy) / r;
            if (dx * dx + dy * dy > 1) continue;
            const light = dx * 0.55 + dy * 0.85; // -1 lit, 1 shaded
            set(x, y, typeof ramp === 'function' ? ramp(light, x, y) : ramp[light < -0.45 ? 0 : light < 0.2 ? 1 : light < 0.68 ? 2 : 3]);
          }
        }
      }
    },
    /** Draw a text grid: '#' is filled. */
    stamp(x0, y0, rows, c) {
      rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') set(x0 + x, y0 + y, c); }));
    },
    /** One-pixel outline around everything drawn so far. */
    outline(c) {
      const ring = [];
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) ring.push([x, y]);
      }
      for (const [x, y] of ring) set(x, y, c);
    },
    /**
     * Colours are hex codes, or names from `theme` ({ name: [light, dark] }), which then follow
     * the player's light or dark mode.
     */
    svg({ theme = {}, scale = 1 } = {}) {
      const paths = new Map();
      for (let y = 0; y < height; y++) for (let x = 0; x < width;) {
        const c = at(x, y);
        let w = 1;
        while (c && x + w < width && at(x + w, y) === c) w++;
        if (c) paths.set(c, `${paths.get(c) ?? ''}M${x} ${y}h${w}v1h-${w}z`);
        x += w;
      }
      const css = (k) => Object.entries(theme).map(([n, v]) => `.${n}{fill:${v[k]}}`).join('');
      const style = Object.keys(theme).length ? `  <style>${css(0)}@media(prefers-color-scheme:dark){${css(1)}}</style>\n` : '';
      const size = scale > 1 ? ` width="${width * scale}" height="${height * scale}"` : '';
      return `<svg xmlns="http://www.w3.org/2000/svg"${size} viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">\n${style}${
        [...paths].map(([c, d]) => `  <path ${theme[c] ? 'class' : 'fill'}="${c}" d="${d}"/>`).join('\n')}\n</svg>\n`;
    },
  };
}
