===============================================================================
 Compare Site Scores
 Compare Google PageSpeed Insights scores for many sites at once,
 side by side on Mobile and Desktop.
===============================================================================

Live app:     https://compare-site-scores.necessarythings.dev
Source code:  https://github.com/abdur-emon/compare-site-scores
Version:      1.3.0
Requires:     Node.js 24 LTS (pinned: 24.22.3) and a free Google PageSpeed
              Insights API key
License:      MIT (see LICENSE)
Author:       Abdur Rahman Emon (https://abduremon.com)

This is the plain-text version of README.md. README.md has screenshots and
more detail.


-------------------------------------------------------------------------------
 WHAT IT DOES
-------------------------------------------------------------------------------

PageSpeed Insights tests one URL at a time. Compare Site Scores takes a whole
list of URLs, runs a fresh Lighthouse test for each one on Mobile and Desktop,
and shows the results in two side-by-side tables, with the best score in each
column highlighted.

  * Bulk comparison: paste as many site URLs as you like, one per line.
  * All four Lighthouse categories: Performance, Accessibility,
    Best Practices, SEO.
  * Mobile and Desktop for every site.
  * Color-coded scores: 90-100 good, 50-89 needs work, 0-49 poor.
  * Always fresh: every comparison runs a live test.
  * CSV export of all results.
  * Accepts pagespeed.web.dev report links too (with a confirm step).
  * Visitors need no account and no API key.
  * One HTML file + one Node.js server. Zero dependencies, no build step.


-------------------------------------------------------------------------------
 QUICK START (LOCAL)
-------------------------------------------------------------------------------

  git clone https://github.com/abdur-emon/compare-site-scores.git
  cd compare-site-scores
  nvm use                                    (optional: uses .nvmrc)
  echo "PSI_API_KEY=your-key-here" > .env    (.env is git-ignored)
  npm run dev

  Then open http://localhost:5050. No "npm install" is needed.

  Get an API key (free, no billing):
    1. https://console.cloud.google.com/apis/library/pagespeedonline.googleapis.com
       -> select or create a project -> Enable.
    2. APIs & Services -> Credentials -> Create credentials -> API key.
    3. (Recommended) Restrict the key to the "PageSpeed Insights API".
  Free quota: 25,000 requests/day. Each site in a comparison uses 2.


-------------------------------------------------------------------------------
 CONFIGURATION (environment variables or .env)
-------------------------------------------------------------------------------

  PSI_API_KEY      Required. Google PageSpeed Insights API key.
  PORT             Port to listen on. Default 5050.
  HOST             Address to listen on. Default 127.0.0.1. Use 0.0.0.0 only
                   in Docker / PaaS.
  TRUST_PROXY      Number of reverse proxies in front of the app, used to find
                   each visitor's real IP for rate limiting. 1 behind nginx or
                   Caddy, 2 behind Cloudflare + nginx. Default 0.
  PSI_TIMEOUT_MS   Max time for one PageSpeed request. Default 55000. Keep it
                   below the proxy timeout (nginx default: 60s).

  Variables already set in the environment take priority over .env.


-------------------------------------------------------------------------------
 API
-------------------------------------------------------------------------------

  GET /api/psi?url=<http(s) URL>&strategy=mobile|desktop

    Returns { url, strategy, finalUrl, fetchTime, scores } where scores has
    performance, accessibility, best-practices and seo (0-100, or null).
    Errors return { "error": "..." }:
      400 invalid url/strategy     405 method other than GET
      429 rate limit (40/min/IP)   500 PSI_API_KEY not set
      502 PageSpeed kept failing or couldn't be reached
      504 PageSpeed timed out
      other 4xx passed through from PageSpeed (e.g. 403 invalid key)

  GET /healthz  ->  "ok" (for uptime monitors and health checks)


-------------------------------------------------------------------------------
 DEPLOYMENT
-------------------------------------------------------------------------------

  Runs on any host that can run Node.js 24. Start command: npm start.
  Full guide: docs/DEPLOYMENT.md

  xCloud (the live site's host):
    Add New Site -> Deploy via Git -> Node.js, branch main
    Serving mode "SSR (Node process)", start command "npm start",
    Node.js version 24, Application Port 5050
    Environment file:
        PSI_API_KEY=your-key-here
        PORT=5050
        TRUST_PROXY=1
    Leave HOST unset (xCloud's nginx connects to 127.0.0.1).
    Logs: Monitoring -> Logs -> PM2 Log.

  Domain: .dev domains require HTTPS (browsers refuse plain HTTP).


-------------------------------------------------------------------------------
 PROJECT LAYOUT
-------------------------------------------------------------------------------

  index.html          The whole frontend (HTML, CSS, vanilla JavaScript).
  server.mjs          Node.js server: serves index.html, /api/psi, /healthz.
  api/psi.js          PageSpeed proxy: validation, rate limit, retries, scores.
  docs/DEPLOYMENT.md  Deployment guide.
  docs/images/        Screenshots and logo used in README.md.
  .github/            Issue and pull request templates.
  .nvmrc              Pinned Node.js version (24.22.3).
  package.json        Scripts and metadata. No dependencies.
  package-lock.json   Empty lockfile, so "npm ci" works on hosts that run it.
  CHANGELOG.md        Release history.
  CONTRIBUTING.md     How to contribute.
  SECURITY.md         How to report a vulnerability privately.
  LICENSE             MIT.

  The server only serves index.html, /api/psi and /healthz. Every other path
  (including .env, source files and .git) returns 404.


-------------------------------------------------------------------------------
 GOOD TO KNOW
-------------------------------------------------------------------------------

  * Scores vary a little between runs, just like on pagespeed.web.dev.
  * A single test can take up to a minute. Tables fill in as results arrive.
  * Rate limit: 40 API requests per minute per visitor (about 20 sites).
  * Report links are a best guess: in a link like
    pagespeed.web.dev/analysis/https-www-example-com/..., dots, slashes and
    colons have all become "-". The app shows its guess so you can fix it.
  * Not affiliated with Google. PageSpeed Insights and Lighthouse are Google
    products; this tool uses the public PageSpeed Insights API.


-------------------------------------------------------------------------------
 CONTRIBUTING, SECURITY, LICENSE
-------------------------------------------------------------------------------

  Contributions are welcome. See CONTRIBUTING.md.
  Report security problems privately. See SECURITY.md (no public issues).
  MIT License, (c) 2026 Abdur Rahman Emon. See LICENSE.


-------------------------------------------------------------------------------
 CHANGELOG (summary; full history in CHANGELOG.md)
-------------------------------------------------------------------------------

  = 1.3.0 = (2026-12-04)
  Open-source release. Renamed to "Compare Site Scores" with a new home at
  compare-site-scores.necessarythings.dev. Vercel removed: the app is a
  self-hosted Node.js server that only exposes index.html, /api/psi and
  /healthz. Runtime pinned to Node.js 24.22.3 (24 LTS). New README,
  deployment guide, MIT license, contributing and security policies.

  = 1.2.0 = (2026-07-16)
  Renamed to "Site Score Compare" (from "SpeedMetrics"); input copy leads
  with site URLs.

  = 1.1.0 = (2026-07-06)
  One-click compare (with a confirm step only for lossy report links),
  ?url= report links, fresh-run scoring, a redesigned landing page with the
  Emerald theme and rocket logo, an automatic retry for slow runs, and
  HTML-escaping + CSV-injection protection.

  = 1.0.0 = (2026-07-05)
  Initial release: multi-site PageSpeed comparison (Mobile + Desktop),
  key-hiding API proxy with retries, CSV export, local dev server.
