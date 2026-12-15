// ══════════════════════════════════════════════════════════════
// 👤 담당: E — src/index.ts
// 📍 이 파일: packages/theme/src/index.ts
// 🔨 상태: 색상·간격·모서리·글꼴 전역 변수를 내보냄(2026-12-15). reset(전역 기본 스타일) 포함.
// 🔗 협력 및 연결 — theme.css.ts, reset.css.ts, tokens/*.ts.
// 📚 근거 — 00 §4.1 토큰 및 Noto Sans KR; 새 색 금지.
//
// 사용법
// - 스타일: `import { vars } from '@gilnyang/theme';`
//   → `vars.color.fg.neutral`, `vars.dimension.x4`, `vars.spacingX.globalGutter`, `vars.radius.r3`, `vars.typography.fontFamily`
// - 원본 값이 꼭 필요할 때만(CSS 변수를 못 쓰는 곳): `colors`·`dimension`·`spacingX`·`spacingY`·`radius`·`typography`
// 이 파일을 import하면 theme.css.ts(:root 변수)와 reset.css.ts(전역 기본 스타일)가 함께 페이지에 들어간다.
export { vars } from './theme.css';
// 전역 기본 스타일. 내보내는 값은 없고 import만으로 CSS가 들어간다.
import './reset.css';
export { colors } from './tokens/colors';
export type { Colors } from './tokens/colors';
export { radius } from './tokens/radius';
export { dimension, spacingX, spacingY } from './tokens/spacing';
export { typography } from './tokens/typography';
