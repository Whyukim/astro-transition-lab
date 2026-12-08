# astro-transition-lab

Astro 정적 사이트에서 페이지 전환을 어떻게 만들지 고르려고, 세 가지 방식을 같은 화면과 같은 연출로 만들어 비교한 실험입니다.

- **시험 페이지**: https://whyukim.github.io/astro-transition-lab/
  - [Swup](https://whyukim.github.io/astro-transition-lab/swup/) · [Barba](https://whyukim.github.io/astro-transition-lab/barba/) · [ClientRouter](https://whyukim.github.io/astro-transition-lab/clientrouter/)
- **자세한 결과**: [결과.md](./결과.md)

## 무엇을 시험했나

- 페이지를 새로고침 없이 바꿔 끼우는 일은 라이브러리(Swup, Barba, Astro ClientRouter)가 맡고, 움직임은 모두 GSAP으로 만들었습니다.
- 연출은 두 가지입니다.
  - 영역이 바뀔 때(공부 ↔ 작업물): 막이 화면을 덮었다가 걷힙니다.
  - 공부 목록에서 글로 갈 때: 누른 카드의 제목이 글 제목 자리로 날아가 이어집니다(GSAP Flip).
- 브라우저의 View Transition API는 쓰지 않는 것이 조건입니다.

확인한 것:
- 바꿔 끼운 뒤 React 섬(Astro islands)이 다시 살아나는가, 떠난 섬은 정리되는가
- GSAP 타임라인과 ScrollTrigger를 어디서 정리하고 다시 붙이는가
- 뒤로 가기 때 전환과 스크롤 위치
- 움직임 설정 세 단계(켜기 / 줄이기 / 끄기)와 운영체제 "동작 줄이기"
- CSP를 켠 빌드(meta 태그, Astro 내장 `security.csp`)
- 미리 받기가 겹치는가, JS 용량, 모바일 Lighthouse, 화면 낭독기 알림과 포커스

## 결과 요약

| | Swup | Barba | ClientRouter |
|---|---|---|---|
| 새 페이지 섬 살아남 | 그대로 됨 | 보완 필요 | 그대로 됨 |
| View Transition API 없이 | 됨 | 됨 | 공식 방법 없음 (꼼수로만) |
| 접근성 알림·포커스 | 플러그인 | 직접 구현 | 내장 알림 |
| 전환 관련 JS (gzip) | 15.8KB | 11.6KB | 4.4KB |
| 최신판 | 2026 | 2024-08 | Astro와 함께 |

**추천: Swup.** 섬이 보완 없이 살아나고, View Transition API를 쓰지 않는 것이 기본이며, 접근성 플러그인이 있고 판이 꾸준히 나옵니다. 근거와 숫자는 [결과.md](./결과.md)에 있습니다.

## 구조

```
packages/shared/      세 앱이 같이 쓰는 화면, 섬, 전환·연출 코드
  src/shared/transitions/   GSAP 전환(덮고 걷기, Flip, 페이드) — 라이브러리와 상관없음
  src/shared/preferences/   테마·움직임 설정(nanostores)
  src/shared/lib/           페이지 연출 붙이기/떼기, ScrollTrigger 공통 함수
apps/swup|barba|clientrouter/
  src/transitions/          라이브러리 연결 코드 (언제 움직일지만 정함)
apps/home/            첫 화면
tests/                Playwright 동작 시험, 미리 받기 요청 수, 영상
scripts/              배포 폴더 모으기, 로컬 서버, CSP meta 태그, 측정
```

## 직접 돌려 보기

```sh
nvm use            # Node 26
pnpm install       # pnpm 11 (package.json packageManager)
pnpm build && pnpm serve
# http://localhost:4321/astro-transition-lab/
scripts/run-all.sh # 세 후보 × CSP 모드 동작 시험
```

## 사용한 것

Astro 7, React 19, GSAP 3 (Flip, ScrollTrigger), nanostores, Tailwind CSS 4, Expressive Code, Swup 4, Barba 2, Playwright, Lighthouse

## 라이선스

MIT
