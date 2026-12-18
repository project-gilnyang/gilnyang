// ══════════════════════════════════════════════════════════════
// 👤 담당: B — CatCardArt 스타일 (사진 영역: AI 배경 + 누끼)
// 📍 이 파일: packages/cat-card/src/components/CatCard/CatCardArt.css.ts
// 🔨 상태: Figma 아트 창 314×220 안 누끼 213.9px(높이의 97%) 비율을 그대로 쓴다.
//   부모 크기를 채우므로 `⑤` · `㉝` · `㉓`에서는 감싸는 쪽이 크기를 정한다.
// 📚 근거 — 02 §6.10(누끼 실패: `#F3F4F5` + `🐱`).
// ══════════════════════════════════════════════════════════════
import { style } from '@vanilla-extract/css';

import { vars } from '@gilnyang/theme';

export const root = style({
  position: 'relative',
  width: '100%',
  height: '100%',
  overflow: 'hidden',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
});

/** 누끼 실패 · 누끼 주소 없음 */
export const failed = style({
  backgroundImage: 'none',
  backgroundColor: vars.color.bg.neutralWeak,
});

export const cutout = style({
  position: 'absolute',
  left: '50%',
  top: '2.7%',
  height: '97.2%',
  aspectRatio: '1 / 1',
  transform: 'translateX(-50%)',
  objectFit: 'contain',
  userSelect: 'none',
  pointerEvents: 'none',
});

export const fallbackEmoji = style({
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 64,
  lineHeight: 1,
});
