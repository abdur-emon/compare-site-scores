// Local dev server ONLY (Vercel uses api/psi.js directly in production).
// Serves index.html and routes /api/psi through the real serverless handler.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));

// tiny .env loader (no dependencies)
try {
  const env = fs.readFileSync(path.join(dir, '.env'), 'utf8');
  for (const line of env.split('\n')) {
    const m = line.match(/^\s*([\w.-]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch {}

const handler = (await import('./api/psi.js')).default;

const TYPES = { html:'text/html', js:'text/javascript', css:'text/css', json:'application/json', svg:'image/svg+xml' };

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');

  if (u.pathname === '/api/psi') {
    const shim = { query: Object.fromEntries(u.searchParams), headers: req.headers };
    const resShim = {
      _status: 200,
      status(c){ this._status = c; return this; },
      setHeader(k,v){ res.setHeader(k,v); return this; },
      json(obj){ res.writeHead(this._status, { 'content-type':'application/json' }); res.end(JSON.stringify(obj)); },
    };
    try { await handler(shim, resShim); }
    catch (e) { res.writeHead(500,{'content-type':'application/json'}); res.end(JSON.stringify({error:e.message})); }
    return;
  }

  let p = u.pathname === '/' ? '/index.html' : u.pathname;
  const file = path.join(dir, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
  try {
    const body = fs.readFileSync(file);
    res.writeHead(200, { 'content-type': TYPES[file.split('.').pop()] || 'text/plain' });
    res.end(body);
  } catch { res.writeHead(404); res.end('Not found'); }
});

const port = process.env.PORT || 5050;
server.listen(port, () => console.log('Site Score Compare (dev) → http://localhost:' + port));
