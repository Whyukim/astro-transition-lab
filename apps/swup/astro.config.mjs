import swup from '@swup/astro';
import { defineLabConfig } from '@lab/shared/config';

export default defineLabConfig({
  app: 'swup',
  integrations: [
    swup({
      theme: false, // 움직임은 GSAP으로 직접 한다
      containers: ['#main'], // id를 swup으로 하면 window.swup이 그 요소를 가리켜 globalInstance와 부딪힌다
      animationClass: false,
      globalInstance: true, // window.swup 으로 훅을 건다
      preload: true, // Swup 자체 미리 받기(마우스 올림). Astro prefetch와 겹치는지 시험
      accessibility: true,
      reloadScripts: true,
      updateHead: true,
      updateBodyClass: false,
    }),
  ],
});
