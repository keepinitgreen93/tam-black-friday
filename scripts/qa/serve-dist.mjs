// Serve a local production build (dist/) on http://localhost:PORT for QA: static files from dist/client,
// everything else rendered by dist/server/server.js. Usage: node scripts/qa/serve-dist.mjs [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const port = Number(process.argv[2] || 4317);
const client = path.join(root, 'dist', 'client');
const server = (await import(pathToFileURL(path.join(root, 'dist', 'server', 'server.js')).href)).default;
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json', '.mp4': 'video/mp4', '.ico': 'image/x-icon', '.jpg': 'image/jpeg', '.vtt': 'text/vtt' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  const file = path.join(client, decodeURIComponent(url.pathname));
  if (file.startsWith(client) && fs.existsSync(file) && fs.statSync(file).isFile()) {
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
    return;
  }
  const r = await server.fetch(new Request(url, { method: req.method, headers: { accept: req.headers.accept || 'text/html' } }));
  res.writeHead(r.status, Object.fromEntries(r.headers));
  res.end(Buffer.from(await r.arrayBuffer()));
}).listen(port, () => console.log(`serving dist on http://localhost:${port}`));
