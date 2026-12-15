// ══════════════════════════════════════════════════════════════
// 👤 담당: E — src/tokens/spacing.ts
// 📍 이 파일: packages/theme/src/tokens/spacing.ts
// 🔨 상태: Figma '변수'의 Spacing 컬렉션 25개를 옮겨 적음(2026-12-15). 담당자 리뷰 필요.
// 🔗 협력 및 연결 — theme.css.ts가 이 값으로 :root CSS 변수를 만든다.
// 📚 근거 — Figma 길냥 파일 로컬 변수 'Spacing'(모드 1개: Value).
//
// 간격의 원본 값. 화면 스타일에서는 `vars.dimension.*`·`vars.spacingX.*`·`vars.spacingY.*`를 쓴다.
// - `dimension`: 기본 눈금(4px 단위). 키 숫자 × 4px = 값. 예: x4 = 16px, x0_5 = 2px
//   Figma `dimension/x0_5` → `dimension.x0_5` → CSS `--dimension-x0_5`
// - `spacingX`·`spacingY`: 용도별 이름. Figma에서 dimension을 가리키는 별칭이라 여기서도 dimension 값을 그대로 가져다 쓴다.
//   용도에 맞는 이름이 있으면 dimension보다 이 이름을 먼저 쓴다(나중에 값이 바뀌어도 이름은 그대로).
//   Figma `spacing-x/global-gutter` → `spacingX.globalGutter` → CSS `--spacing-x-global-gutter`

export const dimension = {
  x0_5: '2px',
  x1: '4px',
  x1_5: '6px',
  x2: '8px',
  x2_5: '10px',
  x3: '12px',
  x3_5: '14px',
  x4: '16px',
  x4_5: '18px',
  x5: '20px',
  x6: '24px',
  x7: '28px',
  x8: '32px',
  x9: '36px',
  x10: '40px',
  x12: '48px',
  x13: '52px',
  x14: '56px',
  x16: '64px',
} as const;

/** 가로 간격 */
export const spacingX = {
  /** 칩 사이 */
  betweenChips: dimension.x2,
  /** 화면 좌우 여백 */
  globalGutter: dimension.x4,
} as const;

/** 세로 간격 */
export const spacingY = {
  /** 컴포넌트 기본 */
  componentDefault: dimension.x3,
  /** 상단 내비게이션 ~ 제목 */
  navToTitle: dimension.x5,
  /** 화면 맨 아래 여백 */
  screenBottom: dimension.x14,
  /** 글자 줄 사이 */
  betweenText: dimension.x1_5,
} as const;
