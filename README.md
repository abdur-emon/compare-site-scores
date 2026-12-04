<div align="center">

<img src="docs/images/logo.svg" width="88" height="88" alt="Compare Site Scores logo" />

# Compare Site Scores

**Compare Google PageSpeed Insights scores for many sites at once, side by side on Mobile and Desktop.**

[![Live site](https://img.shields.io/badge/live-compare--site--scores.necessarythings.dev-059669)](https://compare-site-scores.necessarythings.dev)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Node.js 24 LTS](https://img.shields.io/badge/node-24%20LTS-339933?logo=node.js&logoColor=white)](.nvmrc)
[![Dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen)](package.json)

[**Open the app →**](https://compare-site-scores.necessarythings.dev) &nbsp;·&nbsp;
[Report a bug](https://github.com/abdur-emon/compare-site-scores/issues/new?template=bug_report.yml) &nbsp;·&nbsp;
[Request a feature](https://github.com/abdur-emon/compare-site-scores/issues/new?template=feature_request.yml)

<br />

<img src="docs/images/home.png" alt="Compare Site Scores home page: paste site URLs, one per line, and click Compare scores" width="900" />

</div>

---

## Why

[PageSpeed Insights](https://pagespeed.web.dev) tests **one URL at a time**. When you want
to see how your site stacks up against competitors, or check a batch of client sites,
you end up running each test separately and copying numbers into a spreadsheet.

**Compare Site Scores** takes a whole list of URLs, runs a fresh Lighthouse test for each
one on **Mobile and Desktop**, and shows the results in two side-by-side tables with the
best score in each column highlighted.

## Features

- **Bulk comparison:** paste as many site URLs as you like, one per line.
- **All four Lighthouse categories:** Performance, Accessibility, Best Practices, and SEO.
- **Mobile and Desktop:** both strategies run for every site.
- **At a glance:** color-coded scores (good / needs work / poor) and a ring around the best score in each column.
- **Always fresh:** every comparison runs a live test, so a re-test shows your improvements right away.
- **CSV export:** download all results for a spreadsheet or a report.
- **Report links work too:** paste a `pagespeed.web.dev` report link and the app works out the site URL (with a confirm step, because the link format is lossy).
- **No account, no API key for visitors:** the server holds the Google API key.
- **Tiny and dependency-free:** one HTML file, one Node.js server, zero npm packages, no build step.

## Screenshots

**Results.** Each site is tested on Mobile and Desktop. Scores are colored by Lighthouse's
thresholds, and a ring marks the best score in each column.

<img src="docs/images/results.png" alt="Results tables for wikipedia.org, developer.mozilla.org, web.dev and github.com on Mobile and Desktop, with color-coded scores and best-in-column highlights" width="800" />

**Report-link confirm step.** A `pagespeed.web.dev` report link turns dots, slashes and
colons into `-`, so when you paste one, the app shows its best guess at the URL and lets
you fix it before running.

<img src="docs/images/confirm-step.png" alt="Confirm step showing the URLs guessed from a PageSpeed report link, with editable fields" width="800" />

**Works on your phone.** The layout adapts to small screens, and the results tables
scroll sideways.

<p align="center">
  <img src="docs/images/mobile.png" alt="The app on a phone-sized screen" width="300" />
</p>

## How it works

```mermaid
flowchart LR
    A["Browser<br/>index.html"] -- "GET /api/psi (Mobile + Desktop)" --> B["Node.js server<br/>server.mjs + api/psi.js<br/>(holds the API key)"]
    B -- "runPagespeed v5" --> C["Google PageSpeed<br/>Insights API"]
    C -- "full Lighthouse report" --> B
    B -- "{ scores } only" --> A
```

1. You paste URLs and click **Compare scores**. The browser sends two requests per site
   (Mobile and Desktop) to the app's own `/api/psi` endpoint, **3 at a time**.
2. The server checks the input, applies a per-IP rate limit, and calls the
   [PageSpeed Insights API](https://developers.google.com/speed/docs/insights/v5/get-started)
   with its secret key. Visitors never see the key.
3. Google runs Lighthouse on the site, which usually takes **15–60 seconds**. The server
   keeps only the four category scores from the large report and returns them.
4. The tables fill in as each result arrives. If a run fails or takes too long, the browser
   waits about 10 seconds and **retries once**, which usually picks up the finished result
   from Google.

## Quick start

**You need:** [Node.js 24 LTS](https://nodejs.org) (the project pins `24.22.3`) and a free
[PageSpeed Insights API key](https://developers.google.com/speed/docs/insights/v5/get-started#APIKey).

```bash
git clone https://github.com/abdur-emon/compare-site-scores.git
cd compare-site-scores

nvm use                                  # optional: switches to the pinned Node version from .nvmrc
echo "PSI_API_KEY=your-key-here" > .env  # .env is git-ignored
npm run dev
```

Open **http://localhost:5050**. There's no `npm install`, because the project has no dependencies.

<details>
<summary><b>How to get a PageSpeed Insights API key (2 minutes, free, no billing)</b></summary>

1. Open the [PageSpeed Insights API page](https://console.cloud.google.com/apis/library/pagespeedonline.googleapis.com)
   in Google Cloud Console, select or create a project, and click **Enable**.
2. Go to **APIs & Services → Credentials → Create credentials → API key** and copy the key.
3. *(Recommended)* Edit the key and set **API restrictions → PageSpeed Insights API**.

The free quota is 25,000 requests per day. Each site in a comparison uses 2 (Mobile + Desktop).

</details>

## Configuration

Settings are environment variables. Put them in a `.env` file next to `server.mjs` or set
them in your host's environment. Variables already set in the environment take priority over `.env`.

| Variable | Default | Description |
|---|---|---|
| `PSI_API_KEY` | (required) | Google PageSpeed Insights API key. Without it, `/api/psi` returns HTTP 500. |
| `PORT` | `5050` | Port to listen on. |
| `HOST` | `127.0.0.1` | Address to listen on. Keep the default behind a reverse proxy on the same machine; use `0.0.0.0` in Docker or on platforms that route traffic into the process. |
| `TRUST_PROXY` | `0` | How many reverse proxies sit in front of the app (e.g. `1` behind nginx). Used to find each visitor's real IP for rate limiting. Leave `0` if visitors connect directly. |
| `PSI_TIMEOUT_MS` | `55000` | Maximum time for one PageSpeed request. Keep it below your proxy's timeout (nginx's default is 60s). |

## API

The app's backend is a small JSON API that you can also call directly.

### `GET /api/psi`

| Query parameter | Required | Values |
|---|---|---|
| `url` | yes | A full `http://` or `https://` URL |
| `strategy` | no | `mobile` (default) or `desktop` |

```bash
curl "http://localhost:5050/api/psi?url=https://example.com&strategy=mobile"
```

```json
{
  "url": "https://example.com",
  "strategy": "mobile",
  "finalUrl": "https://example.com/",
  "fetchTime": "2026-12-03T21:40:19.149Z",
  "scores": {
    "performance": 100,
    "accessibility": 96,
    "best-practices": 100,
    "seo": 80
  }
}
```

Scores are 0–100. A score is `null` if Lighthouse couldn't compute that category.
Errors return `{ "error": "message" }` with one of these status codes:

| Status | Meaning |
|---|---|
| `400` | Missing or invalid `url`, or `strategy` isn't `mobile`/`desktop` |
| `405` | Method other than `GET` |
| `429` | Rate limit reached: more than 40 requests per minute from one IP |
| `500` | The server has no `PSI_API_KEY` set |
| `502` | PageSpeed Insights kept failing (3 attempts), or couldn't be reached |
| `504` | PageSpeed Insights took longer than `PSI_TIMEOUT_MS` |
| other `4xx` | Passed through from PageSpeed Insights, e.g. `400` when Google can't load the page, `403` for an invalid API key, `429` when the key's daily quota is used up |

Responses are never cached (`Cache-Control: no-store`): every call runs a fresh test.

### `GET /healthz`

Returns `ok` with status `200`. Use it for uptime monitors and host health checks.

## Deployment

The app is a single Node.js process. It runs on any host that can run Node.js 24: a
VPS, a hosting control panel, a PaaS, or a container. The live site runs on
[xCloud](https://xcloud.host).

**→ [Deployment guide](docs/DEPLOYMENT.md)** covers xCloud step by step, other hosts,
custom domains and HTTPS, Caddy and nginx examples, and securing the API key.

## Project structure

```
.
├── index.html            # The whole frontend: HTML, CSS and vanilla JavaScript
├── server.mjs            # Node.js server: serves index.html, /api/psi and /healthz
├── api/
│   └── psi.js            # PageSpeed proxy: validation, rate limit, retries, trimmed scores
├── docs/
│   ├── DEPLOYMENT.md     # How to deploy (xCloud and other hosts)
│   └── images/           # Screenshots and logo used in this README
├── .github/              # Issue and pull request templates
├── .nvmrc                # Pinned Node.js version (24.22.3)
├── package.json          # Scripts and metadata (no dependencies)
├── package-lock.json     # Empty lockfile, so `npm ci` works on hosts that run it
├── CHANGELOG.md          # Release history
├── CONTRIBUTING.md       # How to contribute
├── SECURITY.md           # How to report a vulnerability
└── LICENSE               # MIT
```

The server only ever serves `index.html`, `/api/psi` and `/healthz`. Every other path,
including `.env`, the source files and `.git`, returns `404`.

## Good to know

- **Scores vary a little between runs.** Lighthouse runs in a real browser on Google's
  servers, so network and server conditions shift results by a few points, just like on
  pagespeed.web.dev.
- **Slow sites take time.** A single test can take up to a minute. The tables fill in as
  results arrive, so you don't wait for the slowest site.
- **Rate limit.** Each visitor can make 40 API requests per minute, which is about 20 sites
  per minute (each site uses 2). The limit is in memory and resets when the server restarts.
- **Report links are a best guess.** In a `pagespeed.web.dev/analysis/https-www-example-com/…`
  link, dots, slashes and colons have all become `-`, so the original URL can't always be
  recovered exactly. That's why the confirm step exists. Links with a `?url=` parameter are
  read exactly.
- **Not affiliated with Google.** This is an independent tool that uses the public
  PageSpeed Insights API. PageSpeed Insights and Lighthouse are Google products.

## FAQ

<details>
<summary><b>Do visitors need their own API key?</b></summary>

No. The server holds one key and makes the calls on the visitor's behalf.
</details>

<details>
<summary><b>Why don't my scores exactly match pagespeed.web.dev?</b></summary>

Both use the same API and Lighthouse, but each run is a separate test in a real browser, so
results naturally differ by a few points between runs. Run the comparison again to see the spread.
</details>

<details>
<summary><b>How many sites can I compare at once?</b></summary>

There's no hard cap on the list, but the per-visitor rate limit (40 requests per minute)
covers about 20 sites per minute. For self-hosted use, you can adjust the limit in `api/psi.js`.
</details>

<details>
<summary><b>Can I use the field data (Core Web Vitals from real users)?</b></summary>

Not yet. The app shows the four Lighthouse lab scores. Ideas and pull requests are welcome.
See [CONTRIBUTING.md](CONTRIBUTING.md).
</details>

## Contributing

Contributions are welcome: bug reports, ideas, and pull requests. Please read
[CONTRIBUTING.md](CONTRIBUTING.md) first. The project deliberately stays small and
dependency-free.

## Security

Please **don't** open a public issue for security problems. See [SECURITY.md](SECURITY.md)
for how to report them privately.

## License

[MIT](LICENSE) © 2026 [Abdur Rahman Emon](https://abduremon.com)
