===============================================================================
 SpeedMetrics
 Compare PageSpeed Insights scores across multiple sites, Mobile & Desktop.
===============================================================================

Version:      1.1.0
Requires:     A free Google PageSpeed Insights API key + a Vercel account
License:      Proprietary / internal (update as appropriate)
Author:       WPDeveloper


-------------------------------------------------------------------------------
 DESCRIPTION
-------------------------------------------------------------------------------

SpeedMetrics is a public web app. Paste PageSpeed Insights report links (or
plain site URLs), one per line, and compare Performance, Accessibility, Best
Practices, and SEO scores across multiple sites -- on both Mobile and Desktop,
side by side. Results can be downloaded as CSV.

Visitors need NO API key of their own. Your Google key lives server-side in a
Vercel serverless function. Every comparison runs a fresh live test, so
re-testing a site after changes immediately reflects any improvements.


-------------------------------------------------------------------------------
 PROJECT LAYOUT
-------------------------------------------------------------------------------

  index.html     Frontend (static, no build step, no framework).
  api/psi.js     Serverless proxy that holds the secret API key + caches results.
  server.mjs     Local dev server only (routes /api/psi to the real handler).
  vercel.json    Function config (60s max duration for the PSI function).
  package.json   Metadata + "npm run dev" script. No runtime dependencies.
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
  4. (Recommended) Edit the key -> API restrictions -> restrict it to the
     "PageSpeed Insights API" only, then Save.


-------------------------------------------------------------------------------
 SETUP -- 2. DEPLOY TO VERCEL
-------------------------------------------------------------------------------

  Option A -- GitHub (auto-deploys on every push)
    1. Push this folder to a GitHub repo.
    2. Go to https://vercel.com/new, import the repo, click Deploy.
    3. Project -> Settings -> Environment Variables, add:
         Name:  PSI_API_KEY
         Value: your AIza... key
       Apply to Production, Preview, and Development.
    4. Redeploy so the key is picked up.

  Option B -- Vercel CLI
    npm i -g vercel
    vercel                     # deploy (answer the prompts)
    vercel env add PSI_API_KEY # paste your key; choose all environments
    vercel --prod              # deploy to production with the key

  IMPORTANT: Without PSI_API_KEY set on Vercel, the live API returns HTTP 500.


-------------------------------------------------------------------------------
 SETUP -- 3. USE IT
-------------------------------------------------------------------------------

  Paste report links or site URLs (one per line) -> click "Compare scores".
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

  * Quota / abuse protection: with no caching, the per-IP rate limit in the
    function is the primary safeguard for the free quota (25k/day). For a
    high-traffic public site, add a durable rate limiter (e.g. Upstash Redis)
    and a Google Cloud quota alert on the key.

  * Report links are ambiguous: a link like
    .../analysis/https-gentle-farm-231751-1wp-site/... collapses dots and
    dashes into "-", so it cannot be reversed with certainty. The app makes a
    best guess and lets you edit the resolved URL.


-------------------------------------------------------------------------------
 CHANGELOG
-------------------------------------------------------------------------------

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
