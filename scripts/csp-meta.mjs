// "meta 태그 CSP" 빌드: 빌드가 끝난 HTML에 CSP meta 태그를 직접 넣는다.
// GitHub Pages는 HTTP 헤더를 정할 수 없어서, Astro 내장 CSP를 쓰지 않을 때는 이 방법뿐이다.
//
// 정책:
// - 스크립트: 'self' + 인라인 스크립트의 sha256 해시. 해시는 앱의 "모든 페이지"에서 모아 모든 페이지에 넣는다.
//   (끼우기 라이브러리는 첫 페이지의 정책을 계속 쓰므로, 다른 페이지의 인라인 스크립트도 허용해야 한다)
// - 스타일: 'self' 'unsafe-inline'. Expressive Code(코드 상자)가 인라인 style 속성을 써서 해시로는 막기 어렵다.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const apps = process.argv.slice(2).length ? process.argv.slice(2) : ['swup', 'barba', 'clientrouter', 'home'];

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? htmlFiles(p) : p.endsWith('.html') ? [p] : [];
  });
}

const inlineScript = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g;

for (const app of apps) {
  const dist = `apps/${app}/dist`;
  if (!existsSync(dist)) continue;
  const files = htmlFiles(dist);
  const hashes = new Set();
  for (const f of files) {
    for (const m of readFileSync(f, 'utf8').matchAll(inlineScript)) {
      if (/type="application\/(ld\+)?json"/.test(m[1])) continue;
      hashes.add(`'sha256-${createHash('sha256').update(m[2]).digest('base64')}'`);
    }
  }
  const policy = [
    "default-src 'self'",
    `script-src 'self' ${[...hashes].join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
  const meta = `<meta http-equiv="content-security-policy" content="${policy}">`;
  for (const f of files) {
    const html = readFileSync(f, 'utf8');
    if (html.includes('http-equiv="content-security-policy"')) throw new Error(`${f}: 이미 CSP가 있음`);
    // 스크립트보다 먼저 읽히도록 <meta charset> 바로 뒤에 넣는다
    writeFileSync(f, html.replace(/(<meta charset="utf-8"\s*\/?>)/i, `$1${meta}`));
  }
  console.log(`${app}: ${files.length}개 페이지, 인라인 스크립트 해시 ${hashes.size}개`);
}
