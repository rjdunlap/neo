/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { CLOUDFLARE_ANALYTICS_TOKEN, GOATCOUNTER_CODE } from './analytics.config.ts';

const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
/** `CF_ANALYTICS_TOKEN` in the environment overrides `analytics.config.ts` (handy for a one-off build). */
const analyticsToken = (env.CF_ANALYTICS_TOKEN ?? CLOUDFLARE_ANALYTICS_TOKEN).trim();
/** `GOATCOUNTER_CODE` in the environment overrides `analytics.config.ts`; letters, digits and dashes only. */
const goatCode = (env.GOATCOUNTER_CODE ?? GOATCOUNTER_CODE).trim();
if (goatCode && !/^[a-z0-9-]+$/i.test(goatCode))
  throw new Error(`GoatCounter code "${goatCode}" is not a site code`);

export default defineConfig(({ command }) => ({
  // `scripts/snapshot-serve.sh` serves a copy of the tree beside the real dev server; it needs its own dep cache.
  cacheDir: env.VITE_CACHE_DIR || 'node_modules/.vite',
  // Relative paths so the build works from any static host or sub-folder (e.g. GitHub Pages).
  base: './',
  // One page: Puddle Island (`src/rework.ts`); the island game at `classic/` retired at RW08's cutover (2026-11-28).
  // `art-lab/` is an unlinked art comparison (docs/rework/LOW-POLY-PILOT.md): built so a phone can open it, never precached.
  build: {
    chunkSizeWarningLimit: 1500,
    // Voice clips stay files (cached as they are first played, below) rather than base64 inside the bundle.
    assetsInlineLimit: (file: string) => (file.endsWith('.m4a') ? false : undefined),
    rollupOptions: {
      input: { main: 'index.html', artlab: 'art-lab/index.html' },
    },
  },
  plugins: [
    // Anonymous analytics (see `analytics.config.ts`): built main page only, and each only once its value is set.
    // Cloudflare's `spa: false` because the app never changes its URL; offline the scripts just fail to load, which is harmless.
    {
      name: 'analytics',
      transformIndexHtml(html: string, ctx: { path: string }) {
        if (command !== 'build' || ctx.path.includes('art-lab')) return html;
        const tags: string[] = [];
        if (analyticsToken) {
          const config = JSON.stringify({ token: analyticsToken, spa: false });
          tags.push(
            `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${config}'></script>`,
          );
        }
        if (goatCode)
          tags.push(
            `<script async src="https://gc.zgo.at/count.js" data-goatcounter="https://${goatCode}.goatcounter.com/count"></script>`,
          );
        return tags.length ? html.replace('</body>', `  ${tags.join('\n    ')}\n  </body>`) : html;
      },
    },
    VitePWA({
      // Let a new build take over after the current play session closes. Auto-update
      // reloads every open client as soon as its cache is ready, which can send a child
      // from the place screen back to Start a few seconds after their first tap.
      registerType: 'prompt',
      includeAssets: ['icon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Puddle Island',
        short_name: 'Puddle Island',
        description: 'Little learning games, made at home.',
        display: 'fullscreen',
        orientation: 'any',
        background_color: '#FFF4E3',
        theme_color: '#FFF4E3',
        start_url: './',
        // Long-press the installed icon: straight to Today's six (D10).
        shortcuts: [{ name: "Today's six", short_name: 'Six', url: './?daily' }],
        scope: './',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // The first worker still takes control at once, so the very first visit already works offline;
      // an update waits (no skipWaiting) until every open copy of the app has closed.
      // Every file the app runs offline is precached, each under a per-file bound. The code-drawn catalog once shipped as
      // one bundle that passed 10 MiB (2026-11-29) and needed a 12 MiB bound; since the G3c sweep each game's gameplay is
      // a chunk of its own (`src/games/lazy.ts`) and the largest file is the game listing's `registry` chunk, about 2.2 MB,
      // so 4 MiB leaves room to grow. A file over the bound is left out of the precache with a build warning: heed it. `webp` holds the root Home's backdrop (src/art/home/, kept under 1 MiB).
      // The rendered voice clips (src/audio/clips/, about 7,200 files and 147 MB by 2026-11-28) are not precached (G3a): an
      // install fetched every one before it settled, which strains a phone's storage. Each clip is cached the first time it
      // plays (`CacheFirst` is safe: Vite hashes the file names); offline, a line whose clip was never played falls back to
      // device speech, as `voice.ts` already does for a failed load.
      workbox: {
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,svg,png,webp,ico,woff,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /\.m4a$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'voice-clips',
              // About 40 MB at ~20 KB a clip; the least recently played go first, and come back from the network.
              expiration: { maxEntries: 2000, purgeOnQuotaError: true },
            },
          },
        ],
        clientsClaim: true,
        // The art lab stays online-only: its page, chunks and stills are named `artlab-*` or live under `art-lab/`.
        globIgnores: ['art-lab/**', '**/artlab-*'],
        navigateFallbackDenylist: [/\/art-lab\//],
      },
    }),
  ],
  // `scripts/creature-art/*.test.mjs` checks the sprite preparation tool's pixel rules on synthetic images.
  // Many rule tests sweep dozens of seeded boards through a simulation: 1–7 s each under the
  // full parallel run, and slower on the CI runner, where vitest's 5 s default failed deploys
  // (Peg Garden, Draw the Pattern). They are deterministic, so the limit only has to catch a hang.
  test: { include: ['src/**/*.test.ts', 'scripts/**/*.test.mjs'], testTimeout: 60_000 },
}));
