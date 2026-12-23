import './style.css';
import { HAS_ADS, askAdConsent, startAds } from './ads';
import { startAnalytics, stopAnalytics, trackGame, trackPage } from './analytics';
import {
  MAX_CLUE, MODES, SURVIVAL_LIVES, currentItem, currentStreak, dailyShare, dailyTries, giveUp, guess, isAnswered, maxPoints,
  newSession, nextClue, nextRound, verdict,
} from './game';
import { attachCombobox } from './combobox';
import { CONTACT, CONTACT_URL, GA_ID, HOST, PUBLISHER } from './config';
import { currentConsent } from './consent';
import { ANSWERS, HAS_GENERATED, POOL, normalize } from './pool';
import { LAUNCH, addDays, dateKey, dayNumber, isPlayable, monthCells, msUntilMidnight, parseDay } from './rng';
import { privacyPage, termsPage } from './legal';
import { createSearch } from './search';
import { sprite } from './sprites';
import { loadConsent, loadDaily, loadSession, saveConsent, loadStats, saveSession, saveStats } from './storage';
import { renderTooltip } from './tooltip';
import type { ModeId, Session } from './types';

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el as T;
};
const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

const stage = $<HTMLDivElement>('stage');
const search = createSearch(ANSWERS);
/** Wrong guesses for the item on screen. Not saved: only used to grey them out in the list. */
const tried = { key: '', names: new Set<string>() };

const LOGO = './logo.svg'; // relative, like the build's base path

let session: Session | null = null;
let timer: number | undefined;
/** Playing a past daily: it is saved, but never counts for the streak or stats. */
let pastDay = false;

/* ---------- routing: #daily, #daily/<date>, #classic, #survival, #days, #days/<month>,
   #terms, #privacy, or the menu ---------- */

const isMode = (h: string): h is ModeId => MODES.some((m) => m.id === h);

function route(): void {
  clearInterval(timer);
  const [h = '', arg = ''] = location.hash.slice(1).split('/');
  const today = dateKey();
  const days = h === 'days' || (h === 'daily' && arg !== '' && !isPlayable(arg, today));
  const legal = h === 'terms' || h === 'privacy';
  document.body.classList.toggle('title', !days && !legal && !isMode(h));
  trackPage(days ? 'days' : legal || isMode(h) ? h : 'menu');
  document.body.classList.toggle('reading', legal);
  showAd();
  if (legal) {
    session = null;
    return renderLegal(h);
  }
  if (days || !isMode(h)) {
    session = null;
    return days ? renderDays(h === 'days' ? arg : '') : renderMenu();
  }
  const date = h === 'daily' && arg ? arg : today;
  pastDay = date !== today;
  session = resume(h, date);
  render();
}

/** Pick up where the player left off: per day for the daily, one game for the other modes. */
function resume(mode: ModeId, date: string): Session {
  const saved = mode === 'daily' ? loadDaily(date) : loadSession(mode);
  if (saved) return saved;
  const fresh = newSession(mode, undefined, date);
  saveSession(fresh);
  return fresh;
}

window.addEventListener('hashchange', () => {
  route();
  scrollTo(0, 0);
  focusIfLost();
});

/* ---------- accessibility ---------- */

/** Name the page in the browser tab, for history and screen readers. */
const HOME_TITLE = document.title;
const setTitle = (page = '') => { document.title = page ? `${page} | Cloudlore` : HOME_TITLE; };

/** Redrawing a screen drops keyboard focus. Put it on the next useful thing, or on the heading. */
function focusIfLost(target?: HTMLElement | null): void {
  if (document.activeElement && document.activeElement !== document.body) return;
  const el = target ?? stage.querySelector<HTMLElement>('h1');
  if (el?.tagName === 'H1') el.tabIndex = -1;
  el?.focus({ preventScroll: true });
}

/** Have screen readers read a text out. Cleared first, so the same text twice is read twice. */
function announce(text: string): void {
  $('live').textContent = '';
  if (text) setTimeout(() => { $('live').textContent = text; }, 80);
}

/** Tooltip lines that can be read right now, as plain text. */
function visibleLines(): string[] {
  return [...stage.querySelectorAll('.tip .line:not(.locked)')].map((line) => {
    const copy = line.cloneNode(true) as HTMLElement;
    copy.querySelectorAll('.mask').forEach((m) => m.replaceWith('hidden word'));
    const text = (copy.textContent ?? '').replace(/\s+/g, ' ').trim();
    // Stats get a pause between them; sentences run over several lines, so they do not.
    return /^[^:]+: \S+$/.test(text) ? `${text}.` : text;
  });
}

$('skip').addEventListener('click', (e) => {
  e.preventDefault(); // the hash is used for pages
  const target = stage.querySelector<HTMLElement>('#guess, h1');
  if (target?.tagName === 'H1') target.tabIndex = -1;
  target?.focus();
});

/* ---------- menu ---------- */

function renderMenu(): void {
  setTitle();
  const stats = loadStats();
  const playedToday = loadDaily(dateKey())?.done;
  $('sub').textContent = '';
  $('score').innerHTML = '';

  const streak = currentStreak(stats);
  const extra: Record<ModeId, string> = {
    daily: playedToday ? `Done for today. Next in <b id="cd"></b>` : `Puzzle #${dayNumber()}`,
    classic: '',
    survival: stats.survivalBest ? `Best: ${stats.survivalBest} items` : '',
  };
  stage.innerHTML = `
    <div class="intro">
      <img src="${LOGO}" alt="" width="192" height="192">
      <h1>Cloudlore</h1>
      <p>Read the tooltip, name the item. ${POOL.length.toLocaleString('en')} SkyBlock items to find.</p>
    </div>
    <nav class="modes" aria-label="Game modes">
      ${MODES.map((m) => `
        <a class="mode ${m.id}" href="#${m.id}">
          <span class="slot">${sprite(m.id)}</span>
          <h2>${m.title}</h2>
          <p>${m.blurb}</p>
          ${extra[m.id] ? `<div class="tags"><span class="tag">${extra[m.id]}</span>${m.id === 'daily' && streak ? streakBadge(streak) : ''}</div>` : ''}
        </a>`).join('')}
    </nav>
    <p class="more"><a class="btn skip" href="#days">${sprite('calendar')}Past daily items</a></p>
    ${stats.dailyPlayed ? `<p class="stats">Daily: ${stats.dailyWon}/${stats.dailyPlayed} solved · streak ${streak} · best streak ${stats.dailyBestStreak}</p>` : ''}
    ${HAS_GENERATED ? '' : '<p class="stats">Only the hand-written items are loaded. Run <code>npm run fetch-items</code> to add the full item list.</p>'}`;
  if (playedToday) startCountdown();
}

/* ---------- legal pages and cookie choice ---------- */

function renderLegal(page: 'terms' | 'privacy'): void {
  setTitle(page === 'terms' ? 'Terms of use' : 'Privacy and cookies');
  const info = { gaId: GA_ID, ads: HAS_ADS, publisher: PUBLISHER, contact: CONTACT, contactUrl: CONTACT_URL, host: HOST };
  $('sub').textContent = '';
  $('score').innerHTML = '';
  stage.innerHTML = `<article class="legal">${page === 'terms' ? termsPage(info) : privacyPage(info)}</article>`;
  stage.querySelector('[data-cookies]')?.addEventListener('click', askCookies);
  scrollTo(0, 0);
}

function showCookies(show: boolean): void {
  $('cookies').hidden = !show;
  document.body.classList.toggle('asking', show);
}

/** What to go back to once the cookie question, reopened from a button, is answered. */
let cookieOpener: Element | null = null;

function askCookies(e: Event): void {
  cookieOpener = e.currentTarget as Element;
  showCookies(true);
  $('cookies-no').focus();
}

function answerCookies(analytics: boolean): void {
  saveConsent({ analytics, at: Date.now() });
  (document.activeElement as HTMLElement | null)?.blur(); // its button is about to be hidden
  showCookies(false);
  showAd();
  if (analytics) {
    startAnalytics();
    route(); // counts the screen being looked at
  } else stopAnalytics();
  focusIfLost(cookieOpener instanceof HTMLElement && cookieOpener.isConnected ? cookieOpener : null);
}

/** Not on legal pages, and only once our own cookie question is answered: one question at a time. */
function showAd(): void {
  if ($('cookies').hidden && !document.body.classList.contains('reading')) startAds($('ad'));
}

function footerButton(text: string, onClick: (e: Event) => void): void {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = text;
  button.addEventListener('click', onClick);
  $('legal-links').append(button);
}

function setUpCookies(): void {
  if (HAS_ADS) footerButton('Ad settings', askAdConsent);
  if (!GA_ID) return; // no analytics: nothing for our own banner to ask
  if (!GA_ID) return;
  $('cookies-yes').addEventListener('click', () => answerCookies(true));
  $('cookies-no').addEventListener('click', () => answerCookies(false));
  footerButton('Cookie settings', askCookies);
  const consent = currentConsent(loadConsent());
  if (consent) startAnalytics();
  else {
    stopAnalytics(); // also clears cookies left from a yes that has expired
    showCookies(consent === null);
  }
}

/* ---------- past days ---------- */

const formatDay = (day: string, options: Intl.DateTimeFormatOptions) => parseDay(day).toLocaleDateString('en-GB', options);
const LONG: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };

/** One month of dailies as a calendar. Anything but a month with dailies shows the current one. */
function renderDays(month: string): void {
  const today = dateKey();
  const first = LAUNCH.slice(0, 7);
  const last = today.slice(0, 7);
  const shown = /^\d{4}-\d\d$/.test(month) && month >= first && month <= last ? month : last;
  const before = addDays(`${shown}-01`, -1).slice(0, 7);
  const after = addDays(`${shown}-28`, 4).slice(0, 7);
  const arrow = (to: string, on: boolean, label: string, icon: string) =>
    on ? `<a class="btn skip" href="#days/${to}" aria-label="${label}">${icon}</a>` : `<span class="btn skip off" aria-hidden="true">${icon}</span>`;

  const cell = (day: string | null): string => {
    if (!day) return '<li class="blank" aria-hidden="true"></li>';
    const n = Number(day.slice(8));
    if (!isPlayable(day, today)) return `<li><span class="day off">${n}</span></li>`;
    const s = loadDaily(day);
    const state = s?.done ? (s.points > 0 ? 'found' : 'missed') : s?.misses ? 'started' : 'new';
    const words = { found: 'solved', missed: 'not solved', started: 'in progress', new: 'not played' }[state];
    return `<li><a class="day ${state} ${day === today ? 'today' : ''}" href="#daily${day === today ? '' : `/${day}`}" ${day === today ? 'aria-current="date"' : ''}
      aria-label="${formatDay(day, LONG)}${day === today ? ', today' : ''}: ${words}"><span>${n}</span>${
      state === 'found' || state === 'missed' ? sprite(state) : state === 'started' ? '<i>...</i>' : ''}</a></li>`;
  };

  setTitle('Past daily items');
  $('sub').textContent = 'Past daily items';
  $('score').innerHTML = '';
  stage.innerHTML = `
    <div class="days">
      <div class="days-head">
        ${arrow(before, shown > first, 'Previous month', '&lt;')}
        <h1>${formatDay(`${shown}-01`, { month: 'long', year: 'numeric' })}</h1>
        ${arrow(after, shown < last, 'Next month', '&gt;')}
      </div>
      <div class="week" aria-hidden="true">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<span>${d}</span>`).join('')}</div>
      <ul role="list">${monthCells(shown).map(cell).join('')}</ul>
      <p>Pick a day to play it. Only today's item counts for your streak.</p>
    </div>`;
}

/* ---------- game screen ---------- */

/** `value` is trusted HTML: numbers or sprites, never item data or player input. */
const pill = (value: string, label: string) => `<div class="pill"><b>${value}</b><span>${label}</span></div>`;

const lives = (left: number) =>
  `<span class="lives" role="img" aria-label="${Math.max(0, left)} of ${SURVIVAL_LIVES}">${
    Array.from({ length: SURVIVAL_LIVES }, (_, k) => sprite('survival', k < left ? '' : 'lost')).join('')}</span>`;

/** The inventory slot the tooltip belongs to: a mystery until the round is answered. */
function slot(s: Session, answered: boolean): string {
  const name = !answered ? 'mystery' : (s.results[s.index]?.points ?? 0) > 0 ? 'found' : 'missed';
  return `<div class="slot ${name}">${sprite(name)}</div>`;
}

/** Daily streak: a flame and the number of days, unlit at zero. */
const streakBadge = (days: number) =>
  `<span class="streak ${days ? '' : 'out'}" role="img" aria-label="Daily streak: ${days} day${days === 1 ? '' : 's'}" title="Daily streak">${sprite('flame')}${days}</span>`;

function screenTitle(s: Session): string {
  const title = MODES.find((m) => m.id === s.mode)?.title ?? '';
  return s.mode === 'daily' ? `${title} #${dayNumber(s.date)}` : title;
}

function header(s: Session): void {
  const title = screenTitle(s);
  setTitle(title);
  $('sub').textContent = title;
  if (s.mode === 'daily') {
    $('sub').insertAdjacentHTML('beforeend', pastDay && s.date
      ? `<span>${formatDay(s.date, LONG)}</span>`
      : streakBadge(currentStreak(loadStats())));
  }
  const pills: string[] = [];
  if (s.mode === 'classic') pills.push(pill(s.done ? 'Done' : `${s.index + 1}/${s.keys.length}`, 'Item'));
  if (s.mode === 'survival') pills.push(pill(lives(s.lives), 'Lives'));
  if (s.mode === 'daily') pills.push(pill(`${Math.min((s.misses ?? 0) + (s.done && !s.points ? 0 : 1), MAX_CLUE)}/${MAX_CLUE}`, 'Try'));
  pills.push(pill(String(s.points), 'Points'));
  $('score').innerHTML = pills.join('');
}

function message(s: Session): string {
  return s.message ? `<span class="${s.message.tone}">${esc(s.message.text)}</span>` : '';
}

function progress(s: Session): string {
  if (s.mode !== 'classic') return '';
  const dots = s.keys.map((_, k) => {
    const r = s.results[k];
    const cls = r ? (r.points > 0 ? 'ok' : 'bad') : k === s.index ? 'now' : '';
    return `<span class="dot ${cls}"></span>`;
  });
  const found = s.results.filter((r) => r.points > 0).length;
  const label = `${s.results.length} of ${s.keys.length} items played, ${found} found`;
  return `<div class="dots" role="img" aria-label="${label}">${dots.join('')}</div>`;
}

function render(): void {
  const s = session;
  if (!s) return;
  header(s);
  if (!s.keys.length) {
    stage.innerHTML = '<p>No items available.</p>';
    return;
  }
  if (s.done && s.mode !== 'daily') return renderEnd(s);

  const item = currentItem(s);
  const answered = isAnswered(s);

  let controls: string;
  if (s.mode === 'daily' && s.done) {
    controls = `<div id="msg">${message(s)}</div>${renderDailyEnd(s)}`;
  } else if (answered) {
    const last = s.mode === 'classic' && s.index === s.keys.length - 1;
    controls = `<div id="msg">${message(s)}</div>
      <form id="f"><button class="btn go" type="submit">${last ? 'See results' : 'Next item'}</button></form>`;
  } else {
    const clueBtn = s.mode === 'daily'
      ? ''
      : `<button class="btn hint" type="button" id="h" ${s.clue >= MAX_CLUE ? 'disabled' : ''}>Clue (${MAX_CLUE - s.clue} left)</button>`;
    const giveUpLabel = s.mode === 'survival' ? 'Give up (−1 life)' : 'Give up';
    controls = `<form id="f" autocomplete="off">
        <div class="combo">
          <input id="guess" placeholder="Type the item name" aria-label="Your guess" aria-describedby="msg" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go">
          <div class="list" id="list" hidden></div>
        </div>
        <button class="btn go" type="submit">Guess</button>
        ${clueBtn}
        <button class="btn skip" type="button" id="s">${giveUpLabel}</button>
      </form>
      <div id="msg">${message(s)}</div>`;
  }

  stage.innerHTML = `<div class="game"><h1 class="sr">${screenTitle(s)}</h1>${slot(s, answered)}${renderTooltip(item, s.clue, answered)}<div class="controls">${controls}${progress(s)}</div></div>`;
  bind(s, answered);
}

function bind(s: Session, answered: boolean): void {
  if (document.getElementById('guess')) {
    const key = `${s.mode}:${s.index}:${s.keys[s.index] ?? ''}`;
    if (tried.key !== key) Object.assign(tried, { key, names: new Set() });
    attachCombobox({ input: $<HTMLInputElement>('guess'), list: $('list'), search, isTried: (n) => tried.names.has(normalize(n)) });
  }
  document.getElementById('f')?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (answered) return update(nextRound(s));
    const text = $<HTMLInputElement>('guess').value;
    if (text.trim()) tried.names.add(normalize(text));
    update(guess(s, text));
    document.getElementById('guess')?.focus();
  });
  document.getElementById('h')?.addEventListener('click', () => {
    update(nextClue(s));
    document.getElementById('guess')?.focus();
  });
  document.getElementById('s')?.addEventListener('click', () => update(giveUp(s)));
  document.getElementById('copy')?.addEventListener('click', copyShare);
  document.getElementById('again')?.addEventListener('click', () => update(newSession(s.mode)));
  if (!answered && matchMedia('(pointer: fine)').matches) document.getElementById('guess')?.focus();
  if (s.mode === 'daily' && s.done) startCountdown();
}

function update(next: Session): void {
  const before = session;
  const known = new Set(visibleLines());
  const finishedNow = next.done && !session?.done;
  session = next;
  saveSession(next);
  if (finishedNow) {
    recordStats(next);
    trackGame(next.mode, next.points, next.mode === 'daily' && pastDay);
  }
  render();

  // Say what changed: the answer to a guess, then a new item or the clues just revealed.
  const newRound = before?.index !== next.index || before.results.length > next.results.length;
  const said = [next.message?.text ?? ''];
  if (next.done && next.mode !== 'daily') said.push(stage.querySelector('h1')?.textContent ?? '');
  else if (next.done) said.push(stage.querySelector('.result p')?.textContent ?? '');
  else if (!isAnswered(next)) {
    if (newRound) said.push('New item.');
    said.push(...visibleLines().filter((l) => newRound || !known.has(l)));
  }
  announce(said.filter(Boolean).join(' '));
  focusIfLost(next.done && next.mode !== 'daily' ? null : stage.querySelector<HTMLElement>(isAnswered(next) ? '#copy, #f .go' : 'h1'));
}

/* ---------- end screens ---------- */

function renderEnd(s: Session): void {
  const score = s.mode === 'survival'
    ? `${s.results.filter((r) => r.points > 0).length} items found`
    : `${s.points} / ${maxPoints(s)} points`;
  const best = s.mode === 'survival' ? `<p class="sub">Best run: ${loadStats().survivalBest} items</p>` : '';
  stage.innerHTML = `
    <div class="end">
      <h1>${score}</h1>
      <p class="sub">${verdict(s)}${s.mode === 'survival' ? ` · ${s.points} points` : ''}</p>
      ${best}
      <ul role="list">${s.results.map((r) => `<li><span>${esc(r.name)}</span><b class="${r.points ? 'ok' : 'bad'}">${r.points ? '+' + r.points : 'missed'}</b></li>`).join('')}</ul>
      <button class="btn go" id="again">Play again</button>
      <a class="btn skip" href="#">Other modes</a>
    </div>`;
  bind(s, true);
}

function renderDailyEnd(s: Session): string {
  const tries = dailyTries(s);
  const at = tries.indexOf('found');
  const label = at < 0 ? 'Not solved' : `Solved on try ${at + 1} of ${MAX_CLUE}`;
  return `
    <div class="daily-end">
      <div class="result">
        <div class="tries" aria-hidden="true">${tries.map((t) => `<span class="try ${t}">${t === 'unused' ? '' : sprite(t)}</span>`).join('')}</div>
        <p>${label}</p>
      </div>
      <div class="row">
        <button class="btn go" type="button" id="copy">Share result</button>
        <a class="btn skip" href="#days${s.date ? `/${s.date.slice(0, 7)}` : ''}">Past days</a>
        <a class="btn skip" href="#">Other modes</a>
      </div>
      <p class="sub">${pastDay ? 'Past days do not change your streak.' : 'Next item in <b id="cd" role="timer"></b>'}</p>
    </div>`;
}

async function copyShare(): Promise<void> {
  const btn = document.getElementById('copy');
  if (!session) return;
  const text = dailyShare(session, dayNumber(session.date));
  try {
    await navigator.clipboard.writeText(text);
    if (btn) btn.textContent = 'Copied!';
    announce('Result copied.');
  } catch {
    // No clipboard access: show the text, already selected, to copy by hand.
    if (btn) btn.textContent = 'Copy the text above';
    announce('Could not copy. The text to share is now shown above the button.');
    if (document.getElementById('share')) return;
    const pre = document.createElement('pre');
    pre.id = 'share';
    pre.textContent = text;
    document.querySelector('.result')?.after(pre);
    getSelection()?.selectAllChildren(pre);
  }
}

function startCountdown(): void {
  const tick = () => {
    const el = document.getElementById('cd');
    if (!el) return clearInterval(timer);
    const ms = msUntilMidnight();
    const h = Math.floor(ms / 3_600_000);
    const m = Math.floor((ms % 3_600_000) / 60_000);
    const sec = Math.floor((ms % 60_000) / 1000);
    el.textContent = `${h}h ${String(m).padStart(2, '0')}m ${String(sec).padStart(2, '0')}s`;
    if (ms < 1000) setTimeout(route, 1500); // new day: load the new daily
  };
  clearInterval(timer);
  tick();
  timer = window.setInterval(tick, 1000);
}

/* ---------- stats ---------- */

function recordStats(s: Session): void {
  const stats = loadStats();
  if (s.mode === 'survival') {
    stats.survivalBest = Math.max(stats.survivalBest, s.results.filter((r) => r.points > 0).length);
  }
  if (s.mode === 'daily' && s.date && !pastDay && stats.lastDaily !== s.date) {
    const won = (s.results[0]?.points ?? 0) > 0;
    const continues = stats.lastDaily === addDays(s.date, -1);
    stats.dailyPlayed += 1;
    if (won) {
      stats.dailyWon += 1;
      stats.dailyStreak = continues ? stats.dailyStreak + 1 : 1;
      stats.dailyBestStreak = Math.max(stats.dailyBestStreak, stats.dailyStreak);
    } else {
      stats.dailyStreak = 0;
    }
    stats.lastDaily = s.date;
  }
  saveStats(stats);
}

setUpCookies();
route();
