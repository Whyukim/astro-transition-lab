// 전환 움직임(GSAP). 끼우기 라이브러리(Swup, Barba, ClientRouter)와 상관없이 쓴다.
// 라이브러리 쪽 코드는 "언제" leave/enter를 부를지만 정한다.
// 사이트의 src/shared/transitions/ 로 옮길 모양이다. 영역 코드를 부르지 않는다.
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { $motion } from '../preferences';

gsap.registerPlugin(Flip);

export type Kind = 'cover' | 'flip' | 'fade' | 'none';

/** 주소에서 영역 이름을 뽑는다. base 뒤 첫 칸(study, works...)이 영역이다 */
export function areaOf(url: string | URL, base: string): string {
  const path = new URL(url, location.href).pathname;
  const rest = path.startsWith(base) ? path.slice(base.length) : path;
  return rest.split('/').filter(Boolean)[0] ?? 'home';
}

/** 눌린 요소가 Flip 카드 안에 있으면 그 제목 요소를 돌려준다 */
function flipSource(trigger: Element | null | undefined): HTMLElement | null {
  const card = trigger instanceof Element ? trigger.closest('[data-flip-card]') : null;
  return card?.querySelector<HTMLElement>('[data-flip-id]') ?? null;
}

/**
 * 어떤 전환을 할지 정한다.
 * 움직임 설정이 줄이기면 페이드, 끄기면 없음. 켜기면 영역이 바뀔 때 덮고 걷기,
 * 목록 카드를 눌렀으면 Flip, 나머지는 페이드.
 */
export function chooseKind(opts: { from: string | URL; to: string | URL; base: string; trigger?: Element | null }): Kind {
  const motion = $motion.get();
  if (motion === 'off') return 'none';
  if (motion === 'reduce') return 'fade';
  if (areaOf(opts.from, opts.base) !== areaOf(opts.to, opts.base)) return 'cover';
  if (flipSource(opts.trigger)) return 'flip';
  return 'fade';
}

// 한 번의 전환 동안 leave에서 enter로 넘길 값
let pending: { id: string; state: Flip.FlipState } | null = null;

function cover(): HTMLElement | null {
  return document.getElementById('transition-cover');
}

const D = { cover: 0.5, fade: 0.18, flip: 0.65 };

// 시험용 기록: 어떤 전환이 어느 단계에서 돌았는지 Playwright가 읽는다
function log(phase: 'leave' | 'enter', kind: Kind) {
  const lab = ((window as any).__lab ??= {});
  (lab.log ??= []).push(`${phase}:${kind}`);
}

/** 옛 화면을 내보낸다. container는 바뀔 부분, trigger는 누른 링크 */
export async function leave(kind: Kind, container: Element | null, trigger?: Element | null): Promise<void> {
  pending = null;
  log('leave', kind);
  if (kind === 'none') return;

  if (kind === 'cover') {
    const el = cover();
    if (!el) return;
    el.hidden = false;
    await gsap.fromTo(el, { yPercent: 100 }, { yPercent: 0, duration: D.cover, ease: 'power3.inOut' });
    return;
  }

  if (kind === 'flip') {
    const title = flipSource(trigger);
    if (title?.dataset.flipId) {
      pending = { id: title.dataset.flipId, state: Flip.getState(title) };
      // 누른 제목만 남기고 나머지를 흐리게
      const dims = container ? [...container.querySelectorAll('[data-flip-dim]')].filter((d) => !d.contains(title)) : [];
      await gsap.to(dims, { opacity: 0, duration: D.fade, ease: 'power1.out' });
      return;
    }
  }

  // fade (Flip 대상이 없을 때도 여기로)
  if (container) await gsap.to(container, { opacity: 0, duration: D.fade, ease: 'power1.out' });
}

/** 새 화면을 들여온다. 끼우기가 끝난 뒤(새 container가 DOM에 있을 때) 부른다 */
export async function enter(kind: Kind, container: Element | null): Promise<void> {
  log('enter', kind);
  if (kind === 'none') {
    if (container) gsap.set(container, { clearProps: 'opacity' });
    return;
  }

  if (kind === 'cover') {
    const el = cover();
    if (container) gsap.set(container, { clearProps: 'opacity' });
    if (!el) return;
    await gsap.to(el, { yPercent: -100, duration: D.cover, ease: 'power3.inOut' });
    el.hidden = true;
    gsap.set(el, { yPercent: 100 });
    return;
  }

  if (kind === 'flip' && pending && container) {
    const target = container.querySelector<HTMLElement>(`[data-flip-id="${CSS.escape(pending.id)}"]`);
    const state = pending.state;
    pending = null;
    if (target) {
      const dims = container.querySelectorAll('[data-flip-dim]');
      gsap.set(container, { clearProps: 'opacity' });
      await Promise.all([
        Flip.from(state, { targets: target, duration: D.flip, ease: 'power2.inOut', scale: true, absolute: true }),
        gsap.fromTo(dims, { opacity: 0 }, { opacity: 1, duration: D.flip, delay: D.flip * 0.4, clearProps: 'opacity' }),
      ]);
      return;
    }
  }

  if (container) await gsap.fromTo(container, { opacity: 0 }, { opacity: 1, duration: D.fade, ease: 'power1.out', clearProps: 'opacity' });
}
