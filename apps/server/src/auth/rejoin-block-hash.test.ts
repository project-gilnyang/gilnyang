import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createRejoinBlockHash } from './rejoin-block-hash.js';

// 시험용 가짜 값이에요(실제 salt가 아니에요).
const SALT = 'test-salt-for-rejoin-block-hash';

describe('createRejoinBlockHash', () => {
  it('64자 소문자 hex 문자열이에요(DB 컬럼 CHAR(64)와 맞아요)', () => {
    const hash = createRejoinBlockHash('naver', '12345678', SALT);

    expect(hash).toHaveLength(64);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('정책 공식 SHA-256(provider + ":" + social_id + salt)과 같아요(social_id와 salt 사이에 구분자가 없어요)', () => {
    const expected = createHash('sha256').update(`naver:12345678${SALT}`).digest('hex');

    expect(createRejoinBlockHash('naver', '12345678', SALT)).toBe(expected);
  });

  it('같은 입력이면 늘 같은 값이에요(탈퇴 때 저장한 값을 14일 안에 다시 알아봐야 해요)', () => {
    expect(createRejoinBlockHash('naver', '12345678', SALT)).toBe(
      createRejoinBlockHash('naver', '12345678', SALT),
    );
  });

  it('provider · social_id · salt 중 하나만 달라도 다른 값이에요', () => {
    const base = createRejoinBlockHash('naver', '12345678', SALT);

    expect(createRejoinBlockHash('kakao', '12345678', SALT)).not.toBe(base);
    expect(createRejoinBlockHash('naver', '12345679', SALT)).not.toBe(base);
    expect(createRejoinBlockHash('naver', '12345678', `${SALT}x`)).not.toBe(base);
  });

  it('결과에 원래 social_id나 salt가 그대로 드러나지 않아요', () => {
    const hash = createRejoinBlockHash('naver', '12345678', SALT);

    expect(hash).not.toContain('12345678');
    expect(hash).not.toContain(SALT);
  });

  it('한글·특수문자가 들어간 값도 같은 길이의 hex로 만들어요', () => {
    const hash = createRejoinBlockHash('naver', '고양이🐱:/?&=', SALT);

    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });
});
