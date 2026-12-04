# CLAUDE.md

Guidance for Claude Code (claude.ai/code) when working in this repository.

## What this is

**Compare Site Scores** — a small, open-source (MIT) web app that compares Google PageSpeed
Insights scores (Performance, Accessibility, Best Practices, SEO) for many sites
at once, on Mobile and Desktop. Live at
**https://compare-site-scores.necessarythings.dev**. Self-hosted as a single
Node.js process. **No build step, no runtime dependencies, no framework, no
Vercel.**

## Architecture

Three moving parts and one data flow:

```
Browser (index.html)
   │  GET /api/psi?url=<site>&strategy=mobile|desktop
   ▼
server.mjs  →  api/psi.js   ← holds the secret PSI_API_KEY
   │  calls Google runPagespeed v5, trims payload, Cache-Control: no-store
   ▼
Google PageSpeed Insights API
```

- **`index.html`** — the entire frontend (HTML + inline CSS + vanilla JS). Key
  functions: `reconstructFromLink()` (best-guess URL from a pagespeed.web.dev
  report link — lossy/ambiguous by design), `fetchPSI()`, `fetchPSIRetry()`
  (one retry after ~10s), `pool()` (max 3 concurrent requests), `renderTable()`,
  and CSV export.
- **`api/psi.js`** — the PageSpeed proxy, a plain Node `http` handler
  `handlePsi(req, res, clientIp)`. Validates `url` + `strategy`, rate-limits per
  IP, calls Google with all four categories, retries transient 5xx up to 3× with
  backoff (fails fast on 4xx) within a `PSI_TIMEOUT_MS` budget (default 55s, under nginx's 60s),
  trims the large Lighthouse response down to
  `{ url, strategy, finalUrl, fetchTime, scores }`, and returns it with
  `Cache-Control: no-store` — every request runs a **fresh** live test so
  re-tests reflect site improvements (like pagespeed.web.dev).
- **`server.mjs`** — the server for BOTH production and local dev. Zero
  dependencies; loads `.env` if present (real env vars win), then serves an
  **allowlist** of paths only: `/` and `/index.html`, `/api/psi`, `/healthz`.
  Everything else is 404 — never switch back to serving the project directory,
  or `.env` / `.git` become downloadable. Also sets basic security headers and
  derives the client IP for rate limiting (`TRUST_PROXY`).

## Commands

```bash
npm run dev        # local dev → http://localhost:5050
npm start          # production (same server)
```

There is no test suite, linter, or build. To verify a change, run the server
and exercise the flow (see below). Requires **Node.js 24.22.3** (24 LTS), pinned
exactly in `package.json` `engines` and `.nvmrc` — keep the two in sync.

**Version policy (owner's rule: stable, never just "latest").** Stay on an LTS
major that has been LTS for a while (not one that just entered LTS). Pin an exact
patch: the newest *security* release of that line once it has been out ~2+ weeks.
Don't move to a fresh feature/minor release just because it's newer. When a new
security release ships, bump the pin to it after that settling period (sooner
only if a fixed CVE is High/Critical and affects this app).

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

## Environment variables

| Var | Default | Notes |
|---|---|---|
| `PSI_API_KEY` | — | Required. Missing → `/api/psi` returns 500. |
| `PORT` | `5050` | |
| `HOST` | `127.0.0.1` | `0.0.0.0` for Docker/PaaS. |
| `TRUST_PROXY` | `0` | Number of reverse proxies in front; the client IP is the Nth X-Forwarded-For entry from the end. Never trust XFF when 0. |
| `PSI_TIMEOUT_MS` | `55000` | Must stay below the reverse proxy's read timeout (nginx default 60s). |

## Conventions & gotchas

- **Keep `package-lock.json` committed.** It lists no dependencies, but xCloud's default
  deploy script runs `npm ci`, which fails without a lockfile. After changing
  `package.json` (version, engines), regenerate it with `npm install --package-lock-only`.
- **Never hardcode or commit the API key.** It lives only in `.env` locally and
  in the host's environment in production. If a key is ever exposed, rotate it
  in the Google Cloud Console.
- **Port 5050 already in use?** An old dev server is likely still running. Kill
  it: `lsof -ti:5050 | xargs kill -9`.
- **`server.mjs` reads `.env` at startup only** — restart the server after
  editing the key. `api/psi.js` is imported dynamically *after* `.env` loads so
  its module-level settings see `.env` values; keep it that way.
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
- **The footer** (`<footer class="site-footer">`, `.sf-*` classes) is a full-width dark
  band that deliberately mirrors the footer **structure** of the sibling app
  calendariums.necessarythings.dev: about + Ask-AI chips │ quick-test form + score
  cards; 4 link columns; stats + 4-item checklist; credit pill + © line. Keep that
  structure when editing; content may differ. Its colors come from the `--night*` and
  `--accent-on-night*` tokens. The quick-test form adds a URL to the paste box and runs
  Compare. `#footerBtn` is locked by `setRunning()` like the other buttons. Bump the
  version in the © line along with `package.json`.
- The in-memory rate limiter in `api/psi.js` is best-effort per process (resets
  on restart). Since responses are `no-store` (no caching), this limiter is the
  **primary** quota safeguard. If asked to harden abuse protection, add a
  durable limiter (e.g. Redis) rather than tuning the in-memory one.
- Canonical URL / `og:url` in `index.html` point at the production domain —
  update them if the domain changes.

## Deployment

Production runs on **xCloud** (Node.js site: PM2 behind nginx, deployed via Git
from `main`, start command `npm start`), served at
`https://compare-site-scores.necessarythings.dev`. On xCloud: leave `HOST`
unset (nginx connects to `127.0.0.1`), set `PORT` to the Application Port and
`TRUST_PROXY=1`; keep `PSI_TIMEOUT_MS` under nginx's 60s. The graceful SIGTERM
handler in `server.mjs` supports xCloud Release mode — keep it. The app also
runs on any other Node host. Start with `npm start` and set
`PSI_API_KEY` in the host's environment. `.dev` is HSTS-preloaded, so HTTPS is
mandatory. Behind nginx, raise `proxy_read_timeout` (≥120s) and set
`TRUST_PROXY=1`. Full instructions are in `docs/DEPLOYMENT.md`.

## Public repo and docs

This is a public, MIT-licensed open-source repo (© Abdur Rahman Emon). Docs are
written for outside visitors and contributors, so keep them accurate and in sync:

| File | Holds |
|---|---|
| `README.md` | Landing page: what/why, features, screenshots, how it works, quick start, config, API, structure, FAQ |
| `docs/DEPLOYMENT.md` | All deployment detail (xCloud first, other hosts, domain/HTTPS, key hardening) |
| `readme.txt` | Plain-text mirror of README (kept on purpose — update it alongside README) |
| `CHANGELOG.md` | Keep a Changelog; add user-visible changes under `[Unreleased]` |
| `CONTRIBUTING.md`, `SECURITY.md`, `.github/` | Contributor guide, private vuln reporting, issue forms, PR template |

- Config, env vars, API status codes and the project tree appear in several of
  these files — when one changes, update every copy.
- `docs/images/*.png` are real screenshots (1280×820 home, results element,
  confirm-step element, 390×844 mobile), taken from a local run. Retake them
  when the UI changes visibly. `docs/images/logo.svg` mirrors the inline logo.
- Never commit `.env`, `.claude/settings.local.json` or `.playwright-mcp/`.
