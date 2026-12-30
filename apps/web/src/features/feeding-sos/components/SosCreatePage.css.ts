// ══════════════════════════════════════════════════════════════
// 👤 담당: D — SOS 작성 화면 스타일 (Figma `⑪` 84:2 · `⑪-2` 216:322 · `⑫` 84:126 · `⑭` 84:43)
// 📍 이 파일: apps/web/src/features/feeding-sos/components/SosCreatePage.css.ts
// 🔨 상태: 구현(2026-12-22) — Figma 값. 칩 테두리 #DCDEE3은 테마의 stroke.neutralWeak(흰 바탕에서 같은 색)를 써요. 대상 밥자리 카드 글자 · 사진 스타일(2026-12-30).
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

export const page = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  background: vars.color.bg.layerDefault,
});

// ── 헤더 (X + 가운데 제목, 높이 56) ──
export const header = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: 56,
  paddingInline: vars.spacingX.globalGutter,
});

/** 아이콘은 24px, 누르는 영역은 40px(바깥 여백 -8px로 자리는 그대로) */
export const closeButton = style({
  position: 'absolute',
  left: `calc(${vars.spacingX.globalGutter} - 8px)`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 40,
  height: 40,
  padding: 0,
  border: 'none',
  background: 'none',
  color: vars.color.fg.neutral,
  cursor: 'pointer',
});

export const closeIcon = style({ width: 24, height: 24 });

export const headerTitle = style({
  margin: 0,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: '24px',
  color: vars.color.fg.neutral,
});

// ── 본문 ──
export const content = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x6,
  padding: `${vars.dimension.x5} ${vars.spacingX.globalGutter}`,
  // 하단 고정 버튼(52) + 아래 여백(16) + 위 여백(16) + 안전 영역
  paddingBottom: 'calc(84px + env(safe-area-inset-bottom, 0px))',
});

export const section = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
});

export const sectionTitle = style({
  margin: 0,
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '22px',
  color: vars.color.fg.neutral,
});

// ── 대상 밥자리 카드 (Figma ⑪ 84:9, 불러오는 중 · 실패면 회색 자리) ──
export const spotCard = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.dimension.x3,
  padding: 14,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.neutralMuted,
});

export const spotThumb = style({
  position: 'relative',
  flexShrink: 0,
  overflow: 'hidden',
  width: 56,
  height: 56,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.neutralWeak,
});

export const spotTexts = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.dimension.x1,
  flex: 1,
  minWidth: 0,
});

export const spotName = style({
  margin: 0,
  overflow: 'hidden',
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '22px',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  color: vars.color.fg.neutral,
});

export const spotAddress = style({
  margin: 0,
  overflow: 'hidden',
  fontSize: 12,
  lineHeight: '16px',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  color: vars.color.fg.neutralMuted,
});

/** 글자 자리 표시 막대 (이름 22px 줄 · 주소 16px 줄) */
export const placeholderBar = recipe({
  base: {
    borderRadius: vars.radius.r1,
    background: vars.color.bg.neutralWeak,
  },
  variants: {
    size: {
      title: { width: 160, height: 18, marginBlock: 2 },
      sub: { width: 200, height: 12, marginBlock: 2 },
    },
  },
});

// ── 선택 칩 (Figma Chip/Select 40) ──
export const chipRow = style({
  display: 'flex',
  gap: vars.dimension.x2,
});

export const chip = recipe({
  base: {
    flex: '1 0 0',
    minWidth: 0,
    height: 40,
    paddingInline: vars.dimension.x4,
    border: `1px solid ${vars.color.stroke.neutralWeak}`,
    borderRadius: vars.radius.full,
    background: vars.color.bg.layerDefault,
    fontFamily: 'inherit',
    fontSize: 14,
    fontWeight: 500,
    lineHeight: '19px',
    color: vars.color.fg.neutral,
    whiteSpace: 'nowrap',
    cursor: 'pointer',
    selectors: {
      '&:disabled': {
        borderColor: 'transparent',
        background: vars.color.bg.neutralWeak,
        color: vars.color.fg.placeholder,
        cursor: 'default',
      },
    },
  },
  variants: {
    selected: {
      true: {
        borderColor: vars.color.fg.brand,
        background: vars.color.bg.brandWeak,
        fontWeight: 700,
        color: vars.color.fg.brandContrast,
      },
      false: {},
    },
  },
  defaultVariants: { selected: false },
});

export const slotGuide = style({
  margin: 0,
  fontSize: 12,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
});

// ── 메모 ──
export const memoBox = style({
  display: 'flex',
  flexDirection: 'column',
  height: 140,
  padding: `14px ${vars.dimension.x4}`,
  border: `1px solid ${vars.color.stroke.neutralWeak}`,
  borderRadius: vars.radius.r3,
  selectors: {
    // 안의 textarea에 포커스가 오면 상자 테두리를 진하게 (돌봄 메모와 같은 방식)
    '&:focus-within': { borderColor: vars.color.stroke.neutralContrast },
  },
});

export const memoInput = style({
  flex: 1,
  width: '100%',
  padding: 0,
  border: 'none',
  background: 'none',
  fontFamily: 'inherit',
  fontSize: 14,
  lineHeight: '19px',
  color: vars.color.fg.neutral,
  resize: 'none',
  '::placeholder': { color: vars.color.fg.placeholder },
  selectors: {
    '&:focus-visible': { outline: 'none' },
  },
});

export const memoCounter = style({
  margin: 0,
  fontSize: 12,
  lineHeight: '16px',
  textAlign: 'right',
  color: vars.color.fg.placeholder,
});

export const notice = style({
  margin: 0,
  fontSize: 12,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
});

// ── 하단 고정 버튼 (TabBar와 같은 배치 방식) ──
export const ctaDock = style({
  position: 'fixed',
  zIndex: 10,
  right: 0,
  bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
  left: 0,
  display: 'flex',
  justifyContent: 'center',
  paddingInline: vars.spacingX.globalGutter,
  pointerEvents: 'none',
});

export const ctaInner = style({
  width: '100%',
  maxWidth: '408px',
  pointerEvents: 'auto',
});

// ── 날짜 시트 (⑫) ──
/** BottomSheet 기본 제목은 18px이라 숨기고, Figma 22px 제목을 직접 그려요. */
export const sheetTitle = style({
  margin: `0 0 ${vars.dimension.x3}`,
  fontSize: 22,
  fontWeight: 700,
  lineHeight: '30px',
  color: vars.color.fg.neutral,
});
