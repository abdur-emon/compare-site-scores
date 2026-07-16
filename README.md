# Site Score Compare

A public web app: paste PageSpeed Insights report links (or plain URLs) and compare
**Performance, Accessibility, Best Practices, and SEO** across multiple sites — on **Mobile and Desktop**.

Visitors need **no API key**. Your Google key lives server-side in a Vercel serverless
function. Every comparison runs a **fresh** live Lighthouse test, so re-testing a site
after changes immediately reflects any improvements (like pagespeed.web.dev).

```
index.html      → frontend (static)
api/psi.js       → serverless proxy that holds the secret key + runs fresh tests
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

Paste report links or URLs (one per line) → **Compare scores**. Download results as CSV.

Plain URLs compare immediately. If you paste a `pagespeed.web.dev` **report link**, the app
shows a quick confirm step first so you can fix its best-guess URL — because a link like
`…/analysis/https-gentle-farm-231751-1wp-site/…` collapses dots *and* dashes into `-` and
can't be reversed with certainty.

---

## Notes

- **Fresh runs:** every comparison runs a live Lighthouse test (`Cache-Control: no-store`),
  so scores can differ slightly between runs and always reflect the site's current state —
  re-test after changes to see improvements.
- **Quota / abuse protection:** with no caching, the per-IP rate limit in the function is
  the primary safeguard for the free quota (25k/day). For a high-traffic public site,
  add a durable rate limiter (e.g. Upstash Redis) and a Cloud Console quota alert on the key.
- **Local dev:** `npm i -g vercel && vercel dev` (set `PSI_API_KEY` locally first, e.g.
  `vercel env pull`), then open the printed localhost URL. Opening `index.html` directly
  via `file://` will **not** work because `/api/psi` needs the server.
