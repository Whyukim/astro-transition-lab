// @barba/core 2.10.3은 package.json의 types 경로가 실제로 없다(dist/core/src/typings). 쓰는 만큼만 선언한다
declare module '@barba/core' {
  type Hook = (data?: any) => void | Promise<void>;
  const barba: {
    init(options: Record<string, unknown>): void;
    hooks: Record<'leave' | 'afterLeave' | 'beforeEnter' | 'after', (fn: Hook) => void>;
  };
  export default barba;
}
