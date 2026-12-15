// ══════════════════════════════════════════════════════════════
// 👤 담당: E — src/tokens/radius.ts
// 📍 이 파일: packages/theme/src/tokens/radius.ts
// 🔨 상태: Figma '변수'의 Radius 컬렉션 11개를 옮겨 적음(2026-12-15). 담당자 리뷰 필요.
// 🔗 협력 및 연결 — theme.css.ts가 이 값으로 :root CSS 변수를 만든다.
// 📚 근거 — Figma 길냥 파일 로컬 변수 'Radius'(모드 1개: Value).
//
// 모서리 둥글기의 원본 값. 화면 스타일에서는 `vars.radius.*`를 쓴다.
// - 키 숫자 × 4px = 값. 예: r5 = 20px(모달 모서리, 00 §4.2), r0_5 = 2px
// - `full`은 완전히 둥근 모양(알약·원)에 쓴다.
// - Figma `radius/r0_5` → `radius.r0_5` → CSS `--radius-r0_5`

export const radius = {
  r0_5: '2px',
  r1: '4px',
  r1_5: '6px',
  r2: '8px',
  r2_5: '10px',
  r3: '12px',
  r3_5: '14px',
  r4: '16px',
  r5: '20px',
  r6: '24px',
  full: '9999px',
} as const;
