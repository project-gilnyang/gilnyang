// ══════════════════════════════════════════════════════════════
// 👤 담당: B — CatCard 스타일 (vanilla-extract)
// 📍 이 파일: packages/cat-card/src/components/CatCard/CatCard.css.ts
// 🔨 상태: Figma `191:325`(햇살) · `191:366`(풀숲) · `191:407`(물가) · `191:448`(달빛) · `191:489`(레어) 기준.
//   카드는 358×500 고정이라 Figma 좌표를 그대로 쓴다.
//   속성 그라데이션 · 금속 띠 · 홀로그램 색은 theme 토큰 `vars.color.card.*`(palette.ts에서 묶음).
//   레어 바탕은 Figma의 배경 이미지 대신 홀로그램 그라데이션을 쓴다(2026-12-18 결정).
//   theme 토큰과 같은 색(글자 · 현장인증 칩 · 인기 배지)은 토큰을 쓴다.
// 📚 근거 — 02 §4.2 · §6.10.
// ══════════════════════════════════════════════════════════════
import { keyframes, style, styleVariants } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '@gilnyang/theme';

import type { CatAttribute } from '../../types';
import {
  ATTRIBUTE_PALETTE,
  attributeCardGradient,
  ATTRIBUTES,
  attributeGradient,
  HOLO_GRADIENT,
  METAL,
  NAME_FONT_SIZE,
} from './palette';
import { TILT_VARS } from './tiltVars';

/** 4속성마다 같은 모양의 스타일을 만든다 */
function mapAttrs<T>(fn: (attribute: CatAttribute) => T): Record<CatAttribute, T> {
  return Object.fromEntries(ATTRIBUTES.map((a) => [a, fn(a)])) as Record<CatAttribute, T>;
}

const LABEL_TEXT = '#2A3038';

/** 레어 홀로그램이 천천히 흐르는 움직임 (CSS만, 02 §6.10). 움직임 줄이기 설정이면 멈춘다 */
const holoShift = keyframes({
  '0%': { backgroundPosition: '0% 50%' },
  '100%': { backgroundPosition: '100% 50%' },
});
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
/** 홀로그램이 한쪽 끝까지 흐르는 시간 (카드 바탕 · 아트 창 공통) */
const HOLO_DURATION = '3s';

/** 레어 카드 바탕: 무지개 위로 흰 빛줄기가 지나간다 */
const RARE_BACKGROUND = `linear-gradient(115deg, transparent 30%, rgba(255, 255, 255, 0.55) 45%, transparent 60%), ${HOLO_GRADIENT}`;

const CARD_W = 358;
const CARD_H = 500;

/** 카드 + 바깥 배지를 감싸는 틀 (배지가 카드 위로 나가도 잘리지 않게) */
export const wrapper = style({
  position: 'relative',
  width: CARD_W,
  height: CARD_H,
  flexShrink: 0,
});

export const card = recipe({
  base: {
    position: 'relative',
    width: CARD_W,
    height: CARD_H,
    overflow: 'hidden',
    borderRadius: 22,
    fontFamily: vars.typography.fontFamily,
    color: vars.color.fg.neutral,
    textAlign: 'left',
    // 기울이기 (useCardTilt가 변수 값을 바꾼다)
    vars: {
      [TILT_VARS.rotateX]: '0deg',
      [TILT_VARS.rotateY]: '0deg',
      [TILT_VARS.pointerX]: '50%',
      [TILT_VARS.pointerY]: '50%',
      [TILT_VARS.active]: '0',
    },
    transform: `perspective(900px) rotateX(var(${TILT_VARS.rotateX})) rotateY(var(${TILT_VARS.rotateY}))`,
    willChange: 'transform',
    // 카드 위 끌기는 기울이기로 쓴다(스크롤 · 지도 이동 막음, 2026-12-18 결정)
    touchAction: 'none',
    userSelect: 'none',
    WebkitUserSelect: 'none',
    WebkitTapHighlightColor: 'transparent',
  },
  variants: {
    attribute: mapAttrs((a) => ({
      background: attributeCardGradient(a),
    })),
    rare: {
      true: {
        backgroundImage: RARE_BACKGROUND,
        backgroundSize: '250% 250%, 200% 200%',
        animation: `${holoShift} ${HOLO_DURATION} ease-in-out infinite alternate`,
        '@media': { [REDUCED_MOTION]: { animation: 'none' } },
      },
      false: {},
    },
    pressable: {
      true: {
        cursor: 'pointer',
        selectors: {
          '&:focus-visible': {
            outline: `2px solid ${vars.color.stroke.focusRing}`,
            outlineOffset: 2,
          },
        },
      },
      false: {},
    },
  },
});

/** 본문 판 (일반: 속성 그라데이션 또는 bodyBgUrl / 레어: 금 테두리만) */
export const body = recipe({
  base: {
    position: 'absolute',
    left: 9,
    top: 9,
    width: 340,
    height: 482,
    borderRadius: 15,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  },
  variants: {
    attribute: mapAttrs((a) => ({
      backgroundColor: ATTRIBUTE_PALETTE[a].bodyMid,
      backgroundImage: attributeGradient(a),
      border: `1px solid ${ATTRIBUTE_PALETTE[a].line}`,
    })),
    rare: {
      true: {
        backgroundImage: 'none',
        backgroundColor: 'transparent',
        border: '2px solid #F7D060',
      },
      false: {},
    },
  },
});

/** 레어: 머리 · 글 영역 뒤의 반투명 판 */
const rarePanel = style({
  position: 'absolute',
  left: 14,
  width: 330,
  borderRadius: 14,
  background: 'rgba(255, 248, 225, 0.88)',
  border: '1px solid #D9A400',
});
export const rareHeaderPanel = style([rarePanel, { top: 14, height: 42 }]);
export const rareTextPanel = style([rarePanel, { top: 310, height: 168 }]);

/**
 * 일반 카드에 AI 본문 배경(`bodyBgUrl`)이 깔릴 때 이름 줄 · 글 영역 뒤에 까는 반투명 흰 판.
 * AI 그림 위에서는 글자(특히 회색 Found by · 저작권)가 묻혀 읽기 어려워 레어 판과 같은 자리에 둔다.
 * 그림이 비쳐 보이도록 옅게 둔다. 본문이 속성 그라데이션일 때는 쓰지 않는다(Figma 시안 그대로).
 */
const bodyPanel = style({
  position: 'absolute',
  left: 14,
  width: 330,
  borderRadius: 14,
  background: 'rgba(255, 255, 255, 0.57)',
  border: '1px solid rgba(255, 255, 255, 0.63)',
});
export const bodyHeaderPanel = style([bodyPanel, { top: 14, height: 42 }]);
export const bodyTextPanel = style([bodyPanel, { top: 310, height: 168 }]);

/** 금속 띠 (등급 필 · 번호 줄 · 리본 3칸 · 아트 테두리) */
export const metal = styleVariants({
  silver: { backgroundImage: METAL.silver.fill, border: `1px solid ${METAL.silver.line}` },
  gold: { backgroundImage: METAL.gold.fill, border: `1px solid ${METAL.gold.line}` },
});

export const gradePill = style({
  position: 'absolute',
  left: 20,
  top: 21,
  width: 58,
  height: 22,
  borderRadius: 11,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 11,
  fontWeight: 700,
  lineHeight: 1,
  color: LABEL_TEXT,
});

export const name = style({
  position: 'absolute',
  left: 86,
  top: 19,
  width: 200,
  height: 28,
  margin: 0,
  overflow: 'hidden',
  whiteSpace: 'nowrap',
  textOverflow: 'ellipsis',
  fontWeight: 700,
  lineHeight: '28px',
});
export const nameSize = styleVariants({
  large: { fontSize: NAME_FONT_SIZE.large },
  small: { fontSize: NAME_FONT_SIZE.small },
});

export const attributeBadge = recipe({
  base: {
    position: 'absolute',
    left: 306,
    top: 17,
    width: 34,
    height: 34,
    borderRadius: '50%',
    background: vars.color.bg.layerDefault,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 18,
    lineHeight: 1,
  },
  variants: {
    attribute: mapAttrs((a) => ({ border: `2px solid ${ATTRIBUTE_PALETTE[a].line}` })),
  },
});

/**
 * 아트 창 테두리. Figma(19, 56, 320×226)에서 바꿈(2026-12-18 결정):
 * 이름 줄 판(14~344, 아래 끝 56)과 폭을 맞추고 6px 띄운다. 아래 번호 줄(286)과의 4px 간격은 그대로 둔다.
 */
export const artBezel = style({
  position: 'absolute',
  left: 14,
  top: 62,
  width: 330,
  height: 220,
  borderRadius: 8,
});

/**
 * 아트 창 (CatCardArt가 채움). 보이는 금속 테두리 두께 = 테두리 선 1px + 이 안쪽 여백.
 * Figma(일반 3 · 레어 2)의 절반으로 줄임(2026-12-18 결정): 보이는 두께 일반 2px · 레어 1.5px.
 */
export const artWindow = style({
  position: 'absolute',
  inset: 1,
  overflow: 'hidden',
  borderRadius: 6,
});

/** 레어 금박 테두리는 더 얇다. artWindow보다 뒤에 둬야 inset이 덮어써진다 */
export const artInRare = style({ inset: 0.5 });

const sparkleBase = style({
  position: 'absolute',
  color: '#FFFFFF',
  lineHeight: 1,
  pointerEvents: 'none',
});
export const sparkle = recipe({
  base: [sparkleBase],
  variants: {
    rare: { true: { opacity: 0.9 }, false: { opacity: 0.55 } },
  },
});

export const numberRibbon = style({
  position: 'absolute',
  left: 12,
  top: 286,
  width: 334,
  height: 20,
  borderRadius: 10,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 10,
  fontWeight: 500,
  lineHeight: 1,
  color: '#3A414C',
  whiteSpace: 'pre',
});

export const coatIcon = recipe({
  base: {
    position: 'absolute',
    left: 20,
    top: 316,
    width: 28,
    height: 28,
    borderRadius: '50%',
    background: vars.color.bg.layerDefault,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 14,
    lineHeight: 1,
  },
  variants: {
    attribute: mapAttrs((a) => ({ border: `1.5px solid ${ATTRIBUTE_PALETTE[a].line}` })),
  },
});

export const coatText = style({
  position: 'absolute',
  left: 56,
  top: 318,
  width: 200,
  margin: 0,
  overflow: 'hidden',
  whiteSpace: 'nowrap',
  textOverflow: 'ellipsis',
  fontSize: 16,
  fontWeight: 700,
  lineHeight: '23px',
});

export const verifiedChip = style({
  position: 'absolute',
  left: 262,
  top: 320,
  width: 76,
  height: 22,
  borderRadius: 11,
  border: `1px solid ${vars.color.fg.positive}`,
  background: vars.color.bg.positiveWeak,
  color: vars.color.fg.positive,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 11,
  fontWeight: 700,
  lineHeight: 1,
});

/** 한 줄 안부: 최대 3줄 말줄임 (02 §6.10) */
export const note = style({
  position: 'absolute',
  left: 22,
  top: 358,
  width: 314,
  margin: 0,
  fontSize: 13,
  lineHeight: '19px',
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 3,
  overflow: 'hidden',
  overflowWrap: 'anywhere',
});

const infoCellBase = style({
  position: 'absolute',
  top: 420,
  height: 22,
  borderRadius: 11,
  padding: '0 7px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 11,
  fontWeight: 500,
  lineHeight: 1,
  color: LABEL_TEXT,
});
export const infoCellText = style({
  overflow: 'hidden',
  whiteSpace: 'nowrap',
  textOverflow: 'ellipsis',
});
/**
 * 리본 3칸: 동네 156 · 날짜 84 · 귀컷 84, 간격 3. 설명 판(14~344) 안에 들어가게 맞춤.
 * 02 §6.10(동네 144 · 날짜 100 · 귀컷 84)에서 바꿈: 날짜를 `YY.MM.DD`로 줄여 날짜 칸을 줄이고
 * 동네 칸을 늘렸다(2026-12-18 결정).
 */
export const infoCell = styleVariants({
  region: [infoCellBase, { left: 14, width: 156 }],
  date: [infoCellBase, { left: 173, width: 84 }],
  earCut: [infoCellBase, { left: 260, width: 84 }],
});

export const footer = style({
  position: 'absolute',
  left: 22,
  top: 455,
  margin: 0,
  display: 'flex',
  gap: 4,
  fontSize: 10,
  lineHeight: '12px',
  whiteSpace: 'nowrap',
});
export const foundBy = style({ fontWeight: 500, color: vars.color.fg.neutralMuted });
export const nickname = style({
  maxWidth: 121,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  fontWeight: 700,
});

export const copyright = recipe({
  base: {
    position: 'absolute',
    right: 22,
    top: 458,
    fontSize: 9,
    lineHeight: '11px',
  },
  variants: {
    rare: { true: { color: '#6B5A1E' }, false: { color: '#3B3B3B' } },
  },
});

/** 레어 홀로그램(아트 창 위): 카드 바탕과 같은 무지개를 옅게 겹쳐 사진에도 빛이 돈다 */
export const holo = style({
  position: 'absolute',
  inset: 0,
  borderRadius: 'inherit',
  pointerEvents: 'none',
  mixBlendMode: 'overlay',
  opacity: 0.35,
  backgroundImage: HOLO_GRADIENT,
  backgroundSize: '200% 200%',
  animation: `${holoShift} ${HOLO_DURATION} ease-in-out infinite alternate`,
  '@media': {
    [REDUCED_MOTION]: { animation: 'none' },
  },
});

/** 손가락 · 마우스 자리에서 퍼지는 빛 (모든 카드, 쉬는 중엔 보이지 않음) */
export const glare = style({
  position: 'absolute',
  inset: 0,
  borderRadius: 'inherit',
  pointerEvents: 'none',
  mixBlendMode: 'overlay',
  opacity: `calc(var(${TILT_VARS.active}) * 0.8)`,
  backgroundImage: `radial-gradient(farthest-corner circle at var(${TILT_VARS.pointerX}) var(${TILT_VARS.pointerY}), rgba(255, 255, 255, 0.8) 10%, rgba(255, 255, 255, 0.25) 35%, rgba(0, 0, 0, 0.35) 100%)`,
});

/** 레어: 손가락 · 마우스 위치에 따라 흐르는 무지개 (기울일 때만 진해짐) */
export const foil = style({
  position: 'absolute',
  inset: 0,
  borderRadius: 'inherit',
  pointerEvents: 'none',
  mixBlendMode: 'color-dodge',
  opacity: `calc(var(${TILT_VARS.active}) * 0.6)`,
  backgroundImage: HOLO_GRADIENT,
  backgroundSize: '300% 300%',
  backgroundPosition: `var(${TILT_VARS.pointerX}) var(${TILT_VARS.pointerY})`,
});

/** `④` 인기 배지: 카드 바깥 왼쪽 위 (Figma `1010:2583`) */
export const popularBadge = style({
  position: 'absolute',
  left: 0,
  top: -28,
  padding: '5px 10px',
  borderRadius: vars.radius.full,
  background: vars.color.bg.brandSolid,
  color: vars.color.fg.onBrandSolid,
  fontFamily: vars.typography.fontFamily,
  fontSize: 12,
  fontWeight: 700,
  lineHeight: '15px',
  whiteSpace: 'nowrap',
});
