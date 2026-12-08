// _site를 GitHub Pages처럼 띄우는 작은 서버(로컬 확인용).
// - /astro-transition-lab/ 아래로만 연다
// - 폴더 주소에 / 가 없으면 / 를 붙여 넘긴다(301)
// - 모든 파일에 Cache-Control: max-age=600 (GitHub Pages에서 관찰된 값)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const PREFIX = '/astro-transition-lab';
const ROOT = '_site';
const port = Number(process.env.PORT ?? 4321);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  const path = decodeURIComponent(url.pathname);
  if (process.env.LOG) console.log(`HIT ${path} ${req.headers['sec-purpose'] ?? req.headers['purpose'] ?? ''} ${req.headers['x-requested-with'] ?? ''}`);
  if (!path.startsWith(PREFIX)) return send(res, 404, 'not found');
  const rel = normalize(path.slice(PREFIX.length) || '/');
  if (rel.includes('..')) return send(res, 400, 'bad');
  let file = join(ROOT, rel);
  try {
    const s = await stat(file);
    if (s.isDirectory()) {
      if (!path.endsWith('/')) {
        res.writeHead(301, { Location: path + '/' + url.search });
        return res.end();
      }
      file = join(file, 'index.html');
    }
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'max-age=600' });
    res.end(body);
  } catch {
    send(res, 404, 'not found');
  }
}).listen(port, () => console.log(`http://localhost:${port}${PREFIX}/`));

function send(res, code, text) {
  res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}
