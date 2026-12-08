// 세 후보에 똑같이 도는 동작 시험. 결과는 measurements/<앱>-<모드>.json 에 남긴다(커밋 안 함).
// 쓰는 법: node tests/lab.mjs <swup|barba|clientrouter> [모드 이름]
// 먼저 `pnpm serve`로 _site를 띄워 둔다.
import { chromium, firefox, webkit } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

const app = process.argv[2];
const mode = process.argv[3] ?? 'plain';
const browserName = process.env.BROWSER ?? 'chromium';
const ORIGIN = process.env.ORIGIN ?? 'http://localhost:4321';
const BASE = `/astro-transition-lab/${app}/`;
const url = (p = '') => `${ORIGIN}${BASE}${p}`;

const results = { app, mode, browser: browserName, checks: {}, errors: [], csp: [] };
const check = (name, ok, detail) => {
  results.checks[name] = { ok: !!ok, detail };
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== undefined ? '  ' + JSON.stringify(detail) : ''}`);
};

const browserType = { chromium, firefox, webkit }[browserName];
const browser = await browserType.launch();

async function newPage(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error') results.errors.push(m.text().slice(0, 300));
  });
  page.on('pageerror', (e) => results.errors.push(String(e).slice(0, 300)));
  await page.addInitScript(() => {
    // View Transition API가 실제로 불리는지 센다
    const orig = Document.prototype.startViewTransition;
    if (orig) {
      Document.prototype.startViewTransition = function (...args) {
        window.__vtCalls = (window.__vtCalls ?? 0) + 1;
        return orig.apply(this, args);
      };
    }
    document.addEventListener('securitypolicyviolation', (e) => {
      ((window).__cspViolations ??= []).push(`${e.violatedDirective} ${e.blockedURI || ''} ${e.sample || ''}`.trim());
    });
  });
  return { ctx, page };
}

const lab = (page) => page.evaluate(() => {
  const l = window.__lab ?? {};
  return {
    log: l.log ?? [],
    settingsMounts: l.settingsMounts ?? 0,
    settingsLive: l.settingsLive ?? 0,
    progressMounts: l.progressMounts ?? 0,
    progressLive: l.progressLive ?? 0,
    mounts: l.effects?.mounts ?? 0,
    unmounts: l.effects?.unmounts ?? 0,
    revealPlays: l.effects?.revealPlays ?? 0,
    triggers: l.effects?.activeTriggers?.() ?? -1,
    marker: window.__marker === 1,
    vtCalls: window.__vtCalls ?? 0,
  };
});

const settle = (page, ms = 1400) => page.waitForTimeout(ms);
const clearLog = (page) => page.evaluate(() => window.__lab && (window.__lab.log = []));
const cspOf = (page) => page.evaluate(() => window.__cspViolations ?? []);

async function ready(page) {
  // 라이브러리가 붙을 때까지(Swup은 한가할 때 불러온다) 기다린다
  await page.waitForLoadState('load');
  await settle(page, 1500);
}

// ───────────────────────── 1. 기본 흐름
{
  const { ctx, page } = await newPage();
  await page.goto(url());
  await ready(page);
  await page.evaluate(() => (window.__marker = 1));

  // 메인 → 공부 (영역이 바뀜: 덮고 걷기)
  await clearLog(page);
  await page.click('main a[href$="/study/"], [data-barba="container"] a[href$="/study/"]');
  await settle(page);
  let s = await lab(page);
  check('새로고침 없이 바뀜(메인→공부)', s.marker && page.url().endsWith('/study/'), { url: page.url() });
  check('덮고 걷기(메인→공부)', s.log.join() === 'leave:cover,enter:cover', s.log);

  // 공부 목록 → 글 (Flip)
  await clearLog(page);
  await page.click('[data-flip-card][href*="browser-rendering"]');
  await settle(page);
  s = await lab(page);
  check('Flip(목록→글)', s.log.join() === 'leave:flip,enter:flip', s.log);
  check('글 섬이 살아남(읽기 막대)', s.progressLive === 1, { progressMounts: s.progressMounts, progressLive: s.progressLive });
  check('머리글 섬 유지(다시 마운트 안 됨)', s.settingsMounts === 1 && s.settingsLive === 1, { settingsMounts: s.settingsMounts, settingsLive: s.settingsLive });
  check('새 페이지 제목(document.title)', (await page.title()).startsWith('브라우저가 화면을 그리는 순서'), await page.title());

  // 접근성: 포커스와 알림
  const a11y = await page.evaluate(() => {
    const ae = document.activeElement;
    const live = [...document.querySelectorAll('[aria-live]')].map((e) => `${e.id || e.tagName}:${e.textContent?.trim()}`).filter((t) => !t.endsWith(':'));
    return { focus: ae ? `${ae.tagName.toLowerCase()}${ae.id ? '#' + ae.id : ''}` : null, live };
  });
  check('화면 낭독기 알림 있음', a11y.live.length > 0, a11y);

  // 섬이 실제로 일하나: 스크롤하면 막대가 움직이나
  await page.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2));
  await settle(page, 500);
  const now = await page.getAttribute('[data-testid="reading-progress"]', 'aria-valuenow');
  check('읽기 막대가 스크롤을 따라감', Number(now) > 30 && Number(now) < 70, { valuenow: now });
  const savedY = await page.evaluate(() => scrollY);

  // 글 → 작업물 (덮고 걷기). 옛 섬이 정리되는가
  await clearLog(page);
  await page.click('header a[href$="/works/"]');
  await settle(page);
  s = await lab(page);
  check('덮고 걷기(글→작업물)', s.log.join() === 'leave:cover,enter:cover', s.log);
  check('떠난 글의 섬이 정리됨(누수 없음)', s.progressLive === 0, { progressLive: s.progressLive });
  check('작업물 맨 위에서 시작', (await page.evaluate(() => scrollY)) < 5);

  // 뒤로 가기: 글로 돌아오고 스크롤 위치가 맞는가
  await clearLog(page);
  await page.goBack();
  await settle(page, 1800);
  s = await lab(page);
  const backY = await page.evaluate(() => scrollY);
  check('뒤로 가기: 새로고침 없음', s.marker && page.url().includes('browser-rendering'), { url: page.url() });
  check('뒤로 가기: 스크롤 위치 되돌림', Math.abs(backY - savedY) < 40, { savedY, backY });
  check('뒤로 가기: 섬 다시 살아남', s.progressLive === 1, { progressLive: s.progressLive, progressMounts: s.progressMounts });
  results.backLog = s.log;

  // 앞으로 가기
  await page.goForward();
  await settle(page, 1800);
  check('앞으로 가기: 작업물', page.url().endsWith('/works/') && (await lab(page)).marker);

  // 다시 붙이기: 공부↔글을 다섯 번 오가도 ScrollTrigger가 늘지 않는가
  await page.goto(url('study/'));
  await ready(page);
  await page.evaluate(() => (window.__marker = 1));
  const triggerCounts = [];
  for (let i = 0; i < 5; i++) {
    await page.click('[data-flip-card][href*="event-loop"]');
    await settle(page);
    triggerCounts.push((await lab(page)).triggers);
    await page.click('[data-flip-dim][href$="/study/"]');
    await settle(page);
  }
  s = await lab(page);
  check('다시 붙이기: ScrollTrigger 개수 일정', new Set(triggerCounts).size === 1 && triggerCounts[0] === 6, triggerCounts);
  check('다시 붙이기: 붙이기−떼기 = 1', s.mounts - s.unmounts === 1, { mounts: s.mounts, unmounts: s.unmounts });
  check('다섯 번 오가도 새로고침 없음', s.marker);
  check('다섯 번 오간 뒤 글 섬 0개(목록에 있음)', s.progressLive === 0, { progressLive: s.progressLive, progressMounts: s.progressMounts });

  // 테마: 바꾼 뒤 페이지를 옮겨도 남는가
  await page.click('[data-testid="theme-toggle"]'); // system → light
  await page.click('[data-testid="theme-toggle"]'); // light → dark
  await page.click('header a[href$="/works/"]');
  await settle(page);
  const dark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
  check('테마: 페이지를 옮겨도 다크 유지', dark);

  results.vtCalls = s.vtCalls;
  check('View Transition API 호출 0번', s.vtCalls === 0, { vtCalls: s.vtCalls });
  results.csp.push(...(await cspOf(page)));
  await ctx.close();
}

// ───────────────────────── 2. 움직임 설정
{
  const { ctx, page } = await newPage();
  await page.goto(url('study/'));
  await ready(page);
  await page.click('[data-testid="motion-reduce"]');
  await clearLog(page);
  await page.click('header a[href$="/works/"]');
  await settle(page);
  check('줄이기: 영역 이동도 페이드', (await lab(page)).log.join() === 'leave:fade,enter:fade', (await lab(page)).log);
  const revealOff = await page.evaluate(() => window.__lab.effects.activeTriggers());
  check('줄이기: 스크롤 연출 꺼짐', revealOff === 0, { triggers: revealOff });

  await page.click('[data-testid="motion-off"]');
  await clearLog(page);
  await page.click('header a[href$="/study/"]');
  await settle(page);
  {
    // 라이브러리에 따라 애니메이션 단계를 아예 건너뛰기도 한다(Swup). 움직임이 하나도 없으면 통과
    const l = (await lab(page)).log;
    check('끄기: 전환 없음', l.every((x) => x.endsWith(':none')), l);
  }
  results.csp.push(...(await cspOf(page)));
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ reducedMotion: 'reduce' });
  await page.goto(url('study/'));
  await ready(page);
  const checked = await page.evaluate(() => document.querySelector('[data-testid="motion-reduce"]')?.checked);
  check('운영체제 동작 줄이기 → 처음 값 줄이기', checked);
  await clearLog(page);
  await page.click('header a[href$="/works/"]');
  await settle(page);
  check('운영체제 동작 줄이기 → 페이드', (await lab(page)).log.join() === 'leave:fade,enter:fade', (await lab(page)).log);
  await ctx.close();
}

// ───────────────────────── 3. 미리 받기: 링크에 마우스를 올렸다가 누르면 같은 주소를 몇 번 받나
{
  const { ctx, page } = await newPage();
  const hits = [];
  page.on('request', (r) => {
    if (r.url().endsWith('/works/')) hits.push({ by: r.resourceType(), purpose: r.headers()['sec-purpose'] ?? r.headers()['purpose'] ?? '', x: r.headers()['x-requested-with'] ?? '' });
  });
  await page.goto(url('study/'));
  await ready(page);
  await page.hover('header a[href$="/works/"]');
  await settle(page, 1200);
  const afterHover = hits.length;
  await page.click('header a[href$="/works/"]');
  await settle(page);
  check('미리 받기: 같은 주소 요청 수(올림+누름)', true, { afterHover, total: hits.length, hits });
  results.prefetch = { afterHover, total: hits.length, hits };
  await ctx.close();
}

// ───────────────────────── 4. 글 페이지를 바로 열 때(코드 상자가 첫 HTML에 있음)
{
  const { ctx, page } = await newPage();
  await page.goto(url('study/event-loop/'));
  await ready(page);
  const v = await cspOf(page);
  results.cspDirect = [...new Set(v)];
  results.csp.push(...v);
  await ctx.close();
}

results.errors = [...new Set(results.errors)];
results.csp = [...new Set(results.csp)];
check('콘솔 오류 없음', results.errors.length === 0, results.errors);
check('CSP 위반 없음', results.csp.length === 0, results.csp);

mkdirSync('measurements', { recursive: true });
writeFileSync(`measurements/${app}-${mode}-${browserName}.json`, JSON.stringify(results, null, 2));
await browser.close();
const failed = Object.entries(results.checks).filter(([, v]) => !v.ok).map(([k]) => k);
console.log(failed.length ? `\n실패 ${failed.length}개: ${failed.join(', ')}` : '\n모두 통과');
