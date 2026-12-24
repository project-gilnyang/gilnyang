// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 승급 B Step 3(증빙 제출) 스타일
// 📍 이 파일: apps/web/src/features/guardian/components/EvidenceStep.css.ts
// 🔨 상태: 구현(2026-12-24) — Figma `99:75` · `99:110` · `101:2` 값. 이 단계만 좌우 여백 16 · 묶음 간격 24예요.
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const content = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x6,
  padding: `25px ${vars.spacingX.globalGutter}`,
  paddingBottom: 'calc(84px + env(safe-area-inset-bottom, 0px))',
});

export const title = style({
  margin: 0,
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '22px',
  color: vars.color.fg.neutral,
});

export const section = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x3,
});

export const label = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x1,
});

export const labelTitle = style({
  margin: 0,
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '22px',
  color: vars.color.fg.neutral,
});

export const labelText = style({
  margin: 0,
  fontSize: 13,
  lineHeight: '18px',
  color: vars.color.fg.neutralMuted,
});

// ── 참고 사진 2 × 2 (높이 100, 모서리 14) ──
export const examples = style({
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: vars.dimension.x3,
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

export const example = style({
  position: 'relative',
  height: 100,
  overflow: 'hidden',
  borderRadius: 14,
});

export const exampleImage = style({ objectFit: 'cover' });

/** 아래쪽을 어둡게 해 흰 글자가 보이게 (Figma: 위 44부터 투명 → 검정 55%) */
export const exampleShade = style({
  position: 'absolute',
  right: 0,
  bottom: 0,
  left: 0,
  height: 56,
  background: 'linear-gradient(to bottom, rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.55))',
});

export const exampleLabel = style({
  position: 'absolute',
  bottom: 8,
  left: 10,
  fontSize: 12,
  fontWeight: 700,
  lineHeight: '16px',
  color: vars.color.fg.onBrandSolid,
});

export const uploader = style({ paddingTop: vars.dimension.x2 });

export const fullNotice = style({
  margin: 0,
  fontSize: 12,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
});

// ── 소개 입력 (높이 140, 평소 1px 회색 · 입력 중 2px 검정) ──
export const introSection = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x2_5,
});

export const introBox = style({
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  height: 140,
  padding: `${vars.dimension.x3_5} ${vars.dimension.x4}`,
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.layerDefault,
  selectors: {
    '&:focus-within': {
      // 테두리가 굵어져도 글자가 움직이지 않게 안쪽 여백을 1px 줄여요.
      padding: `13px 15px`,
      border: `2px solid ${vars.color.fg.neutral}`,
    },
  },
});

export const textarea = style({
  flex: 1,
  width: '100%',
  padding: 0,
  border: 'none',
  outline: 'none',
  resize: 'none',
  background: 'transparent',
  color: vars.color.fg.neutral,
  fontFamily: 'inherit',
  fontSize: 14,
  lineHeight: '19px',
  selectors: { '&::placeholder': { color: vars.color.fg.placeholder } },
});

export const counter = style({
  margin: 0,
  fontSize: 12,
  lineHeight: '16px',
  color: vars.color.fg.placeholder,
  textAlign: 'right',
});
