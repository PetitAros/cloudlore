import { MAX_CLUE } from './game';
import type { Item } from './types';

const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

/** Remove § colour codes, e.g. for plain-text matching. */
export const stripCodes = (s: string): string => s.replace(/§./g, '');

/**
 * Turn one line with § codes into HTML spans. Colours are classes c0..cf
 * (defined in style.css); §l is bold, §o italic, §r resets, others are ignored.
 */
export function formatLine(line: string, mask?: RegExp): string {
  let color = '7';
  let bold = false;
  let italic = false;
  let out = '';
  for (const part of line.split(/(§.)/)) {
    if (/^§.$/.test(part)) {
      const c = part[1]?.toLowerCase() ?? '';
      if (/[0-9a-f]/.test(c)) { color = c; bold = false; italic = false; }
      else if (c === 'l') bold = true;
      else if (c === 'o') italic = true;
      else if (c === 'r') { color = '7'; bold = false; italic = false; }
      continue;
    }
    if (!part) continue;
    const text = mask ? part.replace(mask, '▒▒▒▒') : part;
    const html = esc(text).replaceAll('▒▒▒▒', '<span class="mask" role="img" aria-label="hidden word"></span>');
    out += `<span class="c${color}${bold ? ' bold' : ''}${italic ? ' it' : ''}">${html}</span>`;
  }
  return out || '&nbsp;';
}

/** Split lore into blocks on blank lines. */
export function blocks(lore: string[]): string[][] {
  const out: string[][] = [[]];
  for (const l of lore) {
    if (stripCodes(l).trim() === '') {
      if (out[out.length - 1]?.length) out.push([]);
    } else out[out.length - 1]?.push(l);
  }
  return out.filter((b) => b.length);
}

/** Regex that hides the item's own name words (4+ letters) in generated lore. */
function nameMask(item: Item): RegExp | undefined {
  if (item.source !== 'generated') return undefined;
  const words = item.name.split(/[^A-Za-z']+/).filter((w) => w.length >= 4);
  if (!words.length) return undefined;
  return new RegExp(`\\b(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'gi');
}

/** `quiet` rows are only there for the look: screen readers hear one per hidden block. */
const locked = (label: string, quiet = false) => `<div class="line locked"${quiet ? ' aria-hidden="true"' : ''}>${label}</div>`;

/**
 * Render the tooltip for a clue level.
 * Clue 1: first lore block. Clue 2: all lore. Clue 3: + rarity and hint. Clue 4: + first letter.
 */
export function renderTooltip(item: Item, clue: number, reveal: boolean): string {
  const mask = reveal ? undefined : nameMask(item);
  const parts: string[] = [];
  parts.push(`<h2 class="name">${reveal ? esc(item.name) : '<span class="hidden" role="img" aria-label="Name hidden"></span>'}</h2>`);

  blocks(item.lore).forEach((block, k) => {
    if (k > 0) parts.push('<div class="sep"></div>');
    const visible = reveal || k === 0 || clue >= 2;
    if (visible) parts.push(...block.map((l) => `<div class="line">${formatLine(l, mask)}</div>`));
    else parts.push(...block.slice(0, 3).map((_, n) => locked('hidden clue', n > 0)));
  });

  parts.push('<div class="sep"></div>');
  if (reveal || clue >= 3) {
    if (item.hint) parts.push(`<div class="line"><span class="ce">Hint: ${esc(item.hint)}</span></div>`);
    parts.push(`<div class="line rar">${formatLine(item.rarity)}</div>`);
  } else {
    parts.push(locked('rarity locked'));
  }

  if (clue >= MAX_CLUE && !reveal) {
    const words = item.name.split(' ').length;
    parts.push(
      `<div class="line"><span class="ce">Starts with "${esc(item.name[0] ?? '')}", ${words} word${words > 1 ? 's' : ''}, ${item.name.length} characters</span></div>`,
    );
  }
  return `<div class="tip" role="group" aria-label="Item tooltip">${parts.join('')}</div>`;
}
