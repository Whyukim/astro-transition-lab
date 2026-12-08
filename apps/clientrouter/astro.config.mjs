import { defineLabConfig } from '@lab/shared/config';
import { NO_VT_SCRIPT } from './src/transitions/no-view-transition.mjs';

// CR_VT=native 이면 꼼수 없이 공식 설정만 쓴다(View Transition API가 불리는지 확인용)
export default defineLabConfig({
  app: 'clientrouter',
  inlineScripts: process.env.CR_VT === 'native' ? [] : [NO_VT_SCRIPT],
});
