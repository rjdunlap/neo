/**
 * Cloudflare Web Analytics for the deployed app (https://rjdunlap.github.io/neo).
 *
 * Paste the site token from the Cloudflare dashboard (Analytics & Logs > Web Analytics > the site >
 * Manage site > JS snippet: the `token` value) between the quotes. Empty means no beacon at all.
 * The token is public by design (it shows in the page source), so it lives in the repo.
 *
 * What it records: anonymous page loads and Web Vitals, with no cookies and no profile, name or game
 * data. The app keeps one URL while it plays, so a "page view" is an app open, not a game played.
 * The beacon is only added to production builds (`npm run build`), never to `npm run dev`.
 */
export const CLOUDFLARE_ANALYTICS_TOKEN = '';
