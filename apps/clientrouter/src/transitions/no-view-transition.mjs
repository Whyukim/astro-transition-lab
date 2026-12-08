// [비공식 꼼수] ClientRouter가 View Transition API를 쓰지 못하게 브라우저 API를 지운다.
// ClientRouter에는 이것을 끄는 설정이 없다. 라우터는 불러올 때
// `!!document.startViewTransition`을 한 번 읽어, 있으면 늘 startViewTransition을 부른다.
// 라우터(모듈 스크립트)보다 먼저 도는 인라인 스크립트로 지우면 "흉내 모드"로 돈다.
export const NO_VT_SCRIPT = `delete Document.prototype.startViewTransition;`;
