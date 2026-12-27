// Zero-dependency static dev server (Node >=20).
// Serves the repo root on http://127.0.0.1:8765 (override with PORT env).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const ROOT = process.cwd();
const PORT = Number(process.env.PORT || 8765);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp'
};

createServer(async (req, res) => {
  try {
    const parsed = new URL(req.url, 'http://127.0.0.1');
    if (parsed.pathname === '/s') {
      // Local stand-in for the Vercel share unfurler (api/share.js)
      const back = new URLSearchParams({
        lat: parsed.searchParams.get('lat') || '',
        lon: parsed.searchParams.get('lon') || '',
        name: parsed.searchParams.get('name') || ''
      });
      res.writeHead(302, { Location: `/?${back}` });
      return res.end();
    }
    const urlPath = decodeURIComponent(parsed.pathname);
    const rel =
      normalize(urlPath)
        .replace(/^(\.\.[/\\])+/, '')
        .replace(/^[/\\]+/, '') || 'index.html';
    const file = join(ROOT, rel);
    if (!file.startsWith(ROOT)) throw new Error('outside root');
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Atmos dev server: http://127.0.0.1:${PORT}`));
