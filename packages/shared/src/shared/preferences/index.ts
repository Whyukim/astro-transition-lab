// 테마·움직임 설정. 여러 섬(React 컴포넌트)과 전환 코드가 같이 읽는다.
// 사이트의 src/shared/preferences/ 로 그대로 옮길 모양이다.
import { atom } from 'nanostores';

export type Theme = 'light' | 'dark' | 'system';
/** on: 전부 / reduce: 짧은 페이드만, 스크롤 연출 끔 / off: 전환 없음 */
export type Motion = 'on' | 'reduce' | 'off';

const THEME_KEY = 'lab:theme';
const MOTION_KEY = 'lab:motion';

const isBrowser = typeof window !== 'undefined';

function read<T extends string>(key: string, allowed: readonly T[]): T | null {
  if (!isBrowser) return null;
  try {
    const v = localStorage.getItem(key);
    return v && (allowed as readonly string[]).includes(v) ? (v as T) : null;
  } catch {
    return null;
  }
}

function osPrefersReducedMotion(): boolean {
  return isBrowser && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** 처음 값: 저장된 값이 없으면 운영체제 "동작 줄이기" 설정을 따른다 */
function initialMotion(): Motion {
  return read<Motion>(MOTION_KEY, ['on', 'reduce', 'off']) ?? (osPrefersReducedMotion() ? 'reduce' : 'on');
}

// 여러 번 불려도(번들이 둘로 나뉘어도) 한 저장소만 쓰도록 window에 걸어 둔다.
type Stores = { $theme: ReturnType<typeof atom<Theme>>; $motion: ReturnType<typeof atom<Motion>> };
const g = (isBrowser ? window : globalThis) as unknown as { __labPrefs?: Stores };

function create(): Stores {
  const $theme = atom<Theme>(read<Theme>(THEME_KEY, ['light', 'dark', 'system']) ?? 'system');
  const $motion = atom<Motion>(initialMotion());
  if (isBrowser) {
    $theme.subscribe((v) => {
      localStorage.setItem(THEME_KEY, v);
      applyTheme(v);
    });
    // 저장된 값이 없을 때만 운영체제 설정 변화를 따라간다
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
      if (read(MOTION_KEY, ['on', 'reduce', 'off'] as const) === null) $motion.set(e.matches ? 'reduce' : 'on');
    });
  }
  return { $theme, $motion };
}

export function applyTheme(theme: Theme) {
  if (!isBrowser) return;
  const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
}

const stores = g.__labPrefs ?? (g.__labPrefs = create());
export const $theme = stores.$theme;
export const $motion = stores.$motion;

/** 사용자가 고른 값만 저장한다. 저장된 값이 없으면 운영체제 설정을 계속 따른다 */
export function setMotion(v: Motion) {
  localStorage.setItem(MOTION_KEY, v);
  $motion.set(v);
}
