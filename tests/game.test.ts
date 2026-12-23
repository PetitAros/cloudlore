// Run with: npm test (bundles this file with esbuild, then runs it in Node).
import { newSession, guess, giveUp, nextRound, nextClue, dailyShare, currentItem, isAnswered } from '../src/game';
import { pickDaily, dayNumber, hash } from '../src/rng';
import { POOL, isCorrect } from '../src/pool';
import { renderTooltip, blocks } from '../src/tooltip';
const assert = (c: unknown, m: string) => { if (!c) { console.error('FAIL', m); process.exitCode = 1; } else console.log('ok', m); };
assert(POOL.length > 1500, `pool size ${POOL.length}`);
assert(POOL.every((i) => !/[\uE000-\uF8FF]/.test(i.name + i.rarity + i.lore.join(''))), 'no private-use icon characters');
assert(POOL.every((i) => !i.name.includes('  ') && i.name === i.name.trim()), 'names have clean spacing');
const a = pickDaily(POOL, '2026-12-24'), b = pickDaily(POOL, '2026-12-24'), c = pickDaily(POOL, '2026-12-25');
assert(a?.key === b?.key, 'daily deterministic');
console.log('  daily 24:', a?.name, '| 25:', c?.name);
const days = new Set(Array.from({length: 60}, (_, i) => pickDaily(POOL, `2027-01-${String(i%28+1).padStart(2,'0')}-${i}`)?.key));
assert(days.size > 50, `daily spread ${days.size}/60`);
// Adding an item keeps most days the same
const extra = [...POOL, { ...POOL[0]!, key: 'NEW_ITEM_TEST' }];
let same = 0; for (let i=1;i<=300;i++){ const d=`d${i}`; if (pickDaily(POOL,d)?.key===pickDaily(extra,d)?.key) same++; }
assert(same > 290, `stable when adding an item: ${same}/300`);
assert(dayNumber('2026-12-22') === 1 && dayNumber('2027-01-01') === 11, 'day numbers');
assert(isCorrect(POOL.find(i=>i.name==="Divan's Drill")!, 'divans drill'), 'apostrophe-insensitive match');
// Daily flow: 3 wrong then right
let s = newSession('daily');
const it = currentItem(s);
s = guess(s, 'nope'); s = guess(s, 'nope2');
assert(s.clue === 3 && !s.done, 'daily wrong guesses reveal clues');
s = guess(s, it.name);
assert(s.done && s.results[0]!.points === 2, 'daily solved at clue 3 gives 2 points');
console.log(dailyShare(s, 1));
let f = newSession('daily'); for (let i=0;i<4;i++) f = guess(f, 'zzz'); assert(f.done && f.results[0]!.points===0, 'daily fail after 4');
console.log(dailyShare(f, 1));
let g = giveUp(newSession('daily')); assert(g.done, 'daily give up'); console.log(dailyShare(g,1));
assert(dailyShare(s, 1) === 'Cloudlore #1 3/4\n🟧🟧🟦⬜', 'share text, solved on try 3');
assert(dailyShare(f, 1) === 'Cloudlore #1 X/4\n🟧🟧🟧🟧' && dailyShare(g, 1) === dailyShare(f, 1), 'share text, failed or given up');
// Past days
import { isPlayable, monthCells, addDays } from '../src/rng';
const past = newSession('daily', undefined, '2026-12-22');
assert(past.date === '2026-12-22' && past.keys[0] === pickDaily(NOTABLE, '2026-12-22')?.key, "a past day gets that day's item");
assert(isPlayable('2026-12-22', '2026-12-23') && isPlayable('2026-12-23', '2026-12-23'), 'launch day and today are playable');
assert(['2026-12-21', '2026-12-24', '2026-12-32', '2026-13-01', 'x', ''].every((d) => !isPlayable(d, '2026-12-23')), 'other days are not');
assert(monthCells('2026-12').length === 32 && monthCells('2026-12')[1] === '2026-12-01' && monthCells('2028-02').at(-1) === '2028-02-29', 'calendar months');
assert(addDays('2026-12-31', 1) === '2027-01-01' && addDays('2027-01-01', -1) === '2026-12-31', 'days across a new year');
// Cookie choice and legal pages
import { currentConsent } from '../src/consent';
import { privacyPage, termsPage } from '../src/legal';
const day = 86_400_000;
assert(currentConsent(null, 0) === null && currentConsent({ analytics: true }, 0) === null, 'no saved choice means ask');
assert(currentConsent({ analytics: true, at: 0 }, 179 * day) === true && currentConsent({ analytics: false, at: 0 }, 179 * day) === false, 'a choice is remembered');
assert(currentConsent({ analytics: true, at: 0 }, 180 * day) === null && currentConsent({ analytics: false, at: 0 }, 180 * day) === null, 'a choice expires after six months');
const info = { gaId: '', ads: false, publisher: '<b>Me</b>', contact: '', contactUrl: '', host: 'Host' };
assert(privacyPage(info).includes('sets no cookies') && privacyPage({ ...info, gaId: 'G-ABC' }).includes('_ga_ABC'), 'the privacy page matches the analytics setting');
assert(!privacyPage(info).includes('AdSense') && privacyPage({ ...info, ads: true }).includes('AdSense') && !privacyPage({ ...info, ads: true }).includes('sets no cookies'), 'the privacy page matches the ads setting');
assert(termsPage({ ...info, contact: 'Me', contactUrl: 'mailto:a@b.c' }).includes('<a href="mailto:a@b.c" rel="noopener">Me</a>'), 'the contact is a link');
assert(['Moulberry', 'MIT License', 'third-party-notices.txt', 'not an official Minecraft product'].every((t) => termsPage(info).includes(t)), 'credits and disclaimers are shown');
assert(termsPage(info).includes('&lt;b&gt;Me') && termsPage(info).includes('to be completed'), 'owner details are escaped, missing ones are flagged');
// Streak
import { currentStreak } from '../src/game';
const jan1 = new Date(2027, 0, 1, 9);
const streakOn = (lastDaily: string | null) => currentStreak({ dailyStreak: 7, lastDaily }, jan1);
assert(streakOn('2027-01-01') === 7 && streakOn('2026-12-31') === 7, 'streak holds when played today or yesterday');
assert(streakOn('2026-12-30') === 0 && streakOn(null) === 0, 'streak drops after a missed day');
// Classic
let k = newSession('classic'); assert(k.keys.length === 10, 'classic 10 items');
for (let i=0;i<10;i++){ k = nextClue(k); k = guess(k, currentItem(k).name); k = nextRound(k); }
assert(k.done && k.points === 30, `classic all at clue 2 = ${k.points}`);
// Survival
let v = newSession('survival'); let found=0;
for (let i=0;i<5;i++){ v = guess(v, currentItem(v).name); found++; v = nextRound(v); }
for (let i=0;i<3;i++){ v = giveUp(v); if(!v.done) v = nextRound(v); }
assert(v.done && v.lives === 0 && new Set(v.keys).size === v.keys.length, `survival ends at 0 lives, ${v.keys.length} unique items`);
// Tooltip
const hyp = POOL.find(i=>i.key==='HYPERION')!;
const t1 = renderTooltip(hyp, 1, false);
assert(t1.includes('+260') && !t1.includes('Catacombs') && !t1.includes('LEGENDARY'), 'clue1 shows stats only');
assert(renderTooltip(hyp, 3, false).includes('LEGENDARY'), 'clue3 shows rarity');
const term = POOL.find(i=>i.key==='TERMINATOR')!;
console.log('  blocks for Terminator:', blocks(term.lore).length);
const masked = POOL.find(i => i.source==='generated' && i.lore.some(l => l.replace(/§./g,'').includes(i.name.split(' ').find(w=>w.length>=4) ?? '@@')));
if (masked) { const h = renderTooltip(masked, 2, false); const w = masked.name.split(' ').find(w=>w.length>=4)!; assert(!h.toLowerCase().includes(w.toLowerCase()), `name masked in lore (${masked.name})`); }
import { NOTABLE } from '../src/game';
assert(NOTABLE.length > 100 && NOTABLE.every((i) => i.source === 'curated' || !/ACCESSORY$/.test(i.rarity.replace(/§./g, ''))), `notable pool ${NOTABLE.length}, no accessories`);
console.log('  daily (notable) 24:', pickDaily(NOTABLE, '2026-12-24')?.name, '| 25:', pickDaily(NOTABLE, '2026-12-25')?.name, '| 26:', pickDaily(NOTABLE, '2026-12-26')?.name);
// Search
import { createSearch, damerauLevenshtein } from '../src/search';
import { ANSWERS } from '../src/pool';
for (const [x, y, d] of [['', 'abc', 3], ['kitten', 'sitting', 3], ['ab', 'ba', 1], ['ca', 'abc', 2], ['same', 'same', 0]] as const)
  assert(damerauLevenshtein(x, y) === d && damerauLevenshtein(y, x) === d, `Damerau-Levenshtein "${x}" / "${y}" = ${d}`);
const find = createSearch(ANSWERS);
for (const [q, name] of [['hyperion', 'Hyperion'], ['hpyerion', 'Hyperion'], ['hyperoin', 'Hyperion'], ['hype', 'Hyperion'], ['divans dril', "Divan's Drill"],
  ['drill divan', "Divan's Drill"], ['divansdrill', "Divan's Drill"], ['termintor', 'Terminator'], ['aotd', 'Aspect of the Dragons']] as const)
  assert(find(q)[0]?.name === name, `search "${q}" finds ${name} first (got ${find(q)[0]?.name})`);
assert(find('').length === 0 && find('  -- ').length === 0 && find('qqqqxxzz').length === 0, 'search finds nothing for empty or nonsense text');
assert(new Set(ANSWERS.map((e) => e.name)).size === ANSWERS.length, 'one search entry per name');
assert(ANSWERS.every((e) => find(e.name)[0]?.name === e.name || isCorrect({ ...POOL[0]!, name: e.name, aliases: [] }, find(e.name)[0]?.name ?? '')), 'every full name finds itself first');
assert(/dragon/i.test(find('dragn')[0]?.name ?? ''), 'a wrong first letter ranks lower');
const mk = find('divans')[0]!; assert(mk.name.slice(...mk.marks[0]!) === "Divan's", 'highlight covers the apostrophe');
const t0 = performance.now(); for (const q of ['w', 'wither', 'withr chstplate', 'perfect chestplate tier']) find(q);
assert((performance.now() - t0) / 4 < 100, `search is fast (${((performance.now() - t0) / 4).toFixed(1)} ms each)`);
console.log(process.exitCode ? '\nSome tests failed.' : '\nAll tests passed.');
