===============================================================================
 Compare Site Scores
 Compare PageSpeed Insights scores for many sites at once, Mobile & Desktop.
 https://compare-site-scores.necessarythings.dev
===============================================================================

Version:      1.3.0
Requires:     Node.js 24.22.3 (24 LTS, pinned) and a free Google PageSpeed Insights API key
License:      Proprietary / internal (update as appropriate)
Author:       WPDeveloper


-------------------------------------------------------------------------------
 DESCRIPTION
-------------------------------------------------------------------------------

Compare Site Scores is a public web app. Paste your site URLs, one per line,
and compare Performance, Accessibility, Best Practices, and SEO scores for many
sites at once -- on both Mobile and Desktop, side by side. pagespeed.web.dev
tests one URL at a time; this runs a whole list. Results can be downloaded as
CSV.

Visitors need NO API key of their own. Your Google key stays on the server.
Every comparison runs a fresh live test, so re-testing a site after changes
immediately reflects any improvements.


-------------------------------------------------------------------------------
 PROJECT LAYOUT
-------------------------------------------------------------------------------

  index.html     Frontend (static, no build step, no framework).
  api/psi.js     PageSpeed proxy: holds the secret key, validates input,
                 rate-limits, and trims results. Runs a fresh test every time.
  server.mjs     Zero-dependency Node server (production and local dev).
                 Serves only index.html, /api/psi and /healthz.
  package.json   Metadata + "npm start" / "npm run dev". No dependencies.
                 Pins Node.js 24.22.3 exactly (engines "24.22.3").
  .nvmrc         Node version for nvm and hosts that read it (24.22.3).
  .env           Local API key (git-ignored -- never committed).
  README.md      Full setup, deployment, and usage guide (Markdown).
  CHANGELOG.md   Release history.


-------------------------------------------------------------------------------
 SETUP -- 1. GET A FREE GOOGLE PAGESPEED INSIGHTS API KEY (~2 min, no billing)
-------------------------------------------------------------------------------

  1. Enable the API:
     https://console.cloud.google.com/apis/library/pagespeedonline.googleapis.com
     (create or select any project) and click Enable.
  2. APIs & Services -> Credentials -> Create credentials -> API key.
  3. Copy the key (AIza...). Free tier: 25,000 requests/day, 240/min. No billing.
  4. (Recommended) Edit the key:
       API restrictions         -> "PageSpeed Insights API" only.
       Application restrictions -> IP addresses -> your server's public IP.


-------------------------------------------------------------------------------
 SETUP -- 2. DEPLOY (any host that runs Node.js)
-------------------------------------------------------------------------------

  Production host: xCloud. Add New Site -> Deploy via Git -> Node.js, serving
  mode "SSR (Node process)", start command "npm start", Node.js version 24,
  Application Port 5050. Environment file:
      PSI_API_KEY=AIza...
      PORT=5050
      TRUST_PROXY=1
  Leave HOST unset (xCloud's nginx connects to 127.0.0.1). Logs: Monitoring ->
  Logs -> PM2 Log. Full steps in README.md.

  Other hosts: upload the project to a VPS, Render, Railway, Fly.io, Docker,
  cPanel Node.js app, etc., set the environment variables, and start it with:

      npm start

  Environment variables:
    PSI_API_KEY      (required) Your Google key. Without it /api/psi returns 500.
    PORT             Port to listen on. Default 5050.
    HOST             Interface to bind. Default 127.0.0.1 (behind a reverse
                     proxy). Use 0.0.0.0 in Docker / PaaS.
    TRUST_PROXY      Number of reverse proxies in front (for the real client IP
                     in rate limiting). 1 behind nginx/Caddy, 2 behind
                     Cloudflare + nginx. Default 0.
    PSI_TIMEOUT_MS   Max time for one PageSpeed request. Default 55000 (must
                     stay below the proxy timeout; nginx default is 60s).

  Domain: point DNS for compare-site-scores.necessarythings.dev at the host
  and serve it over HTTPS. HTTPS is REQUIRED -- .dev domains are on the HSTS
  preload list, so browsers refuse plain HTTP.

  Behind nginx: set proxy_read_timeout to 120s (default 60s is too short for
  slow Lighthouse runs) and TRUST_PROXY=1. Caddy works out of the box:

      compare-site-scores.necessarythings.dev {
          reverse_proxy 127.0.0.1:5050
      }

  Keep it running with pm2 or systemd. GET /healthz returns "ok".


-------------------------------------------------------------------------------
 SETUP -- 3. USE IT
-------------------------------------------------------------------------------

  Paste site URLs (one per line) -> click "Compare scores".
  Fresh Lighthouse lab runs can take 20-60 seconds. Download results as CSV.


-------------------------------------------------------------------------------
 LOCAL DEVELOPMENT
-------------------------------------------------------------------------------

  1. Create a .env file in the project root containing:
         PSI_API_KEY=your_AIza_key_here
  2. Run:  npm run dev      (or: node server.mjs)
  3. Open: http://localhost:5050

  Note: opening index.html directly via file:// will NOT work, because
  /api/psi requires the server.


-------------------------------------------------------------------------------
 NOTES
-------------------------------------------------------------------------------

  * Fresh runs: every comparison triggers a live Lighthouse test (no caching),
    so scores can differ slightly between runs and always reflect the site's
    current state -- re-test after changes to see improvements.

  * Quota / abuse protection: the per-IP rate limit (40 requests/min, in
    memory, resets on restart) is the primary safeguard for the free quota
    (25k/day). For a high-traffic public site, add a durable rate limiter
    (e.g. Redis) and a Google Cloud quota alert on the key.

  * Report links are ambiguous: a link like
    .../analysis/https-gentle-farm-231751-1wp-site/... collapses dots and
    dashes into "-", so it cannot be reversed with certainty. The app makes a
    best guess and lets you edit the resolved URL.


-------------------------------------------------------------------------------
 CHANGELOG
-------------------------------------------------------------------------------

  = 1.3.0 =
  Renamed to "Compare Site Scores", new home at
  compare-site-scores.necessarythings.dev, and Vercel removed: the app is now
  a self-hosted Node server (server.mjs) that runs on any Node host. The
  server only exposes index.html, /api/psi and /healthz. Runtime upgraded to
  Node.js 24 LTS (Node 18/20 are end-of-life), using Node's built-in .env
  loader. New hero headline that leads with comparing many sites at once.

  = 1.2.0 =
  Renamed to "Site Score Compare" (from "SpeedMetrics"), input copy leads with
  site URLs, and a transparent auto-retry for slow PageSpeed runs.

  = 1.1.0 =
  Smart one-click compare (with a confirm step only for lossy report links),
  parsing of ?url= report links, fresh-run scoring (no cache, so improvements
  show on re-test), a redesigned landing page + Emerald theme + rocket logo,
  and hardened output handling (HTML-escaping + CSV-injection protection).

  = 1.0.0 =
  Initial release: multi-site PageSpeed comparison (Mobile + Desktop),
  serverless key-hiding proxy with retries and 24h CDN caching, CSV export,
  and a zero-dependency local dev server.

  See CHANGELOG.md for full details.
