// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 카드 기울이기 CSS 변수 이름
// 📍 이 파일: packages/cat-card/src/components/CatCard/tiltVars.ts
// 🔨 상태: useCardTilt가 값을 쓰고 CatCard.css.ts가 읽는다. 스타일 파일이 React를 불러오지 않도록 따로 둔다.
// ══════════════════════════════════════════════════════════════
export const TILT_VARS = {
  rotateX: '--cat-card-rotate-x',
  rotateY: '--cat-card-rotate-y',
  pointerX: '--cat-card-pointer-x',
  pointerY: '--cat-card-pointer-y',
  /** 0(쉬는 중) ~ 1(기울이는 중): 빛 · 무지개 진하기 */
  active: '--cat-card-active',
} as const;
