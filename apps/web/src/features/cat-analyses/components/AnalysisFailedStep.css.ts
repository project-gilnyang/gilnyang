// ══════════════════════════════════════════════════════════════
// 👤 담당: B — ㉜-2 · ㉜-3 실패 화면 스타일 (Figma `267:332` · `267:384`)
// 📍 이 파일: apps/web/src/features/cat-analyses/components/AnalysisFailedStep.css.ts
// 🔨 상태: 사진 칸은 두 화면 모두 top 230. ㉜-2는 설명이 세 줄이라 사진 위 간격이 좁다.
//   버튼 두 개(간격 12)는 본문 끝에 둔다(00 §4.2).
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

export const screen = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  paddingBottom: vars.dimension.x6,
  background: vars.color.bg.layerDefault,
});

export const intro = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 9,
  padding: `28px ${vars.dimension.x4} 0`,
  textAlign: 'center',
});

export const heading = style({
  margin: 0,
  fontSize: 24,
  fontWeight: 700,
  lineHeight: 1.35,
  color: vars.color.fg.neutral,
});

export const description = style({
  margin: 0,
  fontSize: 14,
  lineHeight: 1.4,
  color: vars.color.fg.neutralMuted,
});

/** 설명 끝에서 사진까지: ㉜-2(세 줄) 약 13px, ㉜-3(한 줄) 약 52px → 두 화면 모두 사진 top 230 */
export const photo = recipe({
  variants: {
    kind: {
      recognition: { marginTop: 13 },
      error: { marginTop: 52 },
    },
  },
});

export const bottom = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x3,
  marginTop: 'auto',
  padding: `${vars.dimension.x8} ${vars.dimension.x4} 0`,
});
