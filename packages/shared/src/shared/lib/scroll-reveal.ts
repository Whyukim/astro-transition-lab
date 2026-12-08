// ScrollTrigger를 감싼 공통 함수. 움직임 설정을 안에서 처리한다.
// 켜기: 아래에서 올라오며 나타남 / 줄이기·끄기: 스크롤 연출 없음
import { gsap } from 'gsap';
import { $motion } from '../preferences';

export function scrollReveal(scope: ParentNode, onPlay?: () => void) {
  if ($motion.get() !== 'on') return;
  scope.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
    gsap.from(el, {
      y: 32,
      opacity: 0,
      duration: 0.6,
      ease: 'power2.out',
      onStart: onPlay,
      scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' },
    });
  });
}
