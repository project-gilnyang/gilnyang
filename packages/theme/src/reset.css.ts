// ══════════════════════════════════════════════════════════════
// 👤 담당: E — src/reset.css.ts
// 📍 이 파일: packages/theme/src/reset.css.ts
// 🔨 상태: 전역 기본 스타일 작성(2026-12-15). 담당자 리뷰 필요.
// 🔗 협력 및 연결 — theme.css.ts(vars), index.ts가 import해 web·admin 모든 페이지에 들어간다.
// 📚 근거 — 00 §4.1(색·글꼴), 07 §(전역) `body`에 `word-break: keep-all`.
//
// 브라우저마다 다른 기본 스타일(여백, 글꼴 크기 등)을 없애고, 앱 전체의 기본값을 정한다.
// - web·admin이 함께 쓰므로 두 앱에 모두 맞는 것만 둔다.
//   사용자 앱의 "440px 폭 가운데"는 web의 AppLayout이, 어드민 폭은 어드민 셸이 정한다.
// - 화면별 스타일은 여기에 넣지 않는다. 각 컴포넌트의 *.css.ts에서 vars를 써서 만든다.
// - globalStyle은 클래스 없이 태그 전체에 걸리므로 꼭 필요한 것만 추가한다.
import { globalStyle } from '@vanilla-extract/css';

import { vars } from './theme.css';

// ── 1. 모든 요소 ───────────────────────────────────────────────
// 너비에 padding·border를 포함한다. width: 100px이면 테두리까지 합쳐 정확히 100px.
// 브라우저 기본 바깥 여백(margin)을 없앤다.
globalStyle('*, *::before, *::after', {
  boxSizing: 'border-box',
  margin: 0,
});

// ── 2. 문서 전체 ───────────────────────────────────────────────
globalStyle('html', {
  // 휴대폰을 가로로 돌렸을 때 브라우저가 글자 크기를 멋대로 키우지 않게 한다.
  WebkitTextSizeAdjust: '100%',
  textSizeAdjust: '100%',
});

globalStyle('body', {
  minHeight: '100dvh', // 모바일 주소창 높이를 뺀 실제 화면 높이
  fontFamily: vars.typography.fontFamily,
  color: vars.color.fg.neutral, // 본문 글자 #1A1C20 (00 §4.1)
  backgroundColor: vars.color.bg.layerDefault,
  lineHeight: 1.5,
  wordBreak: 'keep-all', // 한글을 단어 중간에서 줄바꿈하지 않는다 (07 전역 규칙)
  overflowWrap: 'break-word', // 긴 영문·URL처럼 띄어쓰기가 없는 글은 넘치지 않게 끊는다(자식에게 상속됨)
  WebkitFontSmoothing: 'antialiased', // macOS·iOS에서 글자를 Figma처럼 얇고 매끄럽게
  MozOsxFontSmoothing: 'grayscale',
  WebkitTapHighlightColor: 'transparent', // 모바일에서 누를 때 생기는 회색 사각형 제거
});

// ── 3. 이미지·미디어 ───────────────────────────────────────────
// 기본값(inline)이면 아래에 작은 틈이 생긴다. 부모보다 커지지 않게 한다.
globalStyle('img, picture, video, canvas, svg', {
  display: 'block',
  maxWidth: '100%',
});

// ── 4. 입력 요소 ───────────────────────────────────────────────
// 버튼·입력창은 기본으로 부모 글꼴을 물려받지 않는다. Noto Sans KR·글자 색을 그대로 쓰게 한다.
globalStyle('input, button, textarea, select', {
  font: 'inherit',
  color: 'inherit',
});

globalStyle('button', {
  // 브라우저 기본 회색 버튼 모양을 없앤다. 버튼 모양은 ui 패키지 컴포넌트가 정한다.
  background: 'none',
  border: 'none',
  padding: 0,
  cursor: 'pointer',
});

globalStyle('button:disabled', {
  cursor: 'not-allowed',
});

globalStyle('input::placeholder, textarea::placeholder', {
  color: vars.color.fg.placeholder,
  opacity: 1, // Firefox는 placeholder를 반투명하게 보여 주므로 색을 그대로 쓰게 한다
});

// ── 5. 글자 요소 ───────────────────────────────────────────────
// 제목 태그의 브라우저 기본 크기·굵기를 없앤다. 크기는 각 화면 스타일에서 정한다.
globalStyle('h1, h2, h3, h4, h5, h6', {
  fontSize: 'inherit',
  fontWeight: 'inherit',
});

globalStyle('a', {
  color: 'inherit',
  textDecoration: 'none',
});

globalStyle('ul, ol', {
  listStyle: 'none',
  padding: 0,
});

// ── 6. 키보드 초점 표시 ────────────────────────────────────────
// 마우스 클릭에는 테두리를 보이지 않고, 키보드(Tab)로 이동할 때만 Figma `stroke/focus-ring` 색으로 보인다.
globalStyle(':focus-visible', {
  outline: `2px solid ${vars.color.stroke.focusRing}`,
  outlineOffset: 2,
});
