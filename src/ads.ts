import { ADS_CLIENT, ADS_SLOT } from './config';

/**
 * One small Google AdSense banner. In Europe, Google's own consent message (AdSense > Privacy &
 * messaging) asks before any ad: our cookie banner only covers analytics.
 */
declare global {
  interface Window {
    adsbygoogle?: unknown[] & { requestNonPersonalizedAds?: 0 | 1 };
    googlefc?: { callbackQueue?: unknown[]; showRevocationMessage?: () => void };
  }
}

export const HAS_ADS = ADS_CLIENT !== '' && ADS_SLOT !== '';
let started = false;

/** Fill `box` once per visit. The ad then stays put: AdSense forbids refreshing it between screens. */
export function startAds(box: HTMLElement): void {
  if (!HAS_ADS || started) return;
  started = true;
  box.hidden = false;

  const label = document.createElement('p');
  label.textContent = 'Advertisement';
  if (import.meta.env.DEV) {
    // Seeing or clicking your own ads can get an AdSense account closed.
    const fake = document.createElement('div');
    fake.className = 'ad-unit ad-fake';
    fake.textContent = 'Ad space';
    return box.replaceChildren(label, fake);
  }

  const unit = document.createElement('ins');
  unit.className = 'adsbygoogle ad-unit';
  unit.dataset.adClient = ADS_CLIENT;
  unit.dataset.adSlot = ADS_SLOT;
  box.replaceChildren(label, unit);

  const queue = (window.adsbygoogle ??= []);
  queue.requestNonPersonalizedAds = 1; // many players are young: no ads based on tracking
  queue.push({});

  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ADS_CLIENT)}`;
  script.addEventListener('error', () => { box.hidden = true; }); // blocked: leave no empty space
  document.head.append(script);
}

/** Reopen Google's consent message, where the visitor got one. */
export function askAdConsent(): void {
  const fc = (window.googlefc ??= {});
  (fc.callbackQueue ??= []).push(() => window.googlefc?.showRevocationMessage?.());
}
