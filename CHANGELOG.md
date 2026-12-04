# Changelog

All notable changes to **Compare Site Scores** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed
- The GitHub repository is renamed to **compare-site-scores** (from `site-score-compare`),
  matching the app's name. Links in the app and docs point to the new URL. Old URLs
  redirect, but update any local clone with:
  `git remote set-url origin https://github.com/abdur-emon/compare-site-scores.git`

### Fixed
- Deploys on hosts that install with `npm ci` (including xCloud's default deploy
  script) failed, because `npm ci` requires a `package-lock.json`. The repository now
  includes one. It lists no dependencies, so nothing is downloaded.

### Planned
- Durable rate limiting (e.g. Redis) to replace the best-effort in-memory
  limiter for high-traffic public use.

## [1.3.0] - 2026-12-04

The open-source release: a new name and home, self-hosting instead of Vercel, a pinned
Node.js 24 LTS runtime, and everything needed for a public repository.

### Added
- **New home:** [compare-site-scores.necessarythings.dev](https://compare-site-scores.necessarythings.dev)
  (canonical URL, `og:url`, `og:site_name`, and `homepage` in `package.json`).
- **Open-source project files:** MIT `LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`,
  issue forms (bug report, feature request), a pull request template, and `.editorconfig`.
- **New README** with screenshots, features, how it works, API reference and FAQ, and a
  separate [deployment guide](docs/DEPLOYMENT.md) (xCloud and other hosts).
- **GitHub link** in the site's nav bar.
- **New footer**, matching the layout of the other necessarythings.dev apps:
  - "Ask AI about Compare Site Scores" links (ChatGPT, Claude, Grok, Perplexity).
  - A one-click quick test that adds a site to the list and runs it.
  - The score bands.
  - Link columns: Explore, Learn, Open source, and the 4 Lighthouse categories.
  - Project highlights, and the author credit.
- `npm start` script and a `GET /healthz` endpoint for hosts and uptime monitors.
- Server settings: `HOST`, `PORT`, `TRUST_PROXY` and `PSI_TIMEOUT_MS`.
- **Graceful shutdown** on `SIGTERM`/`SIGINT`: comparisons already running finish before
  the process exits (forced exit after 25s). Needed for xCloud's zero-downtime Release mode.
- Basic security headers on every response (`X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`).
- `.nvmrc` so nvm and hosts that read it use the pinned Node.js version.

### Changed
- **Renamed the app to "Compare Site Scores"** (from "Site Score Compare") across the UI,
  the CSV export filename (`compare-site-scores.csv`), the package name and the docs. The
  nav tagline is now "Bulk PageSpeed Comparison".
- **New hero headline:** "Want to compare a bulk amount of site scores, all at once?" It
  now wraps onto balanced lines (two on desktop) instead of being forced onto one line.
- **Runtime is Node.js 24 LTS "Krypton", pinned to exactly 24.22.3** (`engines.node`,
  `.nvmrc`). 24.22.3 is the newest 24.x security release (18 CVE fixes, 9 rated High)
  and has had weeks of real-world use. The newer 24.23.0 is a feature-only release from
  4 days earlier and is deliberately not used. Node 24 is supported until 2028-04-30.
  The previous `>=18` allowed Node 18 and 20, which are both end-of-life.
- `api/psi.js` is now a plain Node.js `http` handler instead of a Vercel function. The
  PageSpeed time budget defaults to 55s (below nginx's 60s proxy timeout) and can be
  changed with `PSI_TIMEOUT_MS`.
- The rate limiter takes the visitor's IP from the connection, and reads
  `X-Forwarded-For` only when `TRUST_PROXY` says how many proxies to trust, so the IP
  can't be faked by visitors connecting directly.
- `.env` is loaded with Node's built-in `process.loadEnvFile()` (stable since 24.10)
  instead of a hand-written parser. Variables already in the environment still take
  priority, and quoted values and `#` comments are now parsed correctly.
- `import.meta.dirname` (stable since 24.0) replaces the `fileURLToPath` workaround.
- PageSpeed requests send the API's documented values (`PERFORMANCE`, `ACCESSIBILITY`,
  `BEST_PRACTICES`, `SEO`; `MOBILE`/`DESKTOP`). PageSpeed Insights API v5 is current, and
  none of its deprecated parts (the PWA category, `emulatedFormFactor`) are used.
- On narrow screens, the nav buttons move to their own row instead of squeezing the logo.
- The author link now points to [abduremon.com](https://abduremon.com/) (footer, `package.json`, README).

### Removed
- **Vercel.** Deleted `vercel.json` and the `.vercel` ignore entry. The app no longer
  depends on any platform: `server.mjs` is the production server and runs on any Node.js
  host.

### Fixed
- A malformed request path (for example `GET //[`) no longer crashes the server. It now
  gets a `400`, and any unexpected error in a request is answered with a `500` instead
  of stopping the process.
- When Google answers with an HTML error page instead of JSON, the request is retried
  like any other temporary failure, and the error message is clear. A network failure
  reaching Google is reported as `502`, separate from a timeout (`504`).
- Errors that retrying can't fix (`4xx`, such as a page Google can't load) are shown
  right away instead of after a 10-second automatic retry.
- Duplicate URLs (ignoring letter case) are tested only once, and the status line says
  how many were removed.
- While a comparison is running, the Compare, Run, Clear and Download CSV buttons are
  disabled, so a half-finished run can't be cleared, restarted or exported.
- On phones, the results table shows two or three score columns instead of one, and
  long host names break at the dots instead of mid-word.
- On short landscape screens (phones turned sideways), the paste box now fits on the
  first screen.
- Accessibility: the paste box and the confirm step's URL fields have proper labels,
  and the remove buttons say what they do.

### Security
- The server serves an explicit allowlist (`/`, `/index.html`, `/api/psi`, `/healthz`)
  and listens on `127.0.0.1` by default. Previously the dev server served every file in
  the project folder, including `.env` (with the API key) and `.git/`, to the whole
  local network.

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

[Unreleased]: https://github.com/abdur-emon/compare-site-scores/commits/main
[1.3.0]: https://github.com/abdur-emon/compare-site-scores/pull/2
[1.2.0]: https://github.com/abdur-emon/compare-site-scores/tree/a2ed3a9
[1.1.0]: https://github.com/abdur-emon/compare-site-scores/tree/55b5b7d
[1.0.0]: https://github.com/abdur-emon/compare-site-scores/tree/d0d8e4a
