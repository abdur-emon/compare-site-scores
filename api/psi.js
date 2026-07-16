// Serverless function (Vercel) — proxies PageSpeed Insights so the API key stays secret.
// GET /api/psi?url=<site>&strategy=mobile|desktop
// Returns a trimmed { url, strategy, finalUrl, fetchTime, scores } payload.

const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo'];

// Best-effort in-memory rate limiter (per warm instance). CDN caching below is the
// primary quota protection; this just blunts bursts from a single hot instance.
const hits = new Map();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 40;
function rateLimited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) hits.clear(); // crude memory cap
  return arr.length > MAX_PER_WINDOW;
}

function isValidHttpUrl(u) {
  try {
    const x = new URL(u);
    return x.protocol === 'http:' || x.protocol === 'https:';
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  const url = (req.query.url || '').toString().trim();
  const strategy = (req.query.strategy || 'mobile').toString();

  const key = process.env.PSI_API_KEY;
  if (!key) {
    return res.status(500).json({ error: 'Server is missing PSI_API_KEY. Set it in Vercel → Settings → Environment Variables.' });
  }
  if (!isValidHttpUrl(url)) {
    return res.status(400).json({ error: 'Invalid or missing url parameter.' });
  }
  if (strategy !== 'mobile' && strategy !== 'desktop') {
    return res.status(400).json({ error: 'strategy must be "mobile" or "desktop".' });
  }

  const ip = (req.headers['x-forwarded-for'] || '').toString().split(',')[0].trim() || 'unknown';
  if (rateLimited(ip)) {
    return res.status(429).json({ error: 'Too many requests — please slow down and try again in a minute.' });
  }

  const api = new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
  api.searchParams.set('url', url);
  api.searchParams.set('strategy', strategy);
  CATEGORIES.forEach((c) => api.searchParams.append('category', c));
  api.searchParams.set('key', key);

  const controller = new AbortController();
  const BUDGET_MS = 58_000;             // stay just under the 60s Vercel function limit
  const startedAt = Date.now();
  const timeout = setTimeout(() => controller.abort(), BUDGET_MS);
  try {
    // PageSpeed occasionally returns a transient 500 ("Something went wrong").
    // Retry up to 2 times with a short backoff before giving up.
    let r, data, lastErr;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt > 0) {
        // Don't start another attempt unless there's realistically time to finish it,
        // so an internal retry never pushes us past the function's hard time limit.
        if (Date.now() - startedAt > BUDGET_MS - 20_000) break;
        await new Promise((res) => setTimeout(res, 1500 * attempt));
      }
      r = await fetch(api.toString(), { signal: controller.signal });
      data = await r.json();
      const ok = r.ok && !data.error;
      if (ok) { lastErr = null; break; }
      lastErr = data.error?.message || `PageSpeed API returned HTTP ${r.status}`;
      // Only retry on transient server-side failures; fail fast on 4xx (bad url, quota, etc.)
      const transient = r.status >= 500 || /something went wrong|internal error|timeout/i.test(lastErr);
      if (!transient) break;
    }
    if (lastErr) {
      return res.status(r.status >= 400 && r.status < 500 ? r.status : 502).json({ error: lastErr });
    }

    const cats = data.lighthouseResult?.categories || {};
    const scores = {};
    CATEGORIES.forEach((c) => {
      const s = cats[c]?.score;
      scores[c] = s == null ? null : Math.round(s * 100);
    });

    // Run fresh every time (no CDN cache) so a re-test always reflects the site's
    // current state — this is what lets users see improvements immediately, like
    // pagespeed.web.dev. Quota is protected by the per-IP rate limiter instead.
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      url,
      strategy,
      finalUrl: data.lighthouseResult?.finalUrl || url,
      fetchTime: data.lighthouseResult?.fetchTime || null,
      scores,
    });
  } catch (e) {
    const timedOut = e.name === 'AbortError';
    return res.status(504).json({
      error: timedOut ? 'PageSpeed took too long to respond — please try again.' : `Upstream fetch failed: ${e.message}`,
    });
  } finally {
    clearTimeout(timeout);
  }
}
