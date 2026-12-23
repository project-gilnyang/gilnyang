// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 초대 코드 입력 정리 테스트 (Vitest)
// 📍 이 파일: packages/shared/src/utils/invite-code.test.ts
// 📚 근거 — 05 §6.8 · 04 §6.15 입력 정리
import { describe, expect, it } from 'vitest';

import { normalizeInviteCode } from './invite-code.js';

describe('normalizeInviteCode', () => {
  it('형식에 맞는 코드는 그대로 돌려준다', () => {
    expect(normalizeInviteCode('GN-5JRV-3MKC')).toBe('GN-5JRV-3MKC');
  });

  it('앞뒤 공백을 지우고 대문자로 바꾼다', () => {
    expect(normalizeInviteCode('  gn-5jrv-3mkc\n')).toBe('GN-5JRV-3MKC');
  });

  it('하이픈 없이 8자면 GN- 과 가운데 하이픈을 넣는다', () => {
    expect(normalizeInviteCode('5jrv3mkc')).toBe('GN-5JRV-3MKC');
    expect(normalizeInviteCode(' AB12CD34 ')).toBe('GN-AB12-CD34');
  });

  it('정리해도 형식이 아니면 null', () => {
    expect(normalizeInviteCode('')).toBeNull();
    expect(normalizeInviteCode('5JRV')).toBeNull();
    expect(normalizeInviteCode('5JRV3MKC9')).toBeNull(); // 9자
    expect(normalizeInviteCode('5JRV 3MKC')).toBeNull(); // 가운데 공백은 정책 정리 대상이 아님
    expect(normalizeInviteCode('5JRV-3MKC')).toBeNull(); // GN- 없는 하이픈 모양도 대상이 아님
    expect(normalizeInviteCode('GN-5JRV-3MK!')).toBeNull();
    expect(normalizeInviteCode('XX-5JRV-3MKC')).toBeNull();
  });

  it('한글 · 이모지가 섞이면 null', () => {
    expect(normalizeInviteCode('GN-5JRV-3MK가')).toBeNull();
    expect(normalizeInviteCode('5JRV3MK🐱')).toBeNull();
  });
});
