// ══════════════════════════════════════════════════════════════
// 👤 담당: A — vanilla-extract 스타일 (MY 홈 · 로그아웃 · 탈퇴 모달)
// 📍 이 파일: apps/web/src/features/users/components/UsersPage.css.ts
// 🔨 상태: 구현(2026-12-29) — Figma `MY1`~`MY4` 값. 새 색 없음.
//    시안의 "normal" 줄 간격은 브라우저와 달라서 글자 크기별 줄 높이를 px로 고정했어요(16→19 · 14→17 · 13→16 · 20→24 · 22→26).
// 🔗 협력 및 연결 — MyHomeView.tsx · AccountModals.tsx
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

const gutter = vars.spacingX.globalGutter;

/* ───────── 헤더 ───────── */

export const header = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  height: 56,
  // 벨 터치 영역(40px)을 넓힌 만큼 오른쪽을 줄여서 벨 아이콘이 시안 위치(오른쪽 16px)에 놓여요.
  padding: `0 ${vars.dimension.x2} 0 ${gutter}`,
  background: vars.color.bg.layerDefault,
});

export const title = style({
  margin: 0,
  fontSize: 22,
  fontWeight: 700,
  lineHeight: '26px',
  color: vars.color.fg.neutral,
});

export const bellLink = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 40,
  height: 40,
  color: vars.color.fg.neutral,
});

/** 빨간 점: 지름 9px, 안쪽 빨강 6px + 바깥 흰 테두리 1.5px (Figma Ellipse) */
export const bellDot = style({
  position: 'absolute',
  top: 7,
  left: 21,
  boxSizing: 'border-box',
  width: 9,
  height: 9,
  borderRadius: vars.radius.full,
  border: `1.5px solid ${vars.color.bg.layerDefault}`,
  background: vars.color.bg.criticalSolid,
});

/* ───────── 프로필 ───────── */

export const profile = style({
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.dimension.x3,
  padding: `${vars.dimension.x5} ${gutter} 0`,
  // 프로필 아래 ~ 다음 요소 사이 35px
  marginBottom: 35,
  color: 'inherit',
  textDecoration: 'none',
});

export const avatar = style({
  position: 'relative',
  display: 'flex',
  flex: '0 0 auto',
  alignItems: 'center',
  justifyContent: 'center',
  width: 64,
  height: 64,
  overflow: 'hidden',
  borderRadius: vars.radius.full,
  background: vars.color.bg.brandWeak,
  fontSize: 30,
  lineHeight: '36px',
});

/** 사진이 있을 때 아바타 원을 가득 채워요(`SafeImage`의 바깥 영역 크기). */
export const avatarImage = style({
  width: '100%',
  height: '100%',
});

export const profileText = style({
  display: 'flex',
  flex: '1 1 0',
  flexDirection: 'column',
  alignItems: 'flex-start',
  minWidth: 0,
  // 사진(64px)보다 글 묶음(85px)이 길어서 사진 위쪽 기준 6px 아래에서 시작해요.
  marginTop: 6,
});

export const nickname = style({
  maxWidth: '100%',
  margin: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  fontSize: 20,
  fontWeight: 700,
  lineHeight: '24px',
  color: vars.color.fg.neutral,
});

export const roleBadge = recipe({
  base: {
    marginTop: 6,
    padding: '4px 10px',
    borderRadius: vars.radius.r3,
    fontSize: 12,
    fontWeight: 500,
    lineHeight: '14px',
  },
  variants: {
    role: {
      BUTLER: { background: vars.color.bg.neutralWeak, color: vars.color.fg.neutralMuted },
      GUARDIAN_BUTLER: {
        background: vars.color.bg.positiveWeak,
        color: vars.color.fg.positiveContrast,
      },
    },
  },
});

export const providerLine = style({
  margin: 0,
  marginTop: 10,
  fontSize: 14,
  fontWeight: 400,
  lineHeight: '17px',
  color: vars.color.fg.neutralMuted,
});

export const profileChevron = style({
  flex: '0 0 auto',
  // 사진 가운데 높이에 맞추고(위 22px) 오른쪽은 8px 더 안쪽이에요.
  marginTop: 22,
  marginRight: vars.dimension.x2,
  color: vars.color.fg.placeholder,
});

/* ───────── 승급 콜아웃 ───────── */

export const callout = recipe({
  base: {
    display: 'flex',
    alignItems: 'center',
    gap: vars.dimension.x3,
    boxSizing: 'border-box',
    // 콜아웃 아래 ~ 첫 메뉴 이름표 사이 28px
    margin: `0 ${gutter} 28px`,
    padding: `${vars.dimension.x3_5} ${vars.dimension.x4}`,
    borderRadius: vars.radius.r3,
    textDecoration: 'none',
  },
  variants: {
    tone: {
      positive: { background: vars.color.bg.positiveWeak, color: vars.color.fg.positiveContrast },
      // 시안(#FFF6E0 · #6F5210)에 가장 가까운 기존 warning 토큰이에요(새 색 추가 금지, 정책 00 §4.1).
      warning: { background: vars.color.bg.warningWeak, color: vars.color.fg.warningContrast },
      neutral: { background: vars.color.bg.neutralWeak, color: vars.color.fg.neutralMuted },
    },
  },
});

export const calloutEmoji = style({
  flex: '0 0 auto',
  fontSize: 22,
  lineHeight: '26px',
});

export const calloutText = style({
  display: 'flex',
  flex: '1 1 0',
  flexDirection: 'column',
  gap: vars.dimension.x0_5,
  minWidth: 0,
});

export const calloutTitle = style({
  margin: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '19px',
});

export const calloutDescription = style({
  margin: 0,
  fontSize: 14,
  fontWeight: 400,
  lineHeight: '17px',
});

/** 시안의 콜아웃 화살표는 세 색 모두 짙은 초록(#075445)이에요. */
export const calloutChevron = style({
  flex: '0 0 auto',
  color: vars.color.fg.positiveContrast,
});

/* ───────── 메뉴 ───────── */

export const sections = style({
  display: 'flex',
  flexDirection: 'column',
  // 한 묶음의 마지막 줄 아래 ~ 다음 이름표 사이 20px
  gap: vars.dimension.x5,
});

export const sectionLabel = style({
  margin: `0 ${gutter} 9px`,
  fontSize: 13,
  fontWeight: 500,
  lineHeight: '16px',
  color: vars.color.fg.neutralMuted,
});

export const row = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  boxSizing: 'border-box',
  width: '100%',
  height: 59,
  margin: 0,
  padding: `0 ${gutter}`,
  border: 0,
  background: 'none',
  font: 'inherit',
  fontSize: 16,
  fontWeight: 400,
  lineHeight: '19px',
  textAlign: 'left',
  textDecoration: 'none',
  color: vars.color.fg.neutral,
  cursor: 'pointer',
  selectors: {
    '&:active': { background: vars.color.bg.neutralMuted },
  },
});

export const rowChevron = style({
  flex: '0 0 auto',
  marginRight: vars.dimension.x1,
  color: vars.color.fg.placeholder,
});

/** `탈퇴하기`는 눈에 덜 띄게 작은 글씨예요. 위쪽 20px 여백이 윗줄과의 간격이에요. */
export const withdrawButton = style({
  display: 'block',
  margin: 0,
  padding: `${vars.dimension.x5} ${gutter}`,
  border: 0,
  background: 'none',
  font: 'inherit',
  fontSize: 13,
  fontWeight: 400,
  lineHeight: '16px',
  textAlign: 'left',
  color: vars.color.fg.neutralMuted,
  cursor: 'pointer',
});

/* ───────── 로딩 · 오류 (프로필 · 콜아웃 자리만) ───────── */

export const skeletonProfile = style({
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.dimension.x3,
  padding: `${vars.dimension.x5} ${gutter} 0`,
  marginBottom: 35,
});

export const skeletonText = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  marginTop: 6,
});

export const skeletonBadge = style({ marginTop: 6 });

export const skeletonProvider = style({ marginTop: 10 });

export const skeletonCallout = style({
  margin: `0 ${gutter} 28px`,
});

export const errorBlock = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.dimension.x3,
  margin: `${vars.dimension.x5} ${gutter} 28px`,
  padding: `${vars.dimension.x3_5} ${vars.dimension.x4}`,
  borderRadius: vars.radius.r3,
  background: vars.color.bg.neutralWeak,
  color: vars.color.fg.neutralMuted,
  fontSize: 14,
  lineHeight: '17px',
});

/* ───────── 탈퇴 모달 본문 ───────── */

/**
 * 시안은 제목 아래 8px에 네 줄이 붙어요. 공통 Modal은 제목 묶음과 `children` 사이가 16px이라
 * 위로 8px 당겨서 맞춰요. 줄마다 따로 줄바꿈해야 해서 `description` 한 문장 대신 문단 네 개로 그려요.
 */
export const withdrawLines = style({
  display: 'grid',
  marginTop: `calc(${vars.dimension.x2} * -1)`,
});

export const withdrawLine = style({
  margin: 0,
  fontSize: 15,
  fontWeight: 400,
  lineHeight: '22px',
  color: vars.color.fg.neutralMuted,
});
