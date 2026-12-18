// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 분석 사진 미리보기 스타일 (Figma `147:275` · `267:337`)
// 📍 이 파일: apps/web/src/features/cat-analyses/components/AnalysisPhoto.css.ts
// 🔨 상태: 좌표는 Figma 그대로(칸 260×260, 괄호 26×4 · 안쪽 14). 🐾 위치는 칸 기준으로 옮겨 적었다.
//   스캔 줄은 시안의 한 장면(빛 128 · 줄 161)을 기준으로 위아래로 오간다(💡 움직임 속도 2.4초는 시안에 없어 정한 값).
// ══════════════════════════════════════════════════════════════
import { keyframes, style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

const BOX = 260;
const INSET = 14;
const ARM = 26;
const THICK = 4;
const GLOW_HEIGHT = 34;
const LINE_HEIGHT = 3;

export const wrap = style({
  position: 'relative',
  width: BOX,
  height: BOX,
  margin: '0 auto',
});

export const paw = recipe({
  base: {
    position: 'absolute',
    lineHeight: 1.4,
    opacity: 0.9,
    userSelect: 'none',
  },
  variants: {
    position: {
      left: { left: -39, top: 18, fontSize: 24 },
      rightTop: { left: 275, top: 40, fontSize: 18 },
      rightBottom: { left: 271, top: 212, fontSize: 24 },
    },
  },
});

export const box = style({
  position: 'relative',
  width: BOX,
  height: BOX,
  overflow: 'hidden',
  borderRadius: vars.radius.r6,
  background: vars.color.bg.neutralWeak,
});

export const photo = recipe({
  base: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  variants: {
    tone: {
      scanning: {},
      muted: { opacity: 0.45 },
    },
  },
});

/** 스캔 빛 + 줄이 함께 위아래로 움직인다. 기준 위치는 시안의 빛 top 128 */
const scan = keyframes({
  '0%': { transform: `translateY(${-128 - GLOW_HEIGHT}px)` },
  '100%': { transform: `translateY(${BOX - 128}px)` },
});

const scanMotion = {
  animation: `${scan} 2.4s ease-in-out infinite alternate`,
  '@media': {
    '(prefers-reduced-motion: reduce)': { animation: 'none' },
  },
} as const;

export const scanGlow = style({
  position: 'absolute',
  left: 0,
  top: 128,
  width: '100%',
  height: GLOW_HEIGHT,
  // Figma `#FF660029`(주황 16%)
  background: 'rgba(255, 102, 0, 0.16)',
  ...scanMotion,
});

export const scanLine = style({
  position: 'absolute',
  left: 0,
  top: 128 + GLOW_HEIGHT - 1,
  width: '100%',
  height: LINE_HEIGHT,
  background: vars.color.bg.brandSolid,
  ...scanMotion,
});

/** 모서리마다 가로 · 세로 막대 둘을 ::before · ::after로 그린다 */
export const bracket = recipe({
  base: {
    position: 'absolute',
    width: ARM,
    height: ARM,
    selectors: {
      '&::before, &::after': {
        content: '""',
        position: 'absolute',
        borderRadius: 2,
        background: 'currentColor',
      },
      '&::before': { width: ARM, height: THICK },
      '&::after': { width: THICK, height: ARM },
    },
  },
  variants: {
    corner: {
      topLeft: {
        left: INSET,
        top: INSET,
        selectors: {
          '&::before': { left: 0, top: 0 },
          '&::after': { left: 0, top: 0 },
        },
      },
      topRight: {
        right: INSET,
        top: INSET,
        selectors: {
          '&::before': { right: 0, top: 0 },
          '&::after': { right: 0, top: 0 },
        },
      },
      bottomLeft: {
        left: INSET,
        bottom: INSET,
        selectors: {
          '&::before': { left: 0, bottom: 0 },
          '&::after': { left: 0, bottom: 0 },
        },
      },
      bottomRight: {
        right: INSET,
        bottom: INSET,
        selectors: {
          '&::before': { right: 0, bottom: 0 },
          '&::after': { right: 0, bottom: 0 },
        },
      },
    },
    tone: {
      scanning: { color: vars.color.bg.brandSolid },
      muted: { color: vars.color.fg.placeholder },
    },
  },
});
