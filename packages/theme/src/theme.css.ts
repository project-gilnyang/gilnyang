// ══════════════════════════════════════════════════════════════
// 👤 담당: E — src/theme.css.ts
// 📍 이 파일: packages/theme/src/theme.css.ts
// 🔨 상태: 색상·간격·모서리·글꼴 전역 변수 작성(2026-12-15). Figma Layout 변수와 reset은 미구현.
// 🔗 협력 및 연결 — tokens/*.ts(원본 값), index.ts(내보내기). web·admin의 layout.tsx가 이 패키지를 import한다.
// 📚 근거 — 00 §4.1 색 · 글자, 07 프론트엔드 기술 스택(vanilla-extract), Figma 변수 'Color'·'Spacing'·'Radius'·'Typography'.
//
// vanilla-extract로 전역 CSS 변수를 만든다.
// - 빌드하면 아래와 같은 CSS가 생긴다.
//     :root { --color-fg-neutral: #1A1C20; --dimension-x4: 16px; --radius-r2: 8px; ... }
// - 스타일 파일(*.css.ts)에서는 `vars`로 쓴다. 자동 완성이 되고 오타는 타입 오류가 난다.
//     import { vars } from '@gilnyang/theme';
//     export const title = style({
//       color: vars.color.fg.neutral, //            → var(--color-fg-neutral)
//       padding: vars.spacingX.globalGutter, //     → var(--spacing-x-global-gutter)
//       borderRadius: vars.radius.r3, //            → var(--radius-r3)
//       fontFamily: vars.typography.fontFamily, //  → var(--typography-font-family)
//     });
// - createGlobalThemeContract로 변수 이름을 고정했다(해시가 붙지 않음).
//   그래서 개발자 도구에서 이름을 읽기 쉽고, 필요하면 일반 CSS에서도 var(--color-…)로 쓸 수 있다.
// - 맨 위 키 + 하위 키가 CSS 변수 이름이 된다. Figma 변수 이름(예: `spacing-x/global-gutter`)과 같아지도록
//   맨 위 키를 정했다. 색만 Figma 이름에 앞부분이 없어 `color-`를 붙였다.
import { createGlobalTheme, createGlobalThemeContract } from '@vanilla-extract/css';

import { colors } from './tokens/colors';
import { radius } from './tokens/radius';
import { dimension, spacingX, spacingY } from './tokens/spacing';
import { typography } from './tokens/typography';

/** 'neutralMuted' → 'neutral-muted' */
const toKebab = (key: string) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

const tokens = { color: colors, dimension, spacingX, spacingY, radius, typography };

/** CSS 변수 참조 모음. 예: vars.color.fg.neutral === 'var(--color-fg-neutral)' */
export const vars = createGlobalThemeContract(tokens, (_value, path) =>
  path.map(toKebab).join('-'),
);

// :root에 실제 값을 넣는다. 이 파일이 import되면 CSS가 페이지에 포함된다.
createGlobalTheme(':root', vars, tokens);
