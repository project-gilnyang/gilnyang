// ══════════════════════════════════════════════════════════════
// 👤 담당: E — src/utils/count-graphemes.ts
// 📍 이 파일: packages/shared/src/utils/count-graphemes.ts
// 🔨 상태: 작성(2026-12-15). 테스트: count-graphemes.test.ts (Vitest).
// 🔗 협력 및 연결 — 프론트 `useCharLimit`·zod `.refine()`(E·각 담당), 백엔드 `@GraphemeLength`(A). 글자 수 범위는 constants/policy.constants.ts의 TEXT_LENGTH.
// 📚 근거 — 00 §5.4, 05 §6.1, 07 §4.4(Intl.Segmenter), 06 §1.4.
//
// 사람이 보는 "글자" 수를 센다. 이모지 1개 = 1자 (00 §5.4).
//   countGraphemes('고양이')   === 3
//   countGraphemes('🐱🐱')     === 2   ← '🐱🐱'.length 는 4
//   countGraphemes('👨‍👩‍👧')      === 1   ← 여러 이모지를 이어 붙인 가족 이모지도 1자
//   countGraphemes('🇰🇷')       === 1   ← 국기
//
// 왜 `.length`·zod `.max()`·`MaxLength`를 쓰지 않나
// - JavaScript 문자열 길이는 UTF-16 단위로 세서 이모지 하나를 2~11로 센다.
//   그러면 화면은 "10자"인데 서버는 "11자 초과"로 거절하는 일이 생긴다.
// - 그래서 프론트와 서버가 모두 이 함수 하나로 센다.
//
// 앞뒤 공백은 여기서 지우지 않는다. "공백만 입력하면 비활성" 같은 규칙은 호출하는 쪽에서
// `countGraphemes(value.trim())`처럼 쓴다(07 §4.3 예시).
//
// Intl.Segmenter는 브라우저(Chrome 87+, Safari 14.1+, Firefox 125+)와 Node 기본 기능이라 패키지가 필요 없다.

// 만들 때 비용이 있어 한 번만 만들어 재사용한다.
const segmenter = new Intl.Segmenter('ko', { granularity: 'grapheme' });

/** 사람이 보는 글자 수. 이모지·국기·조합형 한글도 1자로 센다. */
export function countGraphemes(text: string): number {
  return Array.from(segmenter.segment(text)).length;
}
