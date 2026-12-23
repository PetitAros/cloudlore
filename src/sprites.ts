/**
 * Our own pixel art, drawn as text: '#' main colour, 'o' second colour, '.' empty.
 * Colours come from CSS (currentColor and --s2).
 */
const ART = {
  mystery: [
    '..#####..', '.#######.', '.##...##.', '......##.', '.....###.', '....###..', '...###...', '...##....',
    '.........', '...##....', '...##....',
  ],
  daily: [
    '.....#.....', '.#.......#.', '...#####...', '..#######..', '..#oo####..', '#.#o#####.#', '..#######..',
    '..#######..', '...#####...', '.#.......#.', '.....#.....',
  ],
  classic: [
    '.#########.', '###########', '##oo###oo##', '##oo###oo##', '###########', '###########', '###########',
    '##oo###oo##', '##oo###oo##', '###########', '.#########.',
  ],
  survival: [
    '..##...##..', '.####.####.', '##oo#######', '##o########', '###########', '.#########.', '..#######..',
    '...#####...', '....###....', '.....#.....',
  ],
  calendar: [
    '..#.....#..', '###########', '###########', 'ooooooooooo', 'o##o##o##oo', 'o##o##o##oo', 'ooooooooooo',
    'o##o##ooooo', 'o##o##ooooo', 'ooooooooooo',
  ],
  flame: [
    '.....#.....', '.....##....', '....###....', '...####.#..', '..#####.##.', '.##########', '.####o#####',
    '###ooo#####', '###oooo####', '###oooo###.', '.##oooo###.', '..##oo###..', '...#####...',
  ],
  found: [
    '.........##', '........###', '.......###.', '##....###..', '###..###...', '.######....', '..####.....', '...##......',
  ],
  missed: [
    '##.....##', '###...###', '.###.###.', '..#####..', '...###...', '..#####..', '.###.###.', '###...###', '##.....##',
  ],
} satisfies Record<string, string[]>;

export type SpriteName = keyof typeof ART;

/** Inline SVG for a sprite. Decorative: give the parent a label when it carries meaning. */
export function sprite(name: SpriteName, cls = ''): string {
  const rows = ART[name];
  const path = (ch: string) =>
    rows.flatMap((r, y) => [...r].map((c, x) => (c === ch ? `M${x} ${y}h1v1h-1z` : ''))).join('');
  return `<svg class="sprite ${cls}" viewBox="0 0 ${rows[0]?.length ?? 1} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${path('#')}"/><path fill="var(--s2)" d="${path('o')}"/></svg>`;
}
