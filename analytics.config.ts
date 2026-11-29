/**
 * Anonymous analytics for the deployed app (https://rjdunlap.github.io/neo). Both are off while their value is empty, and
 * neither is ever added to `npm run dev`: only production builds (`npm run build`) get them.
 * Both values are public by design (they show in the page source), so they live in the repo.
 */

/**
 * Cloudflare Web Analytics: page loads and Web Vitals, no cookies. The app keeps one URL while it plays, so a "page view"
 * is an app open. Token: Cloudflare dashboard > Analytics & Logs > Web Analytics > the site > Manage site > JS snippet,
 * the `token` value. `CF_ANALYTICS_TOKEN` in the environment overrides it.
 */
export const CLOUDFLARE_ANALYTICS_TOKEN = '';

/**
 * GoatCounter: app opens plus anonymous game events (`src/analytics.ts`): `<game>/L<level>/start`, `/finish` and `/quit`,
 * titled by band. No cookies, no profile or name. The site code is the part before `.goatcounter.com` in the dashboard's
 * address (e.g. `puddle-island`). `GOATCOUNTER_CODE` in the environment overrides it.
 */
export const GOATCOUNTER_CODE = 'puddle-island';
