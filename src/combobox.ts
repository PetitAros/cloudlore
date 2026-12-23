import type { SearchResult } from './search';

const SHOWN = 30;

interface Options {
  input: HTMLInputElement;
  /** Where the list goes. It must sit right after the input. */
  list: HTMLElement;
  search: (query: string) => SearchResult[];
  /** Names already guessed this round: shown, but not selectable. */
  isTried: (name: string) => boolean;
}

function el(tag: string, cls: string, text = ''): HTMLElement {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
}

/**
 * Accessible search box (ARIA combobox). Choosing an item only fills the box: guessing stays a
 * second step, because a wrong guess can cost a try. Names are added as text, never as HTML.
 */
export function attachCombobox({ input, list, search, isTried }: Options): void {
  const items = el('div', 'options');
  items.id = 'guess-options';
  items.setAttribute('role', 'listbox');
  items.setAttribute('aria-label', 'Matching items');
  const head = el('p', 'list-head');
  head.setAttribute('role', 'status');
  const foot = el('p', 'list-keys', '↑ ↓ move   Enter choose   Esc close');
  list.replaceChildren(head, items, foot);

  let choices: HTMLElement[] = [];
  let active = -1;

  const close = () => {
    list.hidden = true;
    active = -1;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  };

  const highlight = (next: number, scroll = true) => {
    choices[active]?.setAttribute('aria-selected', 'false');
    active = next;
    const node = choices[active];
    if (!node) return input.removeAttribute('aria-activedescendant');
    node.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', node.id);
    // Scroll only the list, never the page.
    if (scroll) {
      const top = node.offsetTop - items.offsetTop;
      if (top < items.scrollTop) items.scrollTop = top;
      else if (top + node.offsetHeight > items.scrollTop + items.clientHeight) items.scrollTop = top + node.offsetHeight - items.clientHeight;
    }
  };

  const choose = (node: HTMLElement | undefined) => {
    if (!node) return;
    input.value = node.dataset.name ?? '';
    close();
    input.focus();
  };

  const row = (r: SearchResult, k: number): HTMLElement => {
    const node = el('div', 'option');
    node.id = `guess-option-${k}`;
    node.dataset.name = r.name;
    node.setAttribute('role', 'option');
    node.setAttribute('aria-selected', 'false');
    const name = el('span', 'option-name');
    let at = 0;
    for (const [from, to] of [...r.marks].sort((a, b) => a[0] - b[0])) {
      name.append(r.name.slice(at, from), el('mark', '', r.name.slice(from, to)));
      at = to;
    }
    name.append(r.name.slice(at));
    node.append(name);
    if (isTried(r.name)) {
      node.setAttribute('aria-disabled', 'true');
      node.append(el('span', 'option-note', 'tried'));
    } else if (r.via) {
      node.append(el('span', 'option-note', r.via));
    }
    return node;
  };

  const open = () => {
    if (!input.value.trim()) return close();
    const results = search(input.value);
    const rows = results.slice(0, SHOWN).map(row);
    choices = rows.filter((n) => !n.hasAttribute('aria-disabled'));
    items.replaceChildren(...rows);
    items.scrollTop = 0;
    head.textContent = !results.length
      ? 'No item sounds like that'
      : (results[0]?.typos ?? 0) > 0
        ? 'Did you mean'
        : results.length > SHOWN
          ? `Best ${SHOWN} of ${results.length} items`
          : `${results.length} item${results.length > 1 ? 's' : ''}`;
    foot.hidden = !choices.length;
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    active = -1;
    highlight(choices.length ? 0 : -1);
    list.scrollIntoView({ block: 'nearest' });
  };

  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', items.id);
  close();

  input.addEventListener('input', open);
  input.addEventListener('blur', close);
  input.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!input.value.trim()) return;
      e.preventDefault();
      if (list.hidden) return open();
      const n = choices.length;
      if (n) highlight((active + (e.key === 'ArrowDown' ? 1 : n - 1)) % n);
    } else if (e.key === 'Enter' && !list.hidden) {
      const node = choices[active];
      // A name typed in full goes straight through as a guess.
      if (!node || node.dataset.name?.toLowerCase() === input.value.trim().toLowerCase()) return;
      e.preventDefault();
      choose(node);
    } else if (e.key === 'Escape' && !list.hidden) {
      e.preventDefault();
      close();
    }
  });
  // Keep focus in the input, so a click on the list does not close it first.
  list.addEventListener('mousedown', (e) => e.preventDefault());
  const optionAt = (e: Event) => choices.find((n) => n.contains(e.target as Node));
  items.addEventListener('click', (e) => choose(optionAt(e)));
  items.addEventListener('mousemove', (e) => {
    const node = optionAt(e);
    if (node && node !== choices[active]) highlight(choices.indexOf(node), false);
  });
}
