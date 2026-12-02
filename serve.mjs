// Tiny static server for local development: node serve.mjs [port]
// (ES modules don't load from file://, so open the page over http.)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, relative, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname);
const port = Number(process.argv[2]) || 8080;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

// The same policy the page declares in its <meta> tag, plus the headers a
// meta tag cannot set. Mirror changes in firebase.json.
const security = {
  'Content-Security-Policy':
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; " +
    "font-src 'self' blob: data:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; " +
    "form-action 'none'; object-src 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD', ...security }).end();
    return;
  }
  // Work on the URL path (always "/"-separated) before touching the
  // filesystem; `resolve` then collapses any ".." so the root check holds.
  let urlPath;
  try {
    urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    res.writeHead(400, security).end('Bad request');
    return;
  }
  const file = resolve(root, `.${urlPath.endsWith('/') ? `${urlPath}index.html` : urlPath}`);
  // Refuse anything outside the root, and dotfiles (.git, .env…). Check the
  // resolved path: on Windows a "\" in the URL is a separator too.
  const outside = file !== root && !file.startsWith(root + sep);
  if (urlPath.includes('\0') || outside || relative(root, file).split(sep).some((p) => p.startsWith('.'))) {
    res.writeHead(403, security).end();
    return;
  }
  try {
    const body = await readFile(file);
    res
      .writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', ...security })
      .end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...security }).end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/`));
