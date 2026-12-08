// 시험용 글 3개. 일반적인 공부 내용이고, 본문은 스크롤 확인용으로 길게 늘린다.

export interface Post {
  slug: string;
  title: string;
  summary: string;
  date: string;
  code: { lang: string; text: string };
  sections: { heading: string; body: string[] }[];
}

const filler = (topic: string) => [
  `${topic}를 처음 볼 때는 큰 그림부터 잡는 편이 좋다. 세부 규칙을 외우기 전에 어떤 문제를 풀려고 생긴 것인지 먼저 적어 두면, 나중에 예외를 만났을 때 덜 헤맨다.`,
  `실제 코드에서 ${topic}가 어떻게 쓰이는지 작은 예제를 만들어 직접 돌려 본다. 문서의 예제를 그대로 따라 하는 것보다, 값 하나를 바꿔 보고 결과가 왜 달라졌는지 설명해 보는 것이 더 오래 남는다.`,
  `자주 틀리는 부분은 따로 모아 둔다. 같은 실수를 두 번 하면 그 자리에 짧은 메모를 남기고, 세 번째에는 테스트로 만든다.`,
  `마지막으로 오늘 정리한 내용을 다른 사람에게 설명한다고 생각하고 세 문장으로 줄여 본다. 줄이지 못하는 부분이 아직 이해하지 못한 부분이다.`,
];

function sectionsFor(topic: string, headings: string[]) {
  return headings.map((heading) => ({ heading, body: filler(topic) }));
}

export const posts: Post[] = [
  {
    slug: 'browser-rendering',
    title: '브라우저가 화면을 그리는 순서',
    summary: 'HTML을 받아 픽셀이 되기까지: 파싱, 스타일, 레이아웃, 페인트, 합성.',
    date: '2026-11-02',
    code: {
      lang: 'js',
      text: `// 레이아웃을 읽고 쓰기를 섞으면 강제 리플로가 생긴다\nconst boxes = document.querySelectorAll('.box');\nconst widths = [...boxes].map((b) => b.offsetWidth); // 읽기 먼저\nboxes.forEach((b, i) => {\n  b.style.width = widths[i] * 2 + 'px'; // 쓰기는 나중에\n});`,
    },
    sections: sectionsFor('렌더링 순서', ['파싱과 DOM', '스타일 계산', '레이아웃', '페인트', '합성', '정리']),
  },
  {
    slug: 'css-grid-basics',
    title: 'CSS 그리드 기초 정리',
    summary: '행과 열, 영역 이름, 자동 배치까지 한 번에 훑어보기.',
    date: '2026-11-09',
    code: {
      lang: 'css',
      text: `.layout {\n  display: grid;\n  grid-template-columns: 240px 1fr;\n  grid-template-areas: 'side main';\n  gap: 1.5rem;\n}\n.layout > aside { grid-area: side; }\n.layout > main { grid-area: main; }`,
    },
    sections: sectionsFor('그리드', ['줄과 칸', '영역 이름', '자동 배치', 'fr 단위', '반응형', '정리']),
  },
  {
    slug: 'event-loop',
    title: '자바스크립트 이벤트 루프',
    summary: '콜 스택, 태스크, 마이크로태스크가 도는 순서를 예제로 확인한다.',
    date: '2026-11-16',
    code: {
      lang: 'js',
      text: `console.log('1');\nsetTimeout(() => console.log('4'), 0);\nPromise.resolve().then(() => console.log('3'));\nconsole.log('2');\n// 출력: 1, 2, 3, 4`,
    },
    sections: sectionsFor('이벤트 루프', ['콜 스택', '태스크 큐', '마이크로태스크', '렌더링 시점', '자주 하는 실수', '정리']),
  },
];
