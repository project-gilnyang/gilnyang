// ══════════════════════════════════════════════════════════════
// 👤 담당: E — vanilla-extract 스타일
// 📍 이 파일: packages/ui/src/components/Button/Button.css.ts
// 🔨 상태: 공통 Button 스타일 — 색은 theme 토큰만 사용.
// 🔗 협력 및 연결 — Button.tsx, packages/theme.
// ══════════════════════════════════════════════════════════════
import { recipe } from '@vanilla-extract/recipes';
import { keyframes, style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

const spin = keyframes({
  to: { transform: 'rotate(360deg)' },
});

// Figma Button/CTA·Loading(999:868)은 로딩 배경 #FFB894지만 theme에 해당 토큰이 없고 정책 05 §3.1(새 색 없음)에 따라 기존 배경 유지 (2026-12-30 사용자 결정). 스피너 20px·흰색은 Figma와 같음

export const button = recipe({
  base: {
    appearance: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: vars.dimension.x2,
    border: 0,
    fontFamily: vars.typography.fontFamily,
    fontWeight: 700,
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'background-color 120ms ease, color 120ms ease',
  },
  variants: {
    variant: {
      primary: {
        background: vars.color.bg.brandSolid,
        color: vars.color.fg.onBrandSolid,
        '@media': {
          '(hover: hover)': {
            selectors: {
              '&:not(:disabled):hover': { background: vars.color.bg.brandSolidPressed },
            },
          },
        },
        selectors: { '&:not(:disabled):active': { background: vars.color.bg.brandSolidPressed } },
      },
      secondary: {
        background: vars.color.bg.neutralWeak,
        color: vars.color.fg.neutral,
        '@media': {
          '(hover: hover)': {
            selectors: {
              '&:not(:disabled):hover': { background: vars.color.bg.neutralWeakPressed },
            },
          },
        },
        selectors: { '&:not(:disabled):active': { background: vars.color.bg.neutralWeakPressed } },
      },
      neutral: {
        background: vars.color.bg.neutralSolid,
        color: vars.color.fg.onNeutralSolid,
        '@media': {
          '(hover: hover)': {
            selectors: {
              '&:not(:disabled):hover': { background: vars.color.bg.neutralSolidPressed },
            },
          },
        },
        selectors: { '&:not(:disabled):active': { background: vars.color.bg.neutralSolidPressed } },
      },
      danger: {
        background: vars.color.bg.criticalSolid,
        color: vars.color.fg.onCriticalSolid,
        '@media': {
          '(hover: hover)': {
            selectors: {
              '&:not(:disabled):hover': { background: vars.color.bg.criticalSolidPressed },
            },
          },
        },
        selectors: {
          '&:not(:disabled):active': { background: vars.color.bg.criticalSolidPressed },
        },
      },
      positive: {
        background: vars.color.bg.positiveSolid,
        color: vars.color.fg.onBrandSolid,
      },
      dangerSubtle: {
        background: vars.color.bg.neutralWeak,
        color: vars.color.fg.critical,
        '@media': {
          '(hover: hover)': {
            selectors: {
              '&:not(:disabled):hover': { background: vars.color.bg.neutralWeakPressed },
            },
          },
        },
        selectors: { '&:not(:disabled):active': { background: vars.color.bg.neutralWeakPressed } },
      },
    },
    size: {
      md: { height: '44px', paddingInline: vars.dimension.x4, borderRadius: vars.radius.r3 },
      lg: {
        height: vars.dimension.x13,
        paddingInline: vars.dimension.x4,
        borderRadius: vars.radius.r3,
      },
    },
    appearance: {
      web: { fontSize: 18, lineHeight: '24px' },
      admin: {
        fontSize: 15,
        lineHeight: '20px',
        paddingInline: vars.dimension.x5,
        borderRadius: vars.radius.r2_5,
      },
    },
    fullWidth: {
      true: { width: '100%' },
      false: { width: 'auto' },
    },
    disabled: {
      true: {
        background: vars.color.bg.disabled,
        color: vars.color.fg.placeholder,
        cursor: 'not-allowed',
        selectors: { '&:hover, &:active': { background: vars.color.bg.disabled } },
      },
      false: {},
    },
    loading: {
      true: {
        cursor: 'wait',
        selectors: { '&[aria-busy="true"]:disabled': { cursor: 'wait' } },
      },
      false: {},
    },
  },
  defaultVariants: {
    variant: 'primary',
    size: 'lg',
    appearance: 'web',
    fullWidth: false,
    disabled: false,
    loading: false,
  },
});

export const spinner = style({
  width: 20,
  height: 20,
  flex: '0 0 auto',
  border: `2px solid currentColor`,
  borderRightColor: 'transparent',
  borderRadius: vars.radius.full,
  animation: `${spin} 700ms linear infinite`,
  '@media': {
    '(prefers-reduced-motion: reduce)': {
      animation: 'none',
      borderRightColor: 'currentColor',
      borderTopColor: 'transparent',
    },
  },
});
