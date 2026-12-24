// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A5` 점검 설정 화면 스타일
// 📍 이 파일: apps/admin/src/features/maintenance/components/MaintenancePage.css.ts
// 🔨 상태: 구현(2026-12-24) — Figma `A5` `646:811` 값을 theme 토큰(`vars.*`)으로 옮김(새 색 없음)
// 🔗 협력 및 연결 — MaintenancePage.tsx·MaintenanceForm.tsx·MaintenancePreview.tsx
// 📚 근거 — Figma `A5` `646:811`, 00 §4.1(새 색 추가 금지)
//
// 시안과 토큰이 정확히 맞지 않는 곳(각 줄 주석 참고)은 가장 가까운 토큰을 썼어요.
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

const { color, radius, dimension: space } = vars;

// ── 페이지 머리말(제목 + 설명) ─────────────────────────────────
export const header = style({
  display: 'grid',
  gap: space.x1_5, // 6
  minHeight: 56,
  marginBottom: space.x10, // 40
});

export const title = style({
  margin: 0,
  fontSize: 26,
  fontWeight: 700,
  lineHeight: '31px',
  color: color.fg.neutral,
});

export const subtitle = style({
  margin: 0,
  fontSize: 15,
  lineHeight: '18px',
  color: color.fg.neutralMuted,
});

// ── 두 칸(왼쪽 설정 640 · 오른쪽 미리보기 456) ──────────────────────
export const content = style({
  display: 'grid',
  // 시안은 1440 화면 기준이에요. 화면이 좁으면(최소 1280) 두 칸이 같이 줄어들게 minmax(0, …)로 둬요.
  gridTemplateColumns: 'minmax(0, 640px) minmax(0, 456px)',
  gap: space.x6, // 24
  alignItems: 'start',
});

const panel = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space.x4, // 16
  boxSizing: 'border-box',
  padding: space.x6, // 24
  background: color.bg.layerDefault,
  border: `1px solid ${color.stroke.neutralWeak}`,
  borderRadius: radius.r4, // 16
});

export const settingsPanel = style([panel]);
export const previewPanel = style([panel]);

export const panelTitle = style({
  margin: 0,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: 'normal',
  color: color.fg.neutral,
});

// ── "지금 점검 중" 안내 ───────────────────────────────────────
export const activeNotice = style({
  margin: 0,
  padding: `${space.x3} ${space.x4}`, // 12 16
  borderRadius: radius.r3, // 12
  // 시안은 #FFF6E0 / #6F5210이에요. 토큰에 같은 값이 없어 가장 가까운 warning 색을 썼어요(글자는 조금 더 짙어요).
  background: color.bg.warningWeak,
  color: color.fg.warningContrast,
  fontSize: 14,
  lineHeight: '21px',
});

// ── 켜기/끄기 줄 ─────────────────────────────────────────────
export const toggleRow = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space.x4,
  paddingBlock: space.x1, // 4
});

export const toggleLabel = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space.x1, // 4
});

export const toggleTitle = style({
  fontSize: 16,
  fontWeight: 700,
  lineHeight: 'normal',
  color: color.fg.neutral,
});

export const toggleDescription = style({
  fontSize: 13,
  lineHeight: 'normal',
  color: color.fg.neutralMuted,
});

/** 스위치 바탕(48×28). 켜짐은 브랜드 주황, 꺼짐은 회색이에요(꺼짐 색은 시안에 없어 제가 정했어요). */
export const switchTrack = style({
  position: 'relative',
  flexShrink: 0,
  width: 48,
  height: 28,
  padding: 0,
  border: 'none',
  borderRadius: radius.full,
  background: color.fg.disabled,
  cursor: 'pointer',
  selectors: {
    '&[aria-checked="true"]': { background: color.bg.brandSolid },
    '&:disabled': { cursor: 'default', opacity: 0.6 },
    '&:focus-visible': { outline: `2px solid ${color.stroke.focusRing}`, outlineOffset: 2 },
  },
  '@media': {
    '(prefers-reduced-motion: no-preference)': {
      transition: 'background-color 0.2s ease',
    },
  },
});

/** 스위치 동그라미(24). 꺼짐은 왼쪽, 켜짐은 오른쪽 끝에서 2px 안쪽이에요. */
export const switchKnob = style({
  position: 'absolute',
  top: 2,
  left: 2,
  width: 24,
  height: 24,
  borderRadius: radius.full,
  background: color.fg.onBrandSolid,
  selectors: {
    '[aria-checked="true"] > &': { transform: 'translateX(20px)' },
  },
  '@media': {
    '(prefers-reduced-motion: no-preference)': {
      transition: 'transform 0.2s ease',
    },
  },
});

// ── 입력칸 ──────────────────────────────────────────────────
export const times = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
  gap: space.x6, // 24
});

export const field = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space.x2, // 8
  minWidth: 0,
});

export const label = style({
  fontSize: 14,
  fontWeight: 700,
  lineHeight: 'normal',
  color: color.fg.neutral,
});

const input = style({
  boxSizing: 'border-box',
  width: '100%',
  padding: `${space.x3} ${space.x3_5}`, // 12 14
  background: color.bg.layerDefault,
  border: `1px solid ${color.stroke.neutralWeak}`,
  borderRadius: radius.r2_5, // 10
  fontFamily: 'inherit',
  fontSize: 15,
  lineHeight: '22px',
  color: color.fg.neutral,
  selectors: {
    '&::placeholder': { color: color.fg.placeholder },
    // 공지 작성 폼(E)과 같은 포커스 색이에요.
    '&:focus': { outline: 'none', borderColor: color.stroke.neutralContrast },
    '&[aria-invalid="true"]': { borderColor: color.stroke.criticalSolid },
    '&:read-only': { background: color.bg.neutralMuted },
  },
});

export const dateInput = style([input, { height: space.x12 }]); // 48

/**
 * 달력을 코드로 열 수 있는 브라우저에서는 달력 아이콘을 숨겨요(아이콘이 좁은 폭에서 날짜 글자를 가리기 때문).
 * 대신 칸을 누르면 달력이 열려요(MaintenanceForm의 openPicker).
 */
export const dateInputIconHidden = style([
  dateInput,
  {
    cursor: 'pointer',
    selectors: {
      '&::-webkit-calendar-picker-indicator': { display: 'none' },
    },
  },
]);
export const messageInput = style([
  input,
  { height: 96, minHeight: 96, resize: 'vertical', overflowWrap: 'anywhere' },
]);

export const counter = style({
  textAlign: 'right',
  fontSize: 12,
  lineHeight: 'normal',
  color: color.fg.neutralMuted,
});

export const hint = style({
  margin: 0,
  fontSize: 13,
  lineHeight: '20px',
  color: color.fg.neutralMuted,
});

export const hintStrong = style({ fontWeight: 700, color: color.fg.neutral });

/** 시간 칸 아래 경고(한쪽만 입력)예요. 시안에 없는 문구라 제가 추가했어요. */
export const warningText = style([hint, { color: color.fg.warningContrast, fontWeight: 500 }]);

export const errorText = style({
  margin: 0,
  fontSize: 13,
  lineHeight: '20px',
  color: color.fg.critical,
});

export const actions = style({
  display: 'flex',
  justifyContent: 'flex-end',
});

export const submitButton = style({ minWidth: 140 });

// ── 오른쪽 미리보기(사용자 `㊽-1` 점검 화면을 약 0.62배로 줄인 모습) ─────────
export const previewStage = style({
  display: 'flex',
  justifyContent: 'center',
});

export const phone = style({
  boxSizing: 'border-box',
  width: 266.6,
  height: 577.84,
  paddingTop: 185,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  overflow: 'hidden',
  background: color.bg.layerDefault,
  border: `1px solid ${color.stroke.neutralWeak}`,
  borderRadius: radius.r4,
});

export const previewEmoji = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 59.52,
  height: 59.52,
  borderRadius: radius.full,
  background: color.bg.neutralWeak,
  fontSize: 27.28,
  lineHeight: 'normal',
});

export const previewTitle = style({
  width: 198.4,
  margin: 0,
  marginTop: 9.92,
  textAlign: 'center',
  fontSize: 12.4,
  fontWeight: 700,
  lineHeight: 'normal',
  color: color.fg.neutral,
});

export const previewMessage = style({
  width: 198.4,
  margin: 0,
  marginTop: 9.92,
  textAlign: 'center',
  fontSize: 12,
  lineHeight: 'normal',
  color: color.fg.neutralMuted,
  whiteSpace: 'pre-line', // 기본 문구의 줄바꿈(\n)을 그대로 보여 줘요.
  overflowWrap: 'anywhere',
});

export const previewTimeBox = style({
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 3.72,
  width: 198.4,
  marginTop: space.x1, // 4
  padding: `9.92px ${space.x3}`, // 9.92 12.4 → 12(가까운 토큰)
  borderRadius: 7.44,
  background: color.bg.neutralMuted,
  textAlign: 'center',
  fontSize: 12,
  lineHeight: 'normal',
});

export const previewTimeLabel = style({
  margin: 0,
  fontWeight: 500,
  color: color.fg.neutralMuted,
});

export const previewTimeValue = style({
  margin: 0,
  fontWeight: 700,
  color: color.fg.neutral,
});

// ── 불러오는 중 · 불러오기 실패 ──────────────────────────────────
export const loadError = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: space.x4,
});

export const loadErrorText = style({
  margin: 0,
  fontSize: 15,
  lineHeight: '22px',
  color: color.fg.neutralMuted,
});
