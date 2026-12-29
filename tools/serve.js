// Server locale: node tools/serve.js [cartella] [porta]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };
export function serve(dir, port = 0) {
  const root = path.resolve(dir), s = http.createServer((q, r) => {
    let f; try { f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); } catch { r.writeHead(400).end(); return; }
    if (f.endsWith(path.sep)) f = path.join(f, 'index.html');
    if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' }); fs.createReadStream(f).pipe(r);
  });
  return new Promise((ok, no) => { s.on('error', no); s.listen(port, '127.0.0.1', () => ok({ url: `http://localhost:${s.address().port}/`, close: () => { s.close(); s.closeAllConnections(); } })); });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const s = await serve(process.argv[2] || '.', +process.argv[3] || 8123); console.log('Gioco su ' + s.url); }
