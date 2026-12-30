import { describe, expect, it } from 'vitest';

import {
  FORBIDDEN_NICKNAME_PARTS,
  isForbiddenNickname,
  NICKNAME_PATTERN,
  normalizeNickname,
} from './forbidden-nicknames.js';

describe('NICKNAME_PATTERN', () => {
  it.each(['졸린고등어', 'cat_01', 'ABC', '냥냥123', 'ㅋㅋㅋ'])('%s 는 허용해요', (value) => {
    expect(NICKNAME_PATTERN.test(value)).toBe(true);
  });

  it.each(['고양이 집사', '냥!', '냥-냥', '🐱냥', ' 냥', ''])('%j 는 막아요', (value) => {
    expect(NICKNAME_PATTERN.test(value)).toBe(false);
  });
});

describe('normalizeNickname', () => {
  it('영문은 소문자로, 숫자·밑줄은 지워요', () => {
    expect(normalizeNickname('Admin_01')).toBe('admin');
    expect(normalizeNickname('운영_자7')).toBe('운영자');
  });
});

describe('isForbiddenNickname', () => {
  it.each([
    '운영자',
    '관리자',
    '길냥운영자',
    '관리자123',
    '운영_자',
    'ADMIN',
    'Admin_1',
    'gilnyang',
  ])('%s 는 금칙어예요', (value) => {
    expect(isForbiddenNickname(value)).toBe(true);
  });

  it('욕설은 앞뒤에 다른 글자가 붙어도 막아요', () => {
    expect(isForbiddenNickname('시발점')).toBe(true);
    expect(isForbiddenNickname('FUCKcat')).toBe(true);
  });

  it('길냥은 정확히 같을 때만 막고, 길냥이 같은 흔한 닉네임은 허용해요', () => {
    expect(isForbiddenNickname('길냥')).toBe(true);
    expect(isForbiddenNickname('길냥_1')).toBe(true);
    expect(isForbiddenNickname('길냥이')).toBe(false);
    expect(isForbiddenNickname('아기길냥')).toBe(false);
  });

  it.each(['졸린고등어', '치즈냥', '한남동집사', '새끼고양이', 'cat_lover'])(
    '%s 는 통과해요(오탐 방지)',
    (value) => {
      expect(isForbiddenNickname(value)).toBe(false);
    },
  );

  it('목록의 모든 단어는 정리된 글자 그대로 들어 있어요(대문자·숫자·밑줄이 없어요)', () => {
    for (const word of FORBIDDEN_NICKNAME_PARTS) {
      expect(normalizeNickname(word)).toBe(word);
    }
  });
});
