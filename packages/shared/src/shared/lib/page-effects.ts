// 페이지마다 붙였다 떼는 GSAP 연출을 한 곳에서 관리한다.
// 끼우기 라이브러리는 "새 페이지가 들어온 뒤 mount", "옛 페이지가 나가기 전 unmount"만 부른다.
// 사이트의 src/shared/lib/ 로 옮길 모양이다.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $motion } from '../preferences';
import { scrollReveal } from './scroll-reveal';

gsap.registerPlugin(ScrollTrigger);

let ctx: gsap.Context | null = null;
let root: ParentNode | null = null;

// 시험용 숫자. Playwright가 읽어서 "두 번 돌지 않는가"를 본다
const stats = { mounts: 0, unmounts: 0, revealPlays: 0, activeTriggers: () => ScrollTrigger.getAll().length };
(window as unknown as { __lab: unknown }).__lab = Object.assign((window as any).__lab ?? {}, { effects: stats });

export function mountPageEffects(scope: ParentNode = document) {
  unmountPageEffects();
  root = scope;
  stats.mounts++;
  ctx = gsap.context(() => {
    scrollReveal(scope, () => stats.revealPlays++);
  });
  ScrollTrigger.refresh();
}

export function unmountPageEffects() {
  if (!ctx) return;
  ctx.revert(); // 이 페이지에서 만든 트윈·ScrollTrigger를 모두 되돌리고 없앤다
  ctx = null;
  stats.unmounts++;
}

// 움직임 설정이 바뀌면 지금 페이지 연출을 다시 붙인다
$motion.listen(() => {
  if (root) mountPageEffects(root);
});
