# Compare Site Scores

**Live:** <https://compare-site-scores.necessarythings.dev>

Compare Google PageSpeed Insights scores (**Performance, Accessibility, Best Practices,
SEO**) for **many sites at once**, on **Mobile and Desktop**, side by side.
pagespeed.web.dev tests one URL at a time. This app runs a whole list and highlights
the best score in each column.

Visitors need **no API key**. Your Google key stays on the server. Every comparison
runs a **fresh** live Lighthouse test, so re-testing a site after changes shows the
improvement immediately.

```
index.html   → the whole frontend (static HTML + CSS + vanilla JS)
api/psi.js   → PageSpeed proxy: holds the key, validates, rate-limits, trims results
server.mjs   → zero-dependency Node server that serves both (production and local dev)
```

No build step, no framework, no `npm install`. The only requirement is **Node.js 24 LTS**
(pinned to 24.22.3; it uses the built-in `fetch`).

---

## 1. Get a free Google PageSpeed Insights API key (~2 min, no billing)

1. Enable the API: open
   <https://console.cloud.google.com/apis/library/pagespeedonline.googleapis.com>
   (create/select any project) and click **Enable**.
2. Go to **APIs & Services → Credentials → Create credentials → API key**.
3. Copy the key (`AIza...`). Free tier: **25,000 requests/day**, 240/min, no billing needed.
4. *(Recommended)* Click the key and set:
   - **API restrictions** → *PageSpeed Insights API* only.
   - **Application restrictions** → *IP addresses* → your server's public IP. The key is
     only ever used by your server, so HTTP-referrer restrictions don't apply here.

---

## 2. Run locally

```bash
echo "PSI_API_KEY=AIza..." > .env   # git-ignored, never commit it
npm run dev                         # → http://localhost:5050
```

Quick API check (a real Lighthouse run takes 15–60s):

```bash
curl "http://localhost:5050/api/psi?url=https://example.com&strategy=mobile"
```

Opening `index.html` directly via `file://` will **not** work, because `/api/psi`
needs the server.

---

## 3. Deploy to https://compare-site-scores.necessarythings.dev

### Production host: xCloud

The live site runs on [xCloud](https://xcloud.host) as a Node.js site (PM2 behind
nginx). In xCloud: open the server → **Add New Site** → **Deploy via Git**.

| Setting | Value |
|---|---|
| Repository / branch | this repo, `main` |
| App type | **Node.js** |
| Domain | Start with the free **Staging domain** to test, then the live domain `compare-site-scores.necessarythings.dev` |
| Serving mode | **SSR (Node process)** |
| Start command | `npm start` |
| Application port | `5050` (any free port; must match `PORT` below) |
| Advance → Node.js version | **24** |
| Build & deploy script | Leave the default install line; there is no build step (no dependencies) |

**Environment file (.env)** (one `KEY=value` per line, no comments):

```
PSI_API_KEY=AIza...
PORT=5050
TRUST_PROXY=1
```

- Leave `HOST` unset. The app's default `127.0.0.1` is exactly where xCloud's nginx
  connects. Don't use `0.0.0.0` here.
- `TRUST_PROXY=1` lets the rate limiter see each visitor's real IP behind xCloud's
  nginx. Without it, every visitor shares one IP (`127.0.0.1`), so the 40-requests/min
  limit applies to all visitors combined. Use `2` if the domain is also proxied
  through Cloudflare (orange cloud).
- `PSI_TIMEOUT_MS` can stay at its default (55s), which is under nginx's 60s timeout.

After the first successful deploy you can turn on **Git → Release mode** for
zero-downtime deploys. The app reads `PORT`/`HOST` from the environment, answers
`/` with 200 for the health check, and shuts down gracefully, so it is ready for it.

xCloud lets you choose the Node.js **major** version (24) for the server; the
exact patch is managed by xCloud. If the deploy log prints an `EBADENGINE` warning
because it differs from the `24.22.3` pin, that's only a warning: the app runs on
any Node 24.

App output and crashes are in **Monitoring → Logs → PM2 Log**. A `502` means nginx
can't reach the app: check that log and that **Application Port** matches `PORT`.

### Any other Node.js host

Any host that can run a Node.js process works (a VPS, Render, Railway, Fly.io, Docker,
cPanel's Node.js apps, …). Upload the project and start it with:

```bash
npm start
```

Use **Node.js 24.22.3** (24 LTS). The version is pinned exactly in `package.json`
(`engines`) and `.nvmrc`, and most hosts read one of them and install it
automatically. If yours only lets you pick a major version, choose Node 24.

The pin is intentionally not "latest". It is the newest Node 24 **security** release
and has had weeks of real-world use. Bump it (in both files) when a newer 24.x
security release has been out for a couple of weeks.

### Environment variables

| Variable         | Default     | Purpose |
|------------------|-------------|---------|
| `PSI_API_KEY`    | (required)  | Your Google key. Without it `/api/psi` returns HTTP 500. |
| `PORT`           | `5050`      | Port to listen on. Most platforms set this for you. |
| `HOST`           | `127.0.0.1` | Interface to bind. Keep the default behind a reverse proxy on the same machine; use `0.0.0.0` in Docker / PaaS where the platform forwards traffic into your process. |
| `TRUST_PROXY`    | `0`         | Number of reverse proxies in front of the server, used to find the real client IP for rate limiting. `1` behind nginx/Caddy, `2` behind Cloudflare + nginx. Leave `0` if clients connect directly (otherwise they could spoof their IP). |
| `PSI_TIMEOUT_MS` | `55000`     | Max time for one PageSpeed request. Must stay below your proxy's read timeout (nginx default: 60s). |

Set these in your host's environment settings, or put them in a `.env` file next to
`server.mjs`. Real environment variables take priority over `.env`.

### Domain and HTTPS

1. Point DNS for `compare-site-scores.necessarythings.dev` at your host (an `A`
   record to the server IP, or a `CNAME` to the platform's hostname).
2. Serve it over **HTTPS**. This is required: every `.dev` domain is on the browsers'
   HSTS preload list, so the site will not open over plain HTTP at all. PaaS hosts
   issue the certificate for you. On your own server, Caddy does it automatically:

   ```
   compare-site-scores.necessarythings.dev {
       reverse_proxy 127.0.0.1:5050
   }
   ```

   With nginx, raise the proxy timeout (the default 60s is shorter than a slow
   Lighthouse run) and pass the client IP:

   ```nginx
   location / {
       proxy_pass http://127.0.0.1:5050;
       proxy_read_timeout 120s;
       proxy_set_header Host $host;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
   }
   ```

   Then set `TRUST_PROXY=1`.

### Keep it running

On your own server, run it under a process manager so it restarts on crashes and
reboots, e.g. `pm2 start server.mjs --name compare-site-scores && pm2 save`, or a
systemd service. `GET /healthz` returns `ok` for uptime checks.

---

## Use it

Paste site URLs, one per line → **Compare scores**. Download the results as CSV.

Plain URLs compare immediately. If you paste a `pagespeed.web.dev` **report link**, the
app shows a quick confirm step first so you can fix its best-guess URL. A link like
`…/analysis/https-gentle-farm-231751-1wp-site/…` collapses dots *and* dashes into `-`,
so it can't be reversed with certainty.

---

## Notes

- **Only `index.html`, `/api/psi` and `/healthz` are served.** Every other path,
  including `.env`, `.git` and the source files, returns 404.
- **Fresh runs:** every comparison runs a live Lighthouse test (`Cache-Control: no-store`),
  so scores can differ slightly between runs and always reflect the site's current state.
- **Quota / abuse protection:** the per-IP rate limit (40 requests/min) in `api/psi.js`
  is the primary safeguard for the free quota (25k/day). It is in-memory and resets on
  restart. For a high-traffic public site, add a durable limiter (e.g. Redis) and a
  Google Cloud quota alert on the key.
