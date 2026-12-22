// ══════════════════════════════════════════════════════════════
// 👤 담당: E — src/tokens/typography.ts
// 📍 이 파일: packages/theme/src/tokens/typography.ts
// 🔨 상태: Figma '변수'의 Typography 컬렉션 1개를 옮겨 적음(2026-12-15).
// 🔗 협력 및 연결 — theme.css.ts가 이 값으로 :root CSS 변수를 만든다. 글꼴 파일은 각 앱 src/styles/fonts.ts가 불러온다.
// 📚 근거 — Figma 길냥 파일 로컬 변수 'Typography', 00 §4.1(글꼴 Noto Sans KR, 최소 글자 12px).
//
// 글꼴의 원본 값. 화면 스타일에서는 `vars.typography.fontFamily`를 쓴다.
// - Figma `typography/font-family` → `typography.fontFamily` → CSS `--typography-font-family`
// - 글꼴 파일은 각 앱(web·admin)의 src/styles/fonts.ts가 next/font로 불러오고,
//   그 글꼴 이름을 html의 CSS 변수 `--font-noto-sans-kr`에 넣는다. 여기서는 그 변수를 가리킨다.
//   이 변수에는 '"Noto Sans KR", "Noto Sans KR Fallback"'이 들어간다. Fallback은 next/font가 만든 대체 글꼴로,
//   글꼴을 받기 전 기본 글꼴의 크기를 Noto Sans KR에 맞춰 화면이 덜 흔들리게 한다(빌드 결과로 확인).
// - 그 변수가 없으면 var()의 두 번째 값 'Noto Sans KR'을 쓰고, 그것도 없으면 기본 고딕(sans-serif)을 쓴다.
//   (대체 값을 var() 밖에 쓰면 변수가 없을 때 선언 전체가 무효가 되므로 안에 넣는다.)
// - ⚠️ 변수 이름을 바꾸면 각 앱 src/styles/fonts.ts의 `variable`도 함께 바꾼다.

// 브랜드 글꼴(여기어때 잘난체, Jalnan 2) — 로고 워드마크 `길냥`처럼 브랜드를 드러내는 곳에만 쓴다(2026-12-22 사용자 결정).
// - 글꼴 파일은 이 패키지의 src/fonts/Jalnan2.otf이고, 각 앱의 src/styles/fonts.ts가 next/font/local로 불러와
//   CSS 변수 `--font-jalnan2`에 글꼴 이름을 넣는다(Noto Sans KR과 같은 방식). 여기서는 그 변수를 가리킨다.
// - 그 변수가 없으면(불러오지 않은 앱·글꼴을 받기 전) 'Jalnan 2' → 기본 글꼴 Noto Sans KR → sans-serif 순으로 대신 쓴다.
// - ⚠️ 이 변수 이름을 바꾸면 각 앱 src/styles/fonts.ts의 `variable`도 함께 바꾼다.
// - 글자 수가 많은 본문에는 쓰지 않는다(파일이 커서 쓰는 화면에서만 내려받아진다).
export const typography = {
  fontFamily: 'var(--font-noto-sans-kr, "Noto Sans KR"), sans-serif',
  brandFont:
    'var(--font-jalnan2, "Jalnan 2"), var(--font-noto-sans-kr, "Noto Sans KR"), sans-serif',
} as const;
