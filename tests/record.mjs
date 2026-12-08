// 후보마다 전환 영상 한 개: 메인 → 공부(덮고 걷기) → 글(Flip) → 작업물(덮고 걷기)
// 결과: measurements/video/<앱>.webm (커밋 안 함)
import { chromium } from 'playwright';
import { mkdirSync, renameSync } from 'node:fs';

const ORIGIN = process.env.ORIGIN ?? 'http://localhost:4321';
mkdirSync('measurements/video', { recursive: true });
const browser = await chromium.launch();
for (const app of process.argv.slice(2).length ? process.argv.slice(2) : ['swup', 'barba', 'clientrouter']) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 600 }, recordVideo: { dir: 'measurements/video/tmp', size: { width: 960, height: 600 } } });
  const page = await ctx.newPage();
  await page.goto(`${ORIGIN}/astro-transition-lab/${app}/`);
  await page.waitForTimeout(1800);
  await page.click('main a[href$="/study/"]');
  await page.waitForTimeout(1600);
  await page.click('[data-flip-card][href*="css-grid"]');
  await page.waitForTimeout(1800);
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(1200);
  await page.click('header a[href$="/works/"]');
  await page.waitForTimeout(1800);
  await page.mouse.wheel(0, 700);
  await page.waitForTimeout(1500);
  const video = page.video();
  await ctx.close();
  renameSync(await video.path(), `measurements/video/${app}.webm`);
  console.log(`measurements/video/${app}.webm`);
}
await browser.close();
