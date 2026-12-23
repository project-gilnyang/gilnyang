// ══════════════════════════════════════════════════════════════
// 👤 담당: E — src/tokens/colors.ts
// 📍 이 파일: packages/theme/src/tokens/colors.ts
// 🔨 상태: Figma '변수'의 Color 컬렉션 58개를 옮겨 적음(2026-12-15). 담당자 리뷰 필요.
// 🔗 협력 및 연결 — theme.css.ts가 이 값으로 :root CSS 변수를 만든다.
// 📚 근거 — Figma 길냥 파일 로컬 변수 'Color'(모드 1개: Value), 00 §4.1.
//
// 이 파일은 "색의 원본 값"만 담는다.
// - 화면 스타일에서는 이 값을 직접 쓰지 말고 `vars.color.*`(CSS 변수)를 쓴다.
//   그래야 색이 바뀌어도 이 파일 한 곳만 고치면 된다.
// - 원본 값이 꼭 필요한 곳(예: 지도 마커처럼 CSS 변수를 못 읽는 곳, manifest의 theme_color)만 `colors`를 쓴다.
// - 키 이름은 Figma 변수 이름을 camelCase로 바꾼 것이다. 예: Figma `fg/neutral-muted` → `colors.fg.neutralMuted`
//   CSS 변수 이름은 Figma 이름을 그대로 따른다. 예: `--color-fg-neutral-muted`
// - 정책 00 §4.1: 새 색 추가 금지. 색을 더하거나 바꾸려면 Figma 변수부터 바꾸고 이 파일을 맞춘다.
// - 8자리 값(#RRGGBBAA)의 끝 두 자리는 투명도다.

export const colors = {
  /** 글자·아이콘 색 (foreground) */
  fg: {
    neutral: '#1A1C20',
    neutralMuted: '#555D6D',
    neutralSubtle: '#868B94',
    placeholder: '#B0B3BA',
    disabled: '#D1D3D8',
    brand: '#FF6600',
    /** 18px 미만 주황 글자는 이 색 + Bold (00 §4.1) */
    brandContrast: '#E14D00',
    onBrandSolid: '#FFFFFF',
    onNeutralSolid: '#FFFFFF',
    onCriticalSolid: '#FFFFFF',
    positive: '#079171',
    positiveContrast: '#075445',
    critical: '#FA342C',
    criticalContrast: '#921708',
    warning: '#9B7821',
    warningContrast: '#4F3E1F',
    informative: '#217CF9',
    informativeContrast: '#0B4596',
  },
  /** 배경 색 (background) */
  bg: {
    brandSolid: '#FF6600',
    brandSolidPressed: '#E14D00',
    brandWeak: '#FFF2EC',
    brandWeakPressed: '#FFE8DB',
    criticalSolid: '#FA342C',
    criticalSolidPressed: '#CA1D13',
    criticalWeak: '#FDF0F0',
    positiveSolid: '#079171',
    positiveWeak: '#EDFAF6',
    warningSolid: '#FBDC65',
    warningWeak: '#FFF7DE',
    informativeSolid: '#217CF9',
    informativeWeak: '#EFF6FF',
    neutralSolid: '#2A3038',
    neutralSolidPressed: '#555D6D',
    neutralWeak: '#F3F4F5',
    neutralWeakPressed: '#EEEFF1',
    neutralMuted: '#F7F8F9',
    layerBasement: '#F3F4F5',
    layerDefault: '#FFFFFF',
    layerFloating: '#FFFFFF',
    disabled: '#F3F4F5',
    overlay: '#00000074',
    overlayMuted: '#0000002C',
  },
  /** 선·테두리 색 */
  stroke: {
    neutralWeak: '#000F3323',
    neutralMuted: '#00000010',
    neutralSubtle: '#0000000C',
    neutralContrast: '#1A1C20',
    brandSolid: '#E14D00',
    criticalSolid: '#FA342C',
    criticalWeak: '#FED4D2',
    positiveSolid: '#079171',
    positiveWeak: '#B9E9D2',
    warningSolid: '#9B7821',
    informativeWeak: '#CBDFFA',
    focusRing: '#5E98FE',
  },
  /** 길냥 전용 색 */
  custom: {
    heart: '#FF4D6D',
    heartSoft: '#FFF0F3',
  },
  /**
   * 냥이 카드(`CatCard`) 그림 색 — Figma 카드 시안(`191:325` · `191:366` · `191:407` · `191:448` · `191:489`) 값.
   * Figma 로컬 변수에는 아직 없다(2026-12-18 추가, B). 쓰는 곳: `packages/cat-card`.
   * - 속성 4종: 카드 바탕 그라데이션(`from` → `to`), 본문 그라데이션(`bodyTop` 0% → `bodyMid` 55% → `bodyBottom` 100%), 테두리(`line`)
   * - 금속 띠: 위에서 아래로 `stop1` 0% · `stop2` 45% · `stop3` 70% · `stop4` 100%, 테두리 `line` (일반 = silver, 레어 = gold)
   * - 홀로그램: 레어 카드 바탕 · 아트 창 위 무지개 (`stop1`~`stop5`)
   */
  card: {
    sun: {
      from: '#FFE066',
      to: '#FFC733',
      bodyTop: '#FFEFA0',
      bodyMid: '#FFDD6A',
      bodyBottom: '#FFCB45',
      line: '#E8A800',
    },
    forest: {
      from: '#9BE58B',
      to: '#3FB950',
      bodyTop: '#E4F9CF',
      bodyMid: '#B6EC8F',
      bodyBottom: '#8ED65A',
      line: '#3C9A2E',
    },
    water: {
      from: '#9AD8FF',
      to: '#3E9BF0',
      bodyTop: '#DDF2FF',
      bodyMid: '#A9DAF8',
      bodyBottom: '#79BEEF',
      line: '#2B7FD0',
    },
    moon: {
      from: '#C0AEFF',
      to: '#6F4FD8',
      bodyTop: '#E8E0FF',
      bodyMid: '#C3B2F7',
      bodyBottom: '#9F86EA',
      line: '#6B49C9',
    },
    silver: {
      stop1: '#F8F9FB',
      stop2: '#C9CDD5',
      stop3: '#F3F4F6',
      stop4: '#A9AEB8',
      line: '#9AA0AB',
    },
    gold: {
      stop1: '#FFF3B0',
      stop2: '#E3A800',
      stop3: '#FFE27A',
      stop4: '#B97A00',
      line: '#8A5A00',
    },
    /** 레어 홀로그램 무지개: `stop1` → `stop5` 순서 (Figma 레어 시안 홀로그램 레이어 값) */
    holo: {
      stop1: '#FF6EC7',
      stop2: '#FFE45E',
      stop3: '#6DFFB0',
      stop4: '#5EC8FF',
      stop5: '#B07CFF',
    },
  },
  /** 외부 서비스 브랜드 색 (소셜 로그인 버튼 등) */
  external: {
    kakao: '#FEE500',
    naver: '#03C75A',
  },
} as const;

export type Colors = typeof colors;
