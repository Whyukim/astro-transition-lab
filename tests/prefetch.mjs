// 미리 받기 겹침: 링크에 마우스를 올렸다가 누를 때 서버에 실제로 몇 번 가는가(서버 기록으로 셈)
// 먼저 LOG=1 pnpm serve > measurements/serve.log 로 띄운다
import { chromium, firefox, webkit } from 'playwright';
import { readFileSync } from 'node:fs';
const ORIGIN = 'http://localhost:4321';
const hitsOf = (app) => readFileSync('measurements/serve.log', 'utf8').split('\n').filter((l) => l.startsWith(`HIT /astro-transition-lab/${app}/works/ `));
for (const [name, bt] of Object.entries({ chromium, firefox, webkit })) {
  const b = await bt.launch();
  for (const app of process.argv.slice(2)) {
    const p = await b.newPage();
    await p.goto(`${ORIGIN}/astro-transition-lab/${app}/study/`);
    await p.waitForTimeout(1800);
    const before = hitsOf(app).length;
    await p.hover('header a[href$="/works/"]');
    await p.waitForTimeout(1200);
    const hover = hitsOf(app).length - before;
    await p.click('header a[href$="/works/"]');
    await p.waitForTimeout(1500);
    const all = hitsOf(app).slice(before);
    console.log(`${name} ${app}: 올림 ${hover}번, 올림+누름 ${all.length}번  ${JSON.stringify(all.map((l) => l.split(' ').slice(2).join(' ').trim() || '(일반)'))}`);
    await p.close();
  }
  await b.close();
}
