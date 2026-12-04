// PageSpeed Insights proxy — keeps the Google API key on the server.
// GET /api/psi?url=<site>&strategy=mobile|desktop
// Returns a trimmed { url, strategy, finalUrl, fetchTime, scores } payload.
//
// A plain Node `http` handler, mounted by server.mjs as handlePsi(req, res, clientIp).

// Score keys as they appear in the response (lighthouseResult.categories) — must match
// CATS in index.html — mapped to the API's documented request enum values.
const CATEGORIES = {
  'performance': 'PERFORMANCE',
  'accessibility': 'ACCESSIBILITY',
  'best-practices': 'BEST_PRACTICES',
  'seo': 'SEO',
};

// Best-effort in-memory rate limiter (per process; resets on restart). Responses are
// `no-store` (every request runs a fresh test), so this is the primary quota safeguard.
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

// Max time for one request to Google (a Lighthouse run usually takes 15–60s).
// Must stay below the read timeout of the reverse proxy in front of the server —
// nginx (used by xCloud) defaults to 60s — so a slow run ends in a clean JSON 504
// that the browser auto-retries, not the proxy's HTML error page.
const BUDGET_MS = Number(process.env.PSI_TIMEOUT_MS) || 55_000;

function isValidHttpUrl(u) {
  try {
    const x = new URL(u);
    return x.protocol === 'http:' || x.protocol === 'https:';
  } catch {
    return false;
  }
}

function send(res, status, body) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    // Never cache: every request runs a fresh live test so re-tests reflect site
    // improvements immediately, like pagespeed.web.dev.
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify(body));
}

export default async function handlePsi(req, res, clientIp = 'unknown') {
  const q = new URL(req.url, 'http://localhost').searchParams;
  const url = (q.get('url') || '').trim();
  const strategy = q.get('strategy') || 'mobile';

  const key = process.env.PSI_API_KEY;
  if (!key) {
    return send(res, 500, { error: 'Server is missing PSI_API_KEY. Set it in the server environment (or .env) and restart.' });
  }
  if (!isValidHttpUrl(url)) {
    return send(res, 400, { error: 'Invalid or missing url parameter.' });
  }
  if (strategy !== 'mobile' && strategy !== 'desktop') {
    return send(res, 400, { error: 'strategy must be "mobile" or "desktop".' });
  }
  if (rateLimited(clientIp)) {
    return send(res, 429, { error: 'Too many requests — please slow down and try again in a minute.' });
  }

  const api = new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
  api.searchParams.set('url', url);
  api.searchParams.set('strategy', strategy.toUpperCase());
  Object.values(CATEGORIES).forEach((c) => api.searchParams.append('category', c));
  api.searchParams.set('key', key);

  const controller = new AbortController();
  const startedAt = Date.now();
  const timeout = setTimeout(() => controller.abort(), BUDGET_MS);
  try {
    // PageSpeed occasionally returns a transient 500 ("Something went wrong").
    // Up to 3 attempts with a short backoff before giving up.
    let r, data, lastErr;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt > 0) {
        // Don't start another attempt unless there's realistically time to finish it
        // within the budget.
        if (Date.now() - startedAt > BUDGET_MS - 20_000) break;
        await new Promise((done) => setTimeout(done, 1500 * attempt));
      }
      r = await fetch(api.toString(), { signal: controller.signal });
      // Google's front end can answer with an HTML error page during outages; treat a
      // body that isn't JSON as an empty result so the status check below decides
      // (a 5xx is retried) instead of failing on the parse.
      data = await r.json().catch((e) => {
        if (e.name === 'AbortError') throw e;
        return {};
      });
      const ok = r.ok && !data.error;
      if (ok) { lastErr = null; break; }
      lastErr = data.error?.message || `PageSpeed API returned HTTP ${r.status}`;
      // Only retry on transient server-side failures; fail fast on 4xx (bad url, quota, etc.)
      const transient = r.status >= 500 || /something went wrong|internal error|timeout/i.test(lastErr);
      if (!transient) break;
    }
    if (lastErr) {
      return send(res, r.status >= 400 && r.status < 500 ? r.status : 502, { error: lastErr });
    }

    const cats = data.lighthouseResult?.categories || {};
    const scores = {};
    Object.keys(CATEGORIES).forEach((c) => {
      const s = cats[c]?.score;
      scores[c] = s == null ? null : Math.round(s * 100);
    });

    return send(res, 200, {
      url,
      strategy,
      finalUrl: data.lighthouseResult?.finalUrl || url,
      fetchTime: data.lighthouseResult?.fetchTime || null,
      scores,
    });
  } catch (e) {
    if (e.name === 'AbortError') {
      return send(res, 504, { error: 'PageSpeed took too long to respond — please try again.' });
    }
    // Network-level failure reaching Google (DNS, connection reset, …).
    return send(res, 502, { error: 'Could not reach PageSpeed Insights — please try again.' });
  } finally {
    clearTimeout(timeout);
  }
}
