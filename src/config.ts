/** Site owner settings. Fill these in before publishing: the legal pages show what is missing. */

/** Google Analytics 4 measurement ID ("G-..."). Empty means no analytics and no cookie banner. */
export const GA_ID: string = import.meta.env.VITE_GA_ID ?? '';

/** Google AdSense: publisher ID ("ca-pub-...") and ad unit ID (digits). No ads unless both are set. */
export const ADS_CLIENT: string = import.meta.env.VITE_ADS_CLIENT ?? '';
export const ADS_SLOT: string = import.meta.env.VITE_ADS_SLOT ?? '';

/** Name or alias of whoever runs the site. */
export const PUBLISHER = '';
/** Public contact address. */
export const CONTACT = '';
/** Name and address of the company hosting the site. */
export const HOST = '';
