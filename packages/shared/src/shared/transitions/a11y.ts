// 끼우기 라이브러리가 접근성을 직접 챙기지 않을 때(Barba) 쓰는 도우미.
// 새 페이지 제목을 화면 낭독기에 알리고, 포커스를 새 페이지 h1로 옮긴다.

function region(): HTMLElement {
  let el = document.getElementById('route-announcer');
  if (!el) {
    el = document.createElement('div');
    el.id = 'route-announcer';
    el.setAttribute('aria-live', 'assertive');
    el.setAttribute('aria-atomic', 'true');
    el.className = 'sr-only';
    document.body.append(el);
  }
  return el;
}

export function announcePage(container: ParentNode) {
  const h1 = container.querySelector<HTMLElement>('h1');
  const text = h1?.textContent?.trim() || document.title;
  // 같은 글을 다시 넣으면 읽지 않는 낭독기가 있어 한 번 비운다
  const el = region();
  el.textContent = '';
  requestAnimationFrame(() => (el.textContent = text));
  if (h1) {
    if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
    h1.focus({ preventScroll: true });
  }
}
