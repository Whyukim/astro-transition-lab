// 페이지별 JS 용량(gzip)을 잰다. 소스맵으로 바이트를 패키지별로 나눠 "전환 관련 JS"를 따로 센다.
// 쓰는 법: SOURCEMAP=1 로 빌드한 뒤  node scripts/measure-js.mjs [앱...]
// 결과: measurements/js-size.json + 표 출력
import { decode } from '@jridgewell/sourcemap-codec';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const apps = process.argv.slice(2).length ? process.argv.slice(2) : ['swup', 'barba', 'clientrouter'];
const pages = { 메인: 'index.html', 공부목록: 'study/index.html', 글: 'study/event-loop/index.html' };

/** 소스 경로를 묶음 이름으로 */
function bucket(src) {
  // 앱 쪽 소스는 "../../src/transitions/..." 처럼 상대 경로로 남는다
  if (!/packages[\\/]shared/.test(src) && /(^|[\\/])src[\\/]transitions[\\/]/.test(src)) return '연결 코드';
  if (/swup/i.test(src)) return '전환 라이브러리';
  if (/@barba/.test(src)) return '전환 라이브러리';
  if (/astro[\\/]dist[\\/]transitions|internal[\\/]transitions|server-islands-shared|astro:transitions|ClientRouter/.test(src)) return '전환 라이브러리';
  if (/prefetch/.test(src)) return 'Astro prefetch';
  if (/[\\/]gsap[\\/]/.test(src)) return 'GSAP';
  if (/react-dom|[\\/]react[\\/]|scheduler|jsx-runtime|@astrojs[\\/]react/.test(src)) return 'React';
  if (/nanostores/.test(src)) return 'nanostores';
  if (/expressive-code/.test(src)) return '코드 상자';
  if (/packages[\\/]shared[\\/]src[\\/]shared[\\/](transitions|lib)/.test(src)) return '공통 전환·연출 코드';
  if (/packages[\\/]shared/.test(src)) return '공통 화면·섬';
  return '기타';
}

function chunkBuckets(file) {
  const code = readFileSync(file, 'utf8');
  const gz = gzipSync(code).length;
  const out = {};
  const mapFile = file + '.map';
  if (!existsSync(mapFile)) return { gz, raw: code.length, parts: { 기타: 1 } };
  const map = JSON.parse(readFileSync(mapFile, 'utf8'));
  const lines = code.split('\n');
  decode(map.mappings).forEach((segs, li) => {
    const len = lines[li]?.length ?? 0;
    segs.forEach((seg, i) => {
      const end = segs[i + 1]?.[0] ?? len;
      const name = seg.length > 1 ? bucket(map.sources[seg[1]] ?? '') : '기타';
      out[name] = (out[name] ?? 0) + (end - seg[0]);
    });
  });
  const total = Object.values(out).reduce((a, b) => a + b, 0) || 1;
  for (const k of Object.keys(out)) out[k] /= total; // 비율
  return { gz, raw: code.length, parts: out };
}

const importRe = /(?:\bfrom\s*|\bimport\s*\(?\s*)["'`](\.{1,2}\/[^"'`]+?\.js)["'`]/g;

function pageScripts(dist, html) {
  const found = new Set();
  const add = (src) => src && found.add(resolve(dist, src.replace(/^\/astro-transition-lab\/[^/]+\//, '').replace(/^\//, '')));
  for (const m of html.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)) add(m[1]);
  for (const m of html.matchAll(/(?:component-url|renderer-url)="([^"]+)"/g)) add(m[1]);
  // import 따라가기(정적·동적 모두: 페이지가 결국 받는 양)
  const queue = [...found];
  while (queue.length) {
    const f = queue.shift();
    if (!existsSync(f)) continue;
    for (const m of readFileSync(f, 'utf8').matchAll(importRe)) {
      const next = resolve(dirname(f), m[1]);
      if (!found.has(next)) found.add(next), queue.push(next);
    }
  }
  return [...found].filter(existsSync);
}

const result = {};
for (const app of apps) {
  const dist = `apps/${app}/dist`;
  result[app] = {};
  for (const [label, rel] of Object.entries(pages)) {
    const html = readFileSync(join(dist, rel), 'utf8');
    const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('');
    const files = pageScripts(dist, html);
    const by = {};
    let total = 0;
    for (const f of files) {
      const { gz, parts } = chunkBuckets(f);
      total += gz;
      for (const [k, r] of Object.entries(parts)) by[k] = (by[k] ?? 0) + gz * r;
    }
    const inlineGz = gzipSync(inline).length;
    result[app][label] = {
      files: files.length,
      totalGzKB: +((total + inlineGz) / 1024).toFixed(1),
      inlineGzKB: +(inlineGz / 1024).toFixed(1),
      transitionGzKB: +(((by['전환 라이브러리'] ?? 0) + (by['연결 코드'] ?? 0)) / 1024).toFixed(1),
      byBucketKB: Object.fromEntries(Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, +(v / 1024).toFixed(1)])),
    };
  }
}

mkdirSync('measurements', { recursive: true });
writeFileSync('measurements/js-size.json', JSON.stringify(result, null, 2));
for (const [app, ps] of Object.entries(result)) {
  console.log(`\n## ${app}`);
  for (const [label, r] of Object.entries(ps)) {
    console.log(`${label}: 전체 ${r.totalGzKB}KB (파일 ${r.files}개), 전환 관련 ${r.transitionGzKB}KB  ${JSON.stringify(r.byBucketKB)}`);
  }
}
