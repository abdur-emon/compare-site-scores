// Compare Site Scores — zero-dependency Node.js 24 LTS server, used in production AND local dev.
// Serves index.html and proxies /api/psi to Google PageSpeed Insights (api/psi.js).
//
// Env: PSI_API_KEY (required), PORT (5050), HOST (127.0.0.1), TRUST_PROXY (0),
//      PSI_TIMEOUT_MS (55000). See README.md → Deploy.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { loadEnvFile } from 'node:process';

const dir = import.meta.dirname;

// Load .env if present, using Node's built-in loader (stable since Node 24.10).
// Optional — variables already set in the real environment win.
try {
  loadEnvFile(path.join(dir, '.env'));
} catch (e) {
  if (e.code !== 'ENOENT') console.warn(`Warning: could not read .env — ${e.message}`);
}

// Imported after .env is loaded so api/psi.js sees its settings.
const { default: handlePsi } = await import('./api/psi.js');

const PORT = Number(process.env.PORT) || 5050;
const HOST = process.env.HOST || '127.0.0.1';
// Number of reverse proxies in front of this server (0 = clients connect directly).
// Used to find the real client IP for rate limiting: each proxy appends one entry to
// X-Forwarded-For, so the client is the Nth entry from the end. Anything before that
// was sent by the client and can be spoofed.
const TRUST_PROXY = Math.max(0, parseInt(process.env.TRUST_PROXY, 10) || 0);

// The ONLY files served publicly. Everything else — .env, .git, source, docs — is a 404.
const PUBLIC = { '/': 'index.html', '/index.html': 'index.html' };

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
};

function clientIp(req) {
  if (TRUST_PROXY > 0) {
    const xff = String(req.headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean);
    const ip = xff[xff.length - TRUST_PROXY];
    if (ip) return ip;
  }
  return req.socket.remoteAddress || 'unknown';
}

// Every request goes through route(); any error it throws is answered with a 500 here
// instead of escaping as an unhandled rejection, which would crash the whole process.
const server = http.createServer(async (req, res) => {
  try {
    await route(req, res);
  } catch (e) {
    console.error('Request failed:', e);
    if (!res.headersSent) {
      res.writeHead(500, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      res.end(JSON.stringify({ error: 'Internal server error' }));
    } else if (!res.writableEnded) res.end();
  }
});

async function route(req, res) {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);

  // A malformed request target (e.g. "GET //[") makes new URL() throw; answer 400.
  let pathname;
  try {
    ({ pathname } = new URL(req.url, 'http://localhost'));
  } catch {
    res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
    return res.end('Bad request');
  }

  if (pathname === '/api/psi') {
    if (req.method !== 'GET') { res.writeHead(405, { allow: 'GET' }); return res.end(); }
    return handlePsi(req, res, clientIp(req));
  }

  // Liveness check for hosts / uptime monitors.
  if (pathname === '/healthz') {
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
    return res.end('ok');
  }

  const file = PUBLIC[pathname];
  if (file && (req.method === 'GET' || req.method === 'HEAD')) {
    try {
      const body = fs.readFileSync(path.join(dir, file)); // read per request so edits show without a restart
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' });
      return res.end(req.method === 'HEAD' ? undefined : body);
    } catch {
      res.writeHead(500); return res.end('Server error');
    }
  }

  res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('Not found');
}

server.listen(PORT, HOST, () => {
  console.log(`Compare Site Scores → http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  if (!process.env.PSI_API_KEY) console.warn('Warning: PSI_API_KEY is not set — /api/psi will return HTTP 500.');
});

// Graceful shutdown. On a stop signal (xCloud Release mode switching releases, PM2,
// Ctrl+C) stop accepting new connections and let in-flight comparisons finish, but
// never hang: force-exit after 25s (xCloud gives the old release 30s). A second
// Ctrl+C exits immediately.
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 25_000).unref();
  });
}
