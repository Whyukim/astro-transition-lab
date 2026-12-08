// 세 시험 앱이 같이 쓰는 Astro 설정.
// 앱마다 다른 것은 base 경로와 전환 라이브러리 통합(integrations)뿐이다.
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import expressiveCode from 'astro-expressive-code';
import { createHash } from 'node:crypto';
import { THEME_SCRIPT } from './src/shared/head/theme-script.mjs';

const sha256 = (text) => `sha256-${createHash('sha256').update(text).digest('base64')}`;

const REPO = 'astro-transition-lab';

/**
 * @param {object} opts
 * @param {string} opts.app      하위 경로 이름. 빈 문자열이면 첫 화면
 * @param {any[]} [opts.integrations] 앱 고유 통합
 * @param {object} [opts.prefetch] Astro prefetch 설정 (기본: 마우스 올림·손가락 대기)
 * @param {string[]} [opts.inlineScripts] 앱이 직접 넣는 is:inline 스크립트(CSP 해시용)
 */
export function defineLabConfig({ app, integrations = [], prefetch, inlineScripts = [] } = {}) {
  // CSP_MODE=astro       Astro 내장 CSP(security.csp) 기본값. 스타일도 해시로만 허용(엄격)
  // CSP_MODE=astro-style Astro 내장 CSP, 스타일만 'unsafe-inline' 허용(코드 상자 인라인 style 때문)
  // CSP_MODE=meta 는 빌드 뒤 scripts/csp-meta.mjs 가 meta 태그를 넣는다.
  const cspMode = process.env.CSP_MODE ?? 'off';

  return defineConfig({
    site: 'https://whyukim.github.io',
    base: app ? `/${REPO}/${app}/` : `/${REPO}/`,
    trailingSlash: 'always',
    // PREFETCH=off 는 미리 받기 겹침 시험용(라이브러리 자체 미리 받기만 남김)
    prefetch: process.env.PREFETCH === 'off' ? false : (prefetch ?? { prefetchAll: true, defaultStrategy: 'hover' }),
    // Expressive Code는 다른 통합보다 앞에 둔다(공식 안내)
    integrations: [expressiveCode({ themes: ['github-light', 'github-dark'] }), react(), ...integrations],
    security: cspMode.startsWith('astro')
      ? {
          csp: {
            // is:inline 스크립트는 Astro가 해시를 만들지 않는다. 직접 넣는다
            scriptDirective: { hashes: [THEME_SCRIPT, ...inlineScripts].map(sha256) },
            ...(cspMode === 'astro-style' ? { styleDirective: { resources: ["'self'", "'unsafe-inline'"] } } : {}),
          },
        }
      : undefined,
    vite: {
      plugins: [tailwindcss()],
      // SOURCEMAP=1 이면 JS 용량을 패키지별로 나눠 재려고 소스맵을 만든다(측정용)
      build: process.env.SOURCEMAP ? { sourcemap: true } : undefined,
    },
  });
}
