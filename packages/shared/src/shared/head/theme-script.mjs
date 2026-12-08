// 화면이 그려지기 전에 다크 테마를 붙여 깜빡임을 막는 인라인 스크립트.
// CSP 해시를 설정 파일에서 계산할 수 있게 글자 그대로 한 곳에 둔다.
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('lab:theme')||'system';var d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark')}catch(e){}})();`;
