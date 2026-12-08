import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import newsHandler from '../api/news.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 3456);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function wrapRes(rawRes) {
  rawRes.status = (code) => {
    rawRes.statusCode = code;
    return rawRes;
  };
  rawRes.json = (obj) => {
    if (!rawRes.getHeader('Content-Type')) {
      rawRes.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    rawRes.end(JSON.stringify(obj));
    return rawRes;
  };
  return rawRes;
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/news') {
    try {
      await newsHandler(req, wrapRes(res));
    } catch (err) {
      res.statusCode = 500;
      res.end(JSON.stringify({ ok: false, error: String(err) }));
    }
    return;
  }

  let relPath = decodeURIComponent(urlPath).replace(/^\/+/, '');
  if (!relPath) relPath = 'index.html';

  const candidates = [
    path.join(ROOT_DIR, relPath),
    path.join(ROOT_DIR, relPath + '.html'),
    path.join(ROOT_DIR, relPath, 'index.html'),
  ];

  for (const filePath of candidates) {
    if (!filePath.startsWith(ROOT_DIR)) continue;
    try {
      const stat = await fs.stat(filePath);
      if (stat.isFile()) {
        const ext = path.extname(filePath).toLowerCase();
        res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
        const data = await fs.readFile(filePath);
        res.end(data);
        return;
      }
    } catch {
      // try next candidate
    }
  }

  res.statusCode = 404;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.end('404 Not Found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`K-Snack News prototype running at http://localhost:${PORT}/news`);
});
