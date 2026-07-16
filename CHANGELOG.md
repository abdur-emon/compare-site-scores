# Changelog

All notable changes to **Site Score Compare** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Planned
- Durable, cross-instance rate limiting (e.g. Upstash Redis) to replace the
  best-effort in-memory limiter for high-traffic public use.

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
[1.2.0]: https://example.com/releases/tag/v1.2.0
[1.1.0]: https://example.com/releases/tag/v1.1.0
[1.0.0]: https://example.com/releases/tag/v1.0.0
