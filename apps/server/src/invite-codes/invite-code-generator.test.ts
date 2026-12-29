// 담당 E · 공통 발급 형식
import { INVITE_CODE } from '@gilnyang/shared';
import { expect, it } from 'vitest';
import { generateInviteCode } from './invite-code-generator.js';
it('GN-XXXX-XXXX 형식으로 0/O/1/I/L을 제외한 문자만 발급한다', () => {
  for (let i = 0; i < 100; i++) {
    const code = generateInviteCode();
    expect(code).toMatch(INVITE_CODE.pattern);
    expect(code).not.toMatch(/[0O1IL]/);
  }
});
