// ══════════════════════════════════════════════════════════════
// 👤 담당: E — countGraphemes 테스트 (Vitest)
// 📍 이 파일: packages/shared/src/utils/count-graphemes.test.ts
// 📚 근거 — 00 §5.4(이모지 1개 = 1자), 05 §13(`countGraphemes('🐱🐱') === 2`), 07 §4.4.
//
// 실행: pnpm --filter @gilnyang/shared test  (CI는 turbo run test로 함께 실행)
import { describe, expect, it } from 'vitest';

import { countGraphemes } from './count-graphemes.js';

describe('countGraphemes', () => {
  it('이모지 1개를 1자로 센다 (정책 05 §13)', () => {
    expect(countGraphemes('🐱🐱')).toBe(2);
    // 비교: 문자열 길이로 세면 4가 된다. 이 차이 때문에 .length·zod .max()·MaxLength를 쓰지 않는다.
    expect('🐱🐱'.length).toBe(4);
  });

  it.each([
    ['여러 이모지를 이어 붙인 가족 이모지', '👨‍👩‍👧', 1],
    ['국기', '🇰🇷', 1],
    ['피부색이 붙은 이모지', '👍🏽', 1],
    ['한글', '고양이', 3],
    ['한글·공백·영문·숫자·밑줄', '고양이 a_1', 7],
    ['빈 문자열', '', 0],
  ])('%s', (_name, text, expected) => {
    expect(countGraphemes(text)).toBe(expected);
  });

  it('조합형(NFD) 한글도 완성형(NFC)과 같은 수로 센다', () => {
    // macOS 등에서 붙여 넣은 글자는 자모가 분리된 형태로 들어올 수 있다.
    const nfd = '한글'.normalize('NFD');
    expect(nfd.length).toBe(6);
    expect(countGraphemes(nfd)).toBe(countGraphemes('한글'));
  });

  it('앞뒤 공백은 지우지 않는다 (trim은 호출하는 쪽에서)', () => {
    expect(countGraphemes('  냥  ')).toBe(5);
    expect(countGraphemes('  냥  '.trim())).toBe(1);
  });
});
