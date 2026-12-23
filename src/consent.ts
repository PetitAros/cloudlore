export interface Consent {
  analytics: boolean;
  /** When the choice was made (ms since 1970). */
  at: number;
}

/** Ask again after six months, whether the answer was yes or no. */
export const CONSENT_DAYS = 180;

/** The visitor's current answer, or null when they must be asked. */
export function currentConsent(saved: Partial<Consent> | null, now = Date.now()): boolean | null {
  if (typeof saved?.analytics !== 'boolean' || typeof saved.at !== 'number') return null;
  const age = now - saved.at;
  return age >= 0 && age < CONSENT_DAYS * 86_400_000 ? saved.analytics : null;
}
