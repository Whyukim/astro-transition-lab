// 글 페이지 섬: 읽기 진행 막대.
// 페이지를 바꿔 끼운 뒤 이 섬이 다시 살아나는지가 이 실험의 가장 중요한 질문이다.
import { useEffect, useState } from 'react';

export default function ReadingProgress() {
  const [ratio, setRatio] = useState(0);

  useEffect(() => {
    // 시험용 숫자: 살아난 횟수와 지금 살아 있는 개수
    const lab = ((window as any).__lab ??= {});
    lab.progressMounts = (lab.progressMounts ?? 0) + 1;
    lab.progressLive = (lab.progressLive ?? 0) + 1;

    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      setRatio(max > 0 ? Math.min(1, scrollY / max) : 0);
    };
    update();
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    return () => {
      lab.progressLive -= 1;
      removeEventListener('scroll', update);
      removeEventListener('resize', update);
    };
  }, []);

  return (
    <div
      className="fixed inset-x-0 top-0 z-50 h-1 origin-left bg-[var(--color-accent)]"
      style={{ transform: `scaleX(${ratio})` }}
      role="progressbar"
      aria-label="읽은 정도"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(ratio * 100)}
      data-testid="reading-progress"
    />
  );
}
