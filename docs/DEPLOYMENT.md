# Deployment guide

Compare Site Scores is one Node.js process (`npm start`) with no dependencies and no
build step. Anything that can run **Node.js 24** can host it.

- [Before you start](#before-you-start)
- [Deploy on xCloud](#deploy-on-xcloud) (what the live site uses)
- [Deploy on any other host](#deploy-on-any-other-host)
- [Custom domain and HTTPS](#custom-domain-and-https)
- [After deploying](#after-deploying)
- [Updating Node.js](#updating-nodejs)

---

## Before you start

You need:

1. **A PageSpeed Insights API key.** Create one in
   [Google Cloud Console](https://console.cloud.google.com/apis/library/pagespeedonline.googleapis.com):
   enable the API, then **APIs & Services → Credentials → Create credentials → API key**.
2. **Node.js 24 LTS** on the host. The project pins `24.22.3` in `.nvmrc` and
   `package.json` (`engines`). Any Node 24 release works.

### Environment variables

| Variable | Default | Description |
|---|---|---|
| `PSI_API_KEY` | (required) | Google PageSpeed Insights API key. |
| `PORT` | `5050` | Port to listen on. |
| `HOST` | `127.0.0.1` | Address to listen on. Use `0.0.0.0` only when the platform forwards traffic into the process from outside (Docker, most PaaS). |
| `TRUST_PROXY` | `0` | Number of reverse proxies in front of the app. The real visitor IP (for rate limiting) is read from `X-Forwarded-For` only when this is set. `1` behind nginx or Caddy; `2` behind Cloudflare plus nginx. |
| `PSI_TIMEOUT_MS` | `55000` | Max time for one PageSpeed request. Must be lower than your proxy's read timeout (nginx default: 60s). |

> [!IMPORTANT]
> Set `TRUST_PROXY` correctly when the app is behind a proxy. With `0` behind a proxy,
> every visitor appears to come from the proxy's IP, so the rate limit (40 requests per
> minute) is shared by **all** visitors. If it's set higher than the real number of
> proxies, visitors can fake their IP and bypass the limit.

---

## Deploy on xCloud

[xCloud](https://xcloud.host) runs Node.js sites with PM2 behind nginx and deploys from Git.

### 1. Create the site

Open your server in xCloud → **Add New Site** → **Deploy via Git**, and use:

| Setting | Value |
|---|---|
| Repository | `https://github.com/abdur-emon/compare-site-scores` (or your fork) |
| Branch | `main` |
| Application type | **Node.js** |
| Domain | Start with the free **staging domain**; add your own domain after testing |
| Serving mode | **SSR (Node process)** |
| Start command | `npm start` |
| Application port | `5050` (any free port; it must match `PORT` below) |
| Advance → Node.js version | **24** |
| Build & deploy script | Keep the default (`$XCLOUD_NPM ci`). It installs nothing and there's no build step. |

### 2. Add the environment file

In **Environment file (.env)**, one `KEY=value` per line, with no comments:

```
PSI_API_KEY=your-key-here
PORT=5050
TRUST_PROXY=1
```

- **Leave `HOST` unset.** xCloud's nginx connects to the app at `127.0.0.1`, which is the
  default. `0.0.0.0` would also expose the app on the server's IP and port.
- Use `TRUST_PROXY=2` if your domain is also proxied through Cloudflare (orange cloud).

### 3. Deploy and test

Click **Deploy** and open the staging domain. Check that:

- the page loads and a comparison of 2–3 sites works
- `https://<staging-domain>/healthz` returns `ok`
- `https://<staging-domain>/.env` returns `404`

If something is wrong, open **Monitoring → Logs → PM2 Log** for the app's output. A
`502 Bad Gateway` means nginx can't reach the app: check that **Application Port**
matches `PORT`.

If the deploy stops at `$XCLOUD_NPM ci` with npm's usage text, the repository is
missing `package-lock.json` (for example, an old fork). `npm ci` only runs when a
lockfile exists. Pull the latest `main`, or change the line to `$XCLOUD_NPM install`.

### 4. Optional: zero-downtime deploys

After the first successful deploy, turn on **Git → Release mode**. The app is ready for it:
it reads `PORT`/`HOST` from the environment, answers `/` with `200` for the health check,
and shuts down gracefully so comparisons already running can finish.

> [!NOTE]
> xCloud lets you choose the Node.js **major** version; it manages the exact patch. If the
> deploy log shows an `EBADENGINE` warning because the patch differs from the `24.22.3`
> pin, it's only a warning. The app runs on any Node 24 release.

---

## Deploy on any other host

On a VPS, PaaS (Render, Railway, Fly.io, …), cPanel's Node.js apps, or a container:

1. Put the project on the host (Git clone or upload). No `npm install` is needed.
2. Select **Node.js 24**. Many hosts read `.nvmrc` or `engines` automatically.
3. Set the [environment variables](#environment-variables).
4. Start it with **`npm start`**.

On PaaS and in containers, set `HOST=0.0.0.0` so the platform can reach the process, and
set `TRUST_PROXY=1` because the platform's router is a proxy.

### Behind your own reverse proxy

**Caddy** obtains and renews HTTPS certificates automatically:

```
compare-site-scores.example.com {
    reverse_proxy 127.0.0.1:5050
}
```

**nginx:** raise the read timeout (a slow Lighthouse run can exceed nginx's default 60s)
and pass the visitor IP:

```nginx
location / {
    proxy_pass http://127.0.0.1:5050;
    proxy_read_timeout 120s;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

With either one, set `TRUST_PROXY=1`.

### Keep it running

On your own server, use a process manager so the app restarts after crashes and reboots:

```bash
pm2 start server.mjs --name compare-site-scores
pm2 save
```

A systemd service works too. The app handles `SIGTERM` gracefully.

---

## Custom domain and HTTPS

1. At your DNS provider, add a record for your domain: an **A** record to your server's IP,
   or a **CNAME** to the hostname your platform gives you.
2. Turn on **HTTPS** (xCloud, most PaaS hosts and Caddy issue a free certificate).

> [!WARNING]
> Domains under `.dev` (like the live site's) **require HTTPS**: the whole `.dev` domain is
> on browsers' HSTS preload list, so browsers refuse to open it over plain HTTP.

If you host your own copy on a different domain, update the canonical URL and the `og:url`
tag at the top of `index.html`.

---

## After deploying

- **Protect the API key** in Google Cloud Console:
  - **API restrictions → PageSpeed Insights API** only.
  - **Application restrictions → IP addresses →** your server's public IP (if it's fixed).
- **Set a quota alert** on the key. Every comparison runs live tests, and the in-memory
  rate limit is the only abuse protection.
- **Monitor uptime** with any monitor pointed at `/healthz`.

---

## Updating Node.js

The project follows a "stable, not latest" policy: it stays on an LTS major that has been
LTS for a while and pins the newest **security** release of that line once it has been out
for a couple of weeks. To update, change the version in **both** `.nvmrc` and
`package.json` (`engines.node`), then redeploy.
