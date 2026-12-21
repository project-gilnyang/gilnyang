// ══════════════════════════════════════════════════════════════
// 👤 담당: B — CatCardArt 스타일 (사진 영역: AI 배경 + 누끼)
// 📍 이 파일: packages/cat-card/src/components/CatCard/CatCardArt.css.ts
// 🔨 상태: 누끼는 정해진 영역 안에 비율을 유지해 맞추고, 가로 가운데 · 바닥에 붙인다.
//   부모 크기를 채우므로 `⑤` · `㉝` · `㉓`에서는 감싸는 쪽이 크기를 정한다.
// 📚 근거 — 02 §6.5(누끼를 놓는 영역 · 위치) · §6.10(누끼 실패: `#F3F4F5` + `🐱`).
// ══════════════════════════════════════════════════════════════
import { style, styleVariants } from '@vanilla-extract/css';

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

const cutoutBase = style({
  position: 'absolute',
  left: '50%',
  bottom: 0,
  transform: 'translateX(-50%)',
  objectFit: 'contain',
  // 가로로 긴 누끼(누운 고양이)도 공중에 뜨지 않게 바닥에 붙인다
  objectPosition: 'center bottom',
  userSelect: 'none',
  pointerEvents: 'none',
});

/** 누끼를 놓는 영역 (사진 영역 대비 비율) */
export const cutout = styleVariants({
  card: [cutoutBase, { width: '74%', height: '91%' }],
  scene: [cutoutBase, { width: '80%', height: '93%' }],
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
