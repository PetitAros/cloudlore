import { CONSENT_DAYS } from './consent';

export interface LegalInfo { gaId: string; ads: boolean; publisher: string; contact: string; contactUrl: string; host: string }

const UPDATED = '23 December 2026';
const MISSING = '<mark>to be completed before publishing</mark>';
const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const or = (s: string): string => (s ? esc(s) : MISSING);
const link = (text: string, url: string): string =>
  text && url ? `<a href="${esc(url).replace(/"/g, '&quot;')}" rel="noopener">${esc(text)}</a>` : or(text);

export function termsPage({ ads, publisher, contact, contactUrl, host }: LegalInfo): string {
  return `
    <h1>Terms of use</h1>
    <p>Last updated ${UPDATED}. By playing Cloudlore you accept these terms.</p>
    <h2>Who runs this site</h2>
    <p>Publisher: ${or(publisher)}<br>Contact: ${link(contact, contactUrl)}<br>Hosting: ${or(host)}</p>
    <h2>The game</h2>
    <p>Cloudlore is a free quiz made by a fan. There is no account, and nothing to buy or win.${ads ? ' A small advertisement helps pay for hosting.' : ''} It may change, pause or stop at any time.</p>
    <h2>Not an official product</h2>
    <p>Cloudlore is not affiliated with or endorsed by Hypixel. It is not an official Minecraft product, and is not approved by or associated with Mojang or Microsoft. Their names, and the names and descriptions of items, belong to their owners and are only used to identify what the quiz is about. If you own something shown here and want it changed or removed, write to ${link(contact, contactUrl)}.</p>
    <h2>Credits</h2>
    <p>Item data is adapted from <a href="https://github.com/NotEnoughUpdates/NotEnoughUpdates-REPO" rel="noopener">NotEnoughUpdates-REPO</a>, copyright (c) 2020 Moulberry, under the MIT License. Read the <a href="./third-party-notices.txt">full notice</a>. The lettering uses two fonts under the SIL Open Font License: <a href="https://github.com/scfried/soft-type-jersey" rel="noopener">Jersey 15</a> (<a href="./fonts/jersey-15-OFL.txt">Jersey 15 licence</a>) and <a href="https://github.com/erikdkennedy/figtree" rel="noopener">Figtree</a> (<a href="./fonts/figtree-OFL.txt">Figtree licence</a>).</p>
    <h2>Our own work</h2>
    <p>The Cloudlore logo, pixel art and design belong to the publisher. You are welcome to share your results, screenshots and videos of the game.</p>
    <h2>Fair use</h2>
    <p>Please do not try to break, overload or misuse the site, or pass a copy of it off as your own.</p>
    <h2>Accuracy and liability</h2>
    <p>Item data comes from community sources and can be wrong or out of date. The site is provided as is, with no promise that it is always available or that your saved games are kept. Nothing here limits rights the law does not allow us to limit.</p>
    <h2>Donations</h2>
    <p>Donations are optional, give no advantage in the game, and are handled by Ko-fi under its own terms.</p>
    <h2>Law</h2>
    <p>These terms follow French law. If you are a consumer living elsewhere, you keep the protection of your own country's law.</p>
    <p>See also <a href="#privacy">Privacy and cookies</a>.</p>`;
}

export function privacyPage({ gaId, ads, publisher, contact, contactUrl }: LegalInfo): string {
  const analytics = gaId
    ? `
    <h2>Google Analytics, only if you accept</h2>
    <p>We use it to count visits and see which modes are played. It is off until you accept, and the game works the same if you refuse. Advertising features are turned off, and we never send your guesses.</p>
    <div class="scroll"><table>
      <thead><tr><th>Cookie</th><th>What it does</th><th>Lasts</th></tr></thead>
      <tbody>
        <tr><td>_ga</td><td>Tells visitors apart with a random number</td><td>13 months</td></tr>
        <tr><td>_ga_${esc(gaId.replace(/^G-/, ''))}</td><td>Keeps track of the current visit</td><td>13 months</td></tr>
      </tbody>
    </table></div>
    <p>Google receives the screens you open, games finished, your type of device and browser, and your approximate location. Visit details are deleted after 14 months at most. Google Ireland processes this data for us and may transfer it to the United States under the EU-US Data Privacy Framework.</p>
    <p>The legal basis is your consent. We ask again after ${CONSENT_DAYS / 30} months. If you are under 15, ask a parent before accepting.</p>
    <p><button class="btn go" type="button" data-cookies>Change my choice</button></p>`
    : `
    <h2>${ads ? 'Visits' : 'Cookies'}</h2>
    <p>This site ${ads ? 'does not measure visits' : 'sets no cookies and does not measure visits'}.</p>`;
  const advertising = ads
    ? `
    <h2>Advertising</h2>
    <p>One small Google AdSense banner helps pay for hosting. We only ask for ads that are not personalised: they depend on the page and your rough location, not on your browsing history. Google may still use cookies to limit repeats, measure ads and prevent fraud.</p>
    <p>In the European Economic Area, the United Kingdom and Switzerland, Google asks for your choice before showing ads. "Ad settings" at the foot of the page lets you change it. See <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">how Google uses data from sites that use its services</a>.</p>`
    : '';
  return `
    <h1>Privacy and cookies</h1>
    <p>Last updated ${UPDATED}. The site is run by ${or(publisher)}, who is responsible for the data described here.</p>
    <h2>What stays on your device</h2>
    <p>Your games, streak and best scores${gaId ? ', and your cookie choice,' : ''} are saved in your browser. They are needed for the game to work and are never sent to us. Clearing this site's data in your browser deletes them.</p>
    ${analytics}${advertising}
    <h2>Other services</h2>
    <p>To show the page, your browser contacts our host. As with any website, it receives your IP address. The support button is a plain link: Ko-fi is only contacted if you click it, and its own privacy policy then applies.</p>
    <h2>Your rights</h2>
    <p>You can ask to see, correct or delete data about you, or object to its use, by writing to ${link(contact, contactUrl)}. You can also complain to your data protection authority; in France that is the <a href="https://www.cnil.fr/en" rel="noopener">CNIL</a>.</p>
    <p>See also the <a href="#terms">Terms of use</a>.</p>`;
}
