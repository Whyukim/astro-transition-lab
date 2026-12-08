// Barba 연결 코드. 언제 움직일지만 정하고, 움직임은 공통 코드(@lab/shared)가 한다.
// Barba는 container만 바꾸므로 제목, 스크롤, 접근성은 여기서 직접 챙긴다.
import barba from '@barba/core';
import { chooseKind, enter, leave, type Kind } from '@lab/shared/shared/transitions';
import { announcePage } from '@lab/shared/shared/transitions/a11y';
import { mountPageEffects, unmountPageEffects } from '@lab/shared/shared/lib/page-effects';

// @barba/core 2.10.3은 package.json의 types 경로(dist/core/src/typings)가 없어 타입이 any가 된다. 쓰는 만큼만 적는다
interface PageData { container: HTMLElement; html: string; url: { href?: string } }
interface Data { current: PageData; next: PageData; trigger: HTMLElement | 'barba' | 'back' | 'forward' }

const base = import.meta.env.BASE_URL;
let kind: Kind = 'none';

// 스크롤 위치는 직접 기억했다가 뒤로·앞으로 때 되돌린다
history.scrollRestoration = 'manual';
const scrollMemory = new Map<string, number>();

barba.init({
  preventRunning: true,
  transitions: [
    {
      name: 'lab',
      async leave(data: Data) {
        const trigger = data.trigger instanceof Element ? data.trigger : null;
        kind = chooseKind({ from: data.current.url.href ?? location.href, to: data.next.url.href ?? location.href, base, trigger });
        await leave(kind, data.current.container, trigger);
      },
      async enter(data: Data) {
        // 기본 모드에서 Barba는 enter가 끝날 때까지 옛 container를 DOM에 남겨 둔다.
        // 그러면 새 container가 아래로 밀려 스크롤·Flip 위치가 틀어지므로, 이미 가린 옛 container를 먼저 뺀다.
        data.current.container.remove();
        // Astro 섬은 DOM에서 빠진 뒤 astro:after-swap 이벤트가 와야 정리된다(언마운트). Barba는 이 이벤트를 쏘지 않는다
        document.dispatchEvent(new Event('astro:after-swap'));
        // 새 container만 남은 뒤에 스크롤을 정해야 길이가 맞는다
        const back = data.trigger === 'back' || data.trigger === 'forward';
        scrollTo(0, back ? (scrollMemory.get(data.next.url.href!) ?? 0) : 0);
        await enter(kind, data.next.container);
      },
    },
  ],
});

barba.hooks.leave((data?: Data) => {
  if (data) scrollMemory.set(data.current.url.href ?? '', scrollY);
});
barba.hooks.afterLeave(() => unmountPageEffects()); // 옛 페이지 연출 정리

barba.hooks.beforeEnter((data?: Data) => {
  if (!data) return;
  // head를 바꾸지 않으니 제목만 새 HTML에서 꺼내 바꾼다
  const title = new DOMParser().parseFromString(data.next.html, 'text/html').title;
  if (title) document.title = title;
  // Barba는 새 container 안의 <script>를 실행하지 않는다.
  // Astro가 섬을 깨우는 스크립트(client:idle 등)가 그 안에 있으면 섬이 살아나지 않으므로 다시 만들어 실행한다.
  rerunScripts(data.next.container);
});

function rerunScripts(container: HTMLElement) {
  container.querySelectorAll('script').forEach((old) => {
    const s = document.createElement('script');
    for (const a of old.attributes) s.setAttribute(a.name, a.value);
    s.textContent = old.textContent;
    old.replaceWith(s);
  });
}

barba.hooks.after((data?: Data) => {
  if (!data) return;
  mountPageEffects(data.next.container); // 새 페이지 연출 붙이기
  announcePage(data.next.container); // 화면 낭독기 알림 + h1로 포커스
});

mountPageEffects(document.querySelector('#main')!);
