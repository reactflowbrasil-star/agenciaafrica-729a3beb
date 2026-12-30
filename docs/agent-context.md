# Agent context

## Project

AFRICA is a Portuguese-language marketing agency site and interactive briefing app. The home route `/` contains the audio-led briefing, the `/painel` route administers integration keys, and the landing page is rendered by `CinematicScrol`.

## Runtime boundaries

- The project uses React 19, TanStack Start, Vite, and Nitro. Production in Coolify runs on Node/Railpack; Cloudflare bindings are a separate supported runtime.
- API handlers in `src/server.ts` must read Cloudflare's `env` bindings and Node's `process.env` so admin authentication works in both runtimes.
- Admin integration keys are encrypted with `ADMIN_SESSION_SECRET`. Node storage defaults to `/data/africa-briefing-keys.json`; keep `/data` mounted persistently in Coolify. Cloudflare may provide the `AFRICA_SETTINGS` KV binding.
- Never commit, print, or write credentials into source, docs, generated graph files, or logs.

## Experience constraints

- Keep the intro and landing video layers isolated from briefing content and form interaction.
- The landing is a scroll-driven story. Keep ordinary scrolling continuous; avoid full-page snap behavior. Preload upcoming video scenes and preserve a visible scene until its successor can crossfade.
- The background bed is `public/audio/trilha.mp3` (4:24, loops cleanly, -15.6 dBFS RMS) and is quieter than the voice by design: `MUSIC_FULL`/`MUSIC_DUCKED` in `src/routes/index.tsx` are calibrated against that file, so re-mastering it means re-checking both constants. Every voice (intro narration, question audio) ducks the bed and lifts it again the moment it ends.
- Emphasis in the intro is colour-only (`NARRATION_EMPHASIS` in `src/lib/narration.ts` → `.africa-narration-word--accent`); never change weight or size per word, because that rewraps the line mid-reveal.
- The footer partner strip sits over live video, so it keeps its own dark scrim, and the files in `public/partner-logos/` are shipped already flattened to white on transparent — brand colours would fight the footage and each other. Do not reapply a `brightness(0) invert(1)` filter: the sources carry white wordmarks next to coloured badges, and the filter fills the sealed white details (the YouTube play mark, the G counter, the TikTok note) instead of leaving them as knockouts. Converting a new mark means painting every pixel white, then clearing the white components that are fully enclosed by ink.
- Background video comes from `public/video/*.mp4`: local 720p H.264 masters, no audio track, `faststart`, trimmed to 14 s. The Pexels originals were 62-71 MB each and starved the audio streams while they downloaded, so do not point the hero back at those URLs. `SiteVideoBackdrop` holds each clip shorter than its own duration (never looping while visible) and pre-rolls the rewind while the layer is hidden.
- Narration is the timing source for spoken text. Use each word's deadline from `src/lib/narration.ts`; never add a minimum duration that delays a word past its slot.
- The intro voice-over renders one span per word from `getNarrationFrame(...).words` and fades each word inside its own slot. Its type scale, tracking and caret live in the `.africa-narration*` rules in `src/styles.css`; keep the unspoken words in the DOM so lines never re-wrap.
- The voice-over ships as `public/audio/africa-narracao.mp3` (30.85 s) and the cue table in `src/lib/narration.ts` holds onsets measured from that exact file, so `getNarrationFrame` consumes `audio.currentTime` unscaled. If the recording is ever re-rendered, re-measure every cue (forced alignment or ASR word timings) instead of shifting the old table; a stale table drifts by seconds by the closing lines.

## Design system and motion

- Design tokens live in `src/styles/tokens.css` (self-hosted Syne + Inter variable fonts, fluid type scale, spacing, easing, hairline surfaces). `src/styles/base.css` owns element defaults, focus rings, selection and the global `prefers-reduced-motion` kill switch; `src/styles/motion.css` owns shared keyframes and the `.africa-reveal*` / `.africa-grid-*` utilities.
- Colors stay in `:root` in `src/styles.css`. Base background is `oklch(0.145 0 0)` (#0A0A0A), borders are 8% white, and the gold `--primary` is the only accent.
- Motion primitives live in `src/components/motion`: `RevealText` (word mask reveal with an `sr-only` copy of the sentence), `MagneticButton` (pointer-following CTA, disabled on touch and reduced motion) and `GridBackdrop` (pointer-reactive CSS grid driven by two custom properties).
- `src/components/layout/Preloader.tsx` counts to 100 for ~1s, then lifts away. It must always unmount; it is covered by `src/test/preloader.test.tsx`.
- The landing headline is the LCP element. Scene videos stay at `preload="none"` until `requestIdleCallback` or the first pointer/wheel/touch event enables them via `videosEnabledRef`.

## SEO

- `src/lib/seo.ts` is the single source for title, description, OG/Twitter tags, theme color and the `MarketingAgency` + `WebSite` JSON-LD graph emitted from `src/routes/__root.tsx`.
- Canonical links are declared per route (`/` and `/painel`) so each page points at itself; do not add a canonical to the root head.
- `public/og/africa-og.png` (1200x630), `public/robots.txt` and `public/sitemap.xml` are static. Update the sitemap when new public routes ship.
- Unused shadcn components were removed from `src/components/ui` because `@source "../src"` scans them into the CSS bundle. Delete a component instead of leaving it orphaned.

## Delivery

The repository is connected to Lovable and Coolify. The user asked for a commit/push and automatic deployment after each completed change. Keep the configured main branch deployable, verify the Coolify deployment when credentials are available, and do not rewrite published history.

`agenciaafrica.com.br` itself is served by DirectAdmin at `sobek.acquahost.com.br` from `/domains/agenciaafrica.com.br/public_html`. That account has no SSH and no Node.js: it runs PHP and static files only, so the public site is the **SPA build** (`BUILD_TARGET=static`), where `_shell.html` is uploaded as `index.html` and `.htaccess` falls back to it for unknown routes. `api/*` returns 404 there, so the panel's server functions do not exist in production. Publish with `BUILD_TARGET=static npm run build` then `FTP_HOST=… FTP_USER=… FTP_PASS=… bash scripts/deploy.sh`; `.github/workflows/deploy.yml` runs the same steps on every push to `main` once the `FTP_HOST`/`FTP_USER`/`FTP_PASS` secrets exist. Never overwrite the PHP endpoints (`api.php`, `auth.php`, `admin_api.php`, `config.local.php`) or `.htaccess` when uploading.

This file is a navigation aid. Verify live behavior and configuration in source and the relevant service before relying on it.
