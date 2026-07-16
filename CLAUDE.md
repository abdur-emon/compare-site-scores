# CLAUDE.md

Guidance for Claude Code (claude.ai/code) when working in this repository.

## What this is

**Site Score Compare** — a small public web app that compares Google PageSpeed
Insights scores (Performance, Accessibility, Best Practices, SEO) across
multiple sites, on Mobile and Desktop. Deploys to Vercel as a static frontend
plus one serverless function. **No build step, no runtime dependencies, no
framework.**

## Architecture

Three moving parts and one data flow:

```
Browser (index.html)
   │  GET /api/psi?url=<site>&strategy=mobile|desktop
   ▼
Serverless proxy (api/psi.js)   ← holds the secret PSI_API_KEY
   │  calls Google runPagespeed v5, trims payload, sets CDN cache headers
   ▼
Google PageSpeed Insights API
```

- **`index.html`** — the entire frontend (HTML + inline CSS + vanilla JS). Key
  functions: `reconstructFromLink()` (best-guess URL from a pagespeed.web.dev
  report link — lossy/ambiguous by design), `fetchPSI()`, `pool()` (max 3
  concurrent requests), `renderTable()`, and CSV export.
- **`api/psi.js`** — the only backend. Validates `url` + `strategy`, rate-limits
  per IP, calls Google with all four categories, retries transient 5xx up to 3×
  with backoff (fails fast on 4xx), trims the large Lighthouse response down to
  `{ url, strategy, finalUrl, fetchTime, scores }`, and returns it with
  `Cache-Control: no-store` — every request runs a **fresh** live test so
  re-tests reflect site improvements (like pagespeed.web.dev).
- **`server.mjs`** — LOCAL DEV ONLY. Zero-dependency static server + `.env`
  loader that routes `/api/psi` through the real `api/psi.js` handler so dev
  mirrors production. Vercel does NOT use this file.
- **`vercel.json`** — sets `api/psi.js` maxDuration to 60s (Lighthouse is slow).

## Commands

```bash
npm run dev        # start local dev server → http://localhost:5050
node server.mjs    # same thing
```

There is no test suite, linter, or build. To verify a change, run the dev
server and exercise the flow (see below).

## Local dev setup

1. A `.env` file in the project root must contain the API key:
   ```
   PSI_API_KEY=AIza...
   ```
   `.env` is git-ignored — never commit it.
2. `npm run dev`, then open http://localhost:5050.
3. Quick API smoke test:
   ```bash
   curl "http://localhost:5050/api/psi?url=https://example.com&strategy=mobile"
   ```
   A healthy response returns a `scores` object. A real Lighthouse run can take
   15–60s.

Opening `index.html` via `file://` will NOT work — `/api/psi` needs the server.

## Conventions & gotchas

- **Never hardcode or commit the API key.** It lives only in `.env` locally and
  in Vercel's environment variables in production. If a key is ever exposed,
  rotate it in the Google Cloud Console.
- **Port 5050 already in use?** An old dev server is likely still running. Kill
  it: `lsof -ti:5050 | xargs kill -9`.
- **`server.mjs` reads `.env` at startup only** — restart the server after
  editing the key.
- The four score categories are defined in two places that must stay in sync:
  `CATEGORIES` in `api/psi.js` and `CATS` in `index.html`.
- Report-link → URL reconstruction is intentionally a best guess. The **Compare**
  button runs plain URLs immediately and only shows the editable confirm step when
  a report link is a lossy guess (`ambiguous`) or a line can't be read. Don't try
  to make reconstruction "exact" — the encoding is lossy.
- **Styling is token-driven.** Colors come from CSS custom properties on `:root`
  (`--accent`, `--bg`, `--txt`, `--muted`, `--line`, plus semantic `--good`/`--avg`
  /`--bad`). The theme is **Emerald** (`--accent:#059669`); change the tokens, not
  scattered hex values. The design is intentionally **flat** — `--shadow*` are
  `none` and there are no `box-shadow` drop shadows; keep it that way unless asked.
  Semantic score colors (good/avg/bad) are separate from the accent and shouldn't
  change with the theme.
- The in-memory rate limiter in `api/psi.js` is best-effort per warm instance
  (resets on cold start, not shared across instances). Since responses are
  `no-store` (no CDN cache), this limiter is now the **primary** quota safeguard.
  If asked to harden abuse protection, add a durable limiter (e.g. Upstash Redis)
  rather than tuning the in-memory one.

## Deployment

Deploys to Vercel. The essential production step people forget: set the
`PSI_API_KEY` environment variable in Vercel (Production + Preview +
Development) and redeploy — without it the live API returns HTTP 500. Full
instructions are in `README.md`.
