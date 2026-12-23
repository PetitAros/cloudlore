import { GA_ID } from './config';

/**
 * Google Analytics 4. Nothing is loaded, sent or stored until `startAnalytics` is called, and that
 * only happens after the visitor accepts. Never send guesses or anything a player typed.
 */
declare global {
  interface Window { dataLayer?: unknown[]; [disable: `ga-disable-${string}`]: boolean }
}

let on = false;
let loaded = false;

// Google's snippet needs the `arguments` object itself, not an array.
function gtag(..._args: unknown[]): void {
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments);
}

export function startAnalytics(): void {
  if (!GA_ID || import.meta.env.DEV) return; // do not count local development
  window[`ga-disable-${GA_ID}`] = false;
  on = true;
  if (loaded) return;
  loaded = true;
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
  gtag('js', new Date());
  gtag('config', GA_ID, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_expires: 395 * 86_400, // 13 months at most...
    cookie_update: false, // ...from the first visit, not the latest
  });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.append(script);
}

/** Stop measuring and delete the cookies already set. */
export function stopAnalytics(): void {
  on = false;
  if (!GA_ID) return;
  window[`ga-disable-${GA_ID}`] = true;
  const parts = location.hostname.split('.');
  const domains = ['', ...parts.map((_, k) => `; domain=.${parts.slice(k).join('.')}`)];
  for (const name of document.cookie.split('; ').map((c) => c.split('=')[0] ?? '')) {
    if (name !== '_ga' && !name.startsWith('_ga_')) continue;
    for (const d of domains) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`;
  }
}

/** Count a screen. The site lives on one URL, so each screen gets a path of its own. */
export function trackPage(page: string): void {
  if (on) gtag('event', 'page_view', { page_title: page, page_location: new URL(page, location.origin + location.pathname).href });
}

export function trackGame(mode: string, points: number, past: boolean): void {
  if (on) gtag('event', 'game_finished', { game_mode: mode, points, past_day: past });
}
