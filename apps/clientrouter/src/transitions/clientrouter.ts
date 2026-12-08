// ClientRouter 연결 코드. 언제 움직일지만 정하고, 움직임은 공통 코드(@lab/shared)가 한다.
import { chooseKind, enter, leave, type Kind } from '@lab/shared/shared/transitions';
import { mountPageEffects, unmountPageEffects } from '@lab/shared/shared/lib/page-effects';
import { $theme, applyTheme } from '@lab/shared/shared/preferences';
import type { TransitionBeforePreparationEvent } from 'astro:transitions/client';

const base = import.meta.env.BASE_URL;
const main = () => document.querySelector('#main');
let kind: Kind = 'none';

document.addEventListener('astro:before-preparation', (ev) => {
  const e = ev as TransitionBeforePreparationEvent;
  kind = chooseKind({ from: e.from, to: e.to, base, trigger: e.sourceElement });
  const trigger = e.sourceElement;
  const load = e.loader;
  // 새 페이지를 받는 동안 옛 화면을 내보낸다(둘 다 끝나야 바꿔 끼운다)
  e.loader = async () => {
    await Promise.all([leave(kind, main(), trigger), load()]);
  };
});

document.addEventListener('astro:before-swap', () => unmountPageEffects()); // 옛 페이지 연출 정리

document.addEventListener('astro:after-swap', () => {
  // html 속성을 새 페이지 것으로 바꾸므로 다크 테마 class를 다시 붙인다
  applyTheme($theme.get());
  void enter(kind, main());
});

// 처음 열 때도, 바꿔 끼운 뒤에도 불린다
document.addEventListener('astro:page-load', () => mountPageEffects(main()!));
