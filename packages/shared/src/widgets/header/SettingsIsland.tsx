// 머리글 섬: 테마 토글과 움직임 선택. 값은 nanostores에 있다.
import { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { $motion, $theme, setMotion, type Motion, type Theme } from '../../shared/preferences';

const THEMES: Theme[] = ['light', 'dark', 'system'];
const THEME_LABEL: Record<Theme, string> = { light: '라이트', dark: '다크', system: '시스템' };
const MOTIONS: { value: Motion; label: string }[] = [
  { value: 'on', label: '켜기' },
  { value: 'reduce', label: '줄이기' },
  { value: 'off', label: '끄기' },
];

export default function SettingsIsland() {
  // 서버는 저장된 값과 운영체제 설정을 모른다. 처음 그림은 서버와 같게 두고, 살아난 뒤 진짜 값을 보여 준다
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const storeTheme = useStore($theme);
  const storeMotion = useStore($motion);
  const theme: Theme = mounted ? storeTheme : 'system';
  const motion: Motion | null = mounted ? storeMotion : null;

  // 시험용: 이 섬이 몇 번 살아났는지(마운트) 센다
  useEffect(() => {
    const lab = ((window as any).__lab ??= {});
    lab.settingsMounts = (lab.settingsMounts ?? 0) + 1;
    lab.settingsLive = (lab.settingsLive ?? 0) + 1;
    return () => void (lab.settingsLive -= 1);
  }, []);

  const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];

  return (
    <div className="flex flex-wrap items-center gap-3 text-sm" data-testid="settings">
      <button
        type="button"
        className="rounded border border-current/30 px-2 py-1"
        onClick={() => $theme.set(next)}
        aria-label={`테마: ${THEME_LABEL[theme]}. 누르면 ${THEME_LABEL[next]}`}
        data-testid="theme-toggle"
      >
        테마 {THEME_LABEL[theme]}
      </button>
      <fieldset className="flex items-center gap-2">
        <legend className="sr-only">움직임</legend>
        <span aria-hidden="true">움직임</span>
        {MOTIONS.map((m) => (
          <label key={m.value} className="flex items-center gap-1">
            <input
              type="radio"
              name="motion"
              value={m.value}
              checked={motion === m.value}
              onChange={() => setMotion(m.value)}
              data-testid={`motion-${m.value}`}
            />
            {m.label}
          </label>
        ))}
      </fieldset>
    </div>
  );
}
