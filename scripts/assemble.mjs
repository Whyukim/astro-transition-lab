// 앱마다 만든 dist를 GitHub Pages 한 곳(_site)에 모은다.
// apps/home → _site/, apps/<이름> → _site/<이름>/
import { cpSync, existsSync, rmSync } from 'node:fs';

const out = '_site';
rmSync(out, { recursive: true, force: true });
const apps = [['home', ''], ['swup', 'swup'], ['barba', 'barba'], ['clientrouter', 'clientrouter']];
for (const [app, sub] of apps) {
  const dist = `apps/${app}/dist`;
  if (!existsSync(dist)) {
    console.warn(`건너뜀: ${dist} 없음`);
    continue;
  }
  cpSync(dist, sub ? `${out}/${sub}` : out, { recursive: true });
  console.log(`${dist} → ${out}/${sub}`);
}
