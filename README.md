# SpeedMetrics

A public web app: paste PageSpeed Insights report links (or plain URLs) and compare
**Performance, Accessibility, Best Practices, and SEO** across multiple sites — on **Mobile and Desktop**.

Visitors need **no API key**. Your Google key lives server-side in a Vercel serverless
function; results are cached at the CDN for 24h to protect the free quota.

```
index.html      → frontend (static)
api/psi.js       → serverless proxy that holds the secret key + caches results
vercel.json      → function config (60s max duration)
```

---

## 1. Get a free Google PageSpeed Insights API key (~2 min, no billing)

1. Enable the API: open
   <https://console.cloud.google.com/apis/library/pagespeedonline.googleapis.com>
   (create/select any project) and click **Enable**.
2. Go to **APIs & Services → Credentials → Create credentials → API key**.
3. Copy the key (`AIza...`). Free tier: **25,000 requests/day**, 240/min — no billing needed.
4. *(Recommended)* Click the key → **API restrictions** → restrict it to
   *PageSpeed Insights API* only.

---

## 2. Deploy to Vercel

### Option A — GitHub (easiest, auto-deploys on every push)

1. Push this folder to a GitHub repo.
2. Go to <https://vercel.com/new>, import the repo, click **Deploy**.
3. In the project → **Settings → Environment Variables**, add:
   - **Name:** `PSI_API_KEY`
   - **Value:** your `AIza...` key
   - Apply to **Production, Preview, Development**.
4. **Redeploy** (Deployments → ⋯ → Redeploy) so the key is picked up.

### Option B — Vercel CLI

```bash
npm i -g vercel
vercel                       # deploy (answer the prompts)
vercel env add PSI_API_KEY   # paste your key when asked; choose all environments
vercel --prod                # deploy to production with the key
```

Your site is live at `https://<your-project>.vercel.app`. Add a custom domain in
**Settings → Domains** if you like.

---

## 3. Use it

Paste report links or URLs (one per line) → **Resolve URLs** → check/fix the resolved
site URLs → **Compare scores**. Download results as CSV.

> **Why check the resolved URLs?** A report link like
> `…/analysis/https-gentle-farm-231751-1wp-site/…` collapses dots *and* dashes into `-`,
> so it can't be reversed with certainty. The app makes a best guess and lets you edit it.

---

## Notes

- **Fresh runs:** the app runs a live Lighthouse test, so scores can differ slightly from
  a saved report snapshot. Repeat comparisons of the same URL are served from the 24h cache.
- **Quota / abuse protection:** CDN caching (per URL + strategy) is the main safeguard,
  plus a lightweight per-IP rate limit in the function. For a high-traffic public site,
  consider adding a durable rate limiter (e.g. Upstash Redis) and/or a Cloud Console
  quota alert on the key.
- **Local dev:** `npm i -g vercel && vercel dev` (set `PSI_API_KEY` locally first, e.g.
  `vercel env pull`), then open the printed localhost URL. Opening `index.html` directly
  via `file://` will **not** work because `/api/psi` needs the server.
