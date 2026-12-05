// Dependency-free static server for the repo root (ES modules cannot load from file://).
import http from 'node:http'; import zlib from 'node:zlib'; import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.webmanifest':'application/manifest+json','.txt':'text/plain; charset=utf-8'};
export function startServer(port = 0, root = ROOT, { gzip = false } = {}) {
  const ROOT_DIR = path.resolve(root);
  const server = http.createServer((req, res) => {
    let pathname; try { pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end('bad request'); return; }
    const p = path.normalize(path.join(ROOT_DIR, pathname.endsWith('/') ? pathname + 'index.html' : pathname));
    if (!p.startsWith(ROOT_DIR + path.sep) || !TYPES[path.extname(p)]) { res.writeHead(404).end('not found'); return; }
    fs.readFile(p, (e, b) => {
      if (e) return res.writeHead(404).end('not found');
      const h = {'content-type': TYPES[path.extname(p)]};
      // Optional, like a real web host: compress text files. Off by default so tests see the raw files.
      if (gzip && /^text\/|json|svg/.test(h['content-type'])) { h['content-encoding'] = 'gzip'; h.vary = 'accept-encoding'; b = zlib.gzipSync(b); }
      res.writeHead(200, h).end(b);
    });
  });
  return new Promise(r => server.listen(port, '127.0.0.1', () => r({server, url: `http://127.0.0.1:${server.address().port}`})));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) startServer(Number(process.env.PORT) || 8080).then(s => console.log(`ABC LY on ${s.url}/web/index.html`));
