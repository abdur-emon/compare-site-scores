# Changelog

All notable changes to **Compare Site Scores** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Planned
- Durable rate limiting (e.g. Redis) to replace the best-effort in-memory
  limiter for high-traffic public use.

## [1.3.0] - 2026-12-04

### Added
- New production home: **https://compare-site-scores.necessarythings.dev**
  (canonical URL, `og:url`, `og:site_name`, and `homepage` in `package.json`).
- `npm start` script and a `GET /healthz` liveness endpoint for hosts and
  uptime monitors.
- `.nvmrc` (`24.22.3`) so nvm and hosts that read it use the pinned Node version.
- Server configuration via `HOST`, `PORT`, `TRUST_PROXY`, and `PSI_TIMEOUT_MS`.
- Basic security headers on every response (`X-Content-Type-Options`,
  `X-Frame-Options`, `Referrer-Policy`).
- Graceful shutdown on `SIGTERM`/`SIGINT`: in-flight comparisons finish before
  the process exits (force-exit after 25s). This is needed for xCloud's
  zero-downtime Release mode.
- xCloud deployment guide in the README (production host).

### Removed
- **Vercel.** Deleted `vercel.json` and the `.vercel` ignore entry. The app no
  longer depends on any platform: `server.mjs` is now the production server and
  runs on any Node.js host.

### Changed
- **Runtime is now Node.js 24 LTS "Krypton", pinned to exactly 24.22.3**
  (`engines.node: "24.22.3"`, `.nvmrc`). 24.22.3 is the latest 24.x *security*
  release (18 CVE fixes, 9 High) and has had weeks of production use; the newer
  24.23.0 is a 4-day-old feature release with no security fixes, so it is
  deliberately not used. Node 24 is supported until 2028-04-30. The previous
  `>=18` allowed Node 18 and 20, which are both end-of-life.
- `.env` is now loaded with Node's built-in `process.loadEnvFile()` (stable since
  24.10) instead of a hand-written parser. Real environment variables still take
  priority, and quoted values and `#` comments are parsed correctly.
- `import.meta.dirname` (stable since 24.0) replaces the
  `fileURLToPath(import.meta.url)` workaround.
- PageSpeed requests now send the API's documented enum values
  (`PERFORMANCE`, `ACCESSIBILITY`, `BEST_PRACTICES`, `SEO`; `MOBILE`/`DESKTOP`)
  instead of the lowercase aliases. PageSpeed Insights API v5 is current and none
  of its deprecated parts (the PWA category, `emulatedFormFactor`) are used.
- `api/psi.js` is now a plain Node `http` handler (`handlePsi(req, res, clientIp)`)
  instead of a Vercel function. The PageSpeed time budget is no longer capped by
  Vercel's 60s limit; it defaults to 55s (below nginx's 60s proxy timeout) and is
  configurable with `PSI_TIMEOUT_MS`.
- The client IP for rate limiting comes from the socket, or from
  `X-Forwarded-For` only when `TRUST_PROXY` says how many proxies to trust, so
  it can't be spoofed by clients connecting directly.
- Docs (README, readme.txt, CLAUDE.md) rewritten for self-hosting: env vars,
  domain + HTTPS setup (required for `.dev`), and Caddy/nginx examples.
- **Renamed the app to "Compare Site Scores"** (from "Site Score Compare") across
  the UI (page title, Open Graph title, nav wordmark, logo label, footer), the
  CSV export filename (`compare-site-scores.csv`), the package name, the dev
  server log, and the docs.
- New hero headline that leads with bulk comparison: "Want to compare a bulk
  amount of site scores, all at once?" The headline now wraps onto balanced
  lines (two on desktop) instead of being forced onto one line.
- Nav tagline is now "Bulk PageSpeed Comparison".

### Security
- The server now serves an explicit allowlist (`/`, `/index.html`, `/api/psi`,
  `/healthz`) and binds to `127.0.0.1` by default. Previously the dev server
  served every file in the project folder (including `.env` with the API key
  and `.git/`) on all network interfaces.

## [1.2.0] - 2026-07-16

### Changed
- **Renamed the app to "Site Score Compare"** (from "SpeedMetrics") across the
  UI (page title, Open Graph title, nav wordmark, footer), the CSV export
  filename, the package name, and the docs.
- Input copy now leads with **site URLs** instead of PageSpeed report links,
  matching how people actually use it. Report-link parsing remains as a silent
  fallback (with its confirm step) when one is pasted.

## [1.1.0] - 2026-07-06

Post-audit release: smart one-click compare, fresh-run scoring, a redesigned
landing page with a new theme and logo, and hardened output handling.

### Added
- **Smart one-click Compare.** Plain URLs compare immediately; an editable confirm
  step appears only when a `pagespeed.web.dev` report link is a lossy guess (or a
  line can't be read), so users can fix it before the run.
- `?url=` PageSpeed report links (e.g. `pagespeed.web.dev/analysis?url=…`) are
  now parsed from the query parameter verbatim instead of being silently
  dropped.
- `Cmd/Ctrl+Enter` in the paste box triggers Compare.
- Redesigned landing page: top nav bar with wordmark + outlined "PageSpeed
  Insights" link, a centered hero (status pill + one-line headline + tagline),
  and a compact footer credit.

### Changed
- **New Emerald color theme** across the whole UI (accent, background, focus
  states), a **rocket logo + favicon**, and a **flat, shadowless** card style.
- **Comparisons now run fresh every time** (`Cache-Control: no-store`, replacing
  the 24h CDN cache) so re-testing a site immediately reflects improvements —
  matching pagespeed.web.dev behavior. The per-IP rate limiter is now the primary
  safeguard for the free API quota.

### Fixed
- Slow sites that time out on the first Lighthouse run (the 60s function limit)
  now **auto-retry once** transparently — the run usually finishes server-side at
  Google and returns quickly the second time, so the ⚠ error is avoided. The
  function budget was raised to 58s and its internal retries are now time-aware
  so they can't themselves cause a timeout.

### Security
- HTML-escape site URLs, hostnames, and upstream error text before injecting
  them into the results table (defensive against markup in any field).
- Neutralize CSV formula injection on export by prefixing cells that begin with
  `= + - @` (and tab/CR) with an apostrophe.

## [1.0.0] - 2026-07-05

Initial release.

### Added
- **Frontend** (`index.html`) — single-page, framework-free UI to paste
  PageSpeed Insights report links or plain site URLs and compare
  **Performance, Accessibility, Best Practices, and SEO** scores.
- Side-by-side **Mobile and Desktop** result tables with color-coded score
  badges (green 90–100, amber 50–89, red 0–49) and per-column "best" highlight.
- Best-guess reconstruction of a site URL from a `pagespeed.web.dev` report link,
  with user-editable results (the encoding is lossy and ambiguous).
- Client-side concurrency pool (max 3 in-flight requests) and CSV export of results.
- **Serverless proxy** (`api/psi.js`) — holds the Google API key server-side so
  visitors need no key of their own; validates input, trims the Lighthouse
  payload to the four scores, and returns a compact JSON response.
- Transient-failure handling: retries PageSpeed 5xx responses up to 3× with
  backoff; fails fast on 4xx.
- CDN caching (`s-maxage=86400`, `stale-while-revalidate=604800`) per URL +
  strategy to protect the free API quota and keep scores consistent for all visitors.
- Best-effort per-IP in-memory rate limiter (40 requests/minute per warm instance).
- **Local dev server** (`server.mjs`) — zero-dependency static server that routes
  `/api/psi` through the real serverless handler and loads `.env` for the key.
- **Vercel config** (`vercel.json`) — 60s max duration for the PSI function.
- Documentation (`README.md`) covering key creation, deployment, and usage.

[Unreleased]: https://example.com/compare/HEAD
[1.3.0]: https://example.com/releases/tag/v1.3.0
[1.2.0]: https://example.com/releases/tag/v1.2.0
[1.1.0]: https://example.com/releases/tag/v1.1.0
[1.0.0]: https://example.com/releases/tag/v1.0.0
