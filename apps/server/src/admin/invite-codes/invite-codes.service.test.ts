// 담당 E · A7 운영자 초대 코드
import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { searchPattern } from './invite-codes.repository.js';
import { AdminInviteCodesService } from './invite-codes.service.js';

function setup() {
  const tx = {};
  const prisma = { db: { transaction: (fn: (t: unknown) => unknown) => fn(tx) } };
  const repository = { list: vi.fn(), revoke: vi.fn() };
  const generate = vi.fn();
  const service = new AdminInviteCodesService(
    prisma as never,
    repository as never,
    { generate } as never,
  );
  return { service, repository, generate, tx };
}

describe('A7 서비스', () => {
  it('검색 특수 문자를 모두 이스케이프한다', () => {
    expect(searchPattern('a%_\\')).toBe('%a\\%\\_\\\\%');
  });
  it('발급·사용일 KST와 탈퇴자 닉네임 비노출', async () => {
    const { service, repository } = setup();
    const date = new Date('2026-12-01T15:00:00Z');
    const row = {
      createdAt: date,
      usedAt: date,
      usedByUserId: 2,
      usedByUser: { nickname: '숨김', status: 'WITHDRAWN' },
    };
    repository.list.mockResolvedValue({
      items: [row, { ...row, usedAt: null, usedByUserId: null }],
      totalCount: 2,
    });
    const { items } = await service.list({});
    expect(items[0]).toMatchObject({
      createdAt: '2026-12-02T00:00:00+09:00',
      usedAt: '2026-12-02T00:00:00+09:00',
      usedBy: { userId: 2, nickname: null },
    });
    expect(items[1]).toMatchObject({ usedBy: null, usedAt: null });
  });
  it('빈 페이지에서도 건수를 보존한다', async () => {
    const { service, repository } = setup();
    repository.list.mockResolvedValue({ items: [], totalCount: 23 });
    await expect(service.list({ page: 3 })).resolves.toEqual({ items: [], totalCount: 23 });
  });
  it.each([undefined, '', '   ', ' 메모 '])(
    '같은 tx와 메모 원문 또는 null로 발급 #%#',
    async (memo) => {
      const { service, tx, generate } = setup();
      await expect(service.batch(7, { count: 10, memo })).resolves.toEqual({ count: 10 });
      expect(generate).toHaveBeenCalledTimes(10);
      for (const call of generate.mock.calls)
        expect(call).toEqual([
          tx,
          { issuerType: 'ADMIN', adminId: 7, memo: memo?.trim() ? memo : null },
        ]);
    },
  );
  it('중간 실패를 트랜잭션에 전파', async () => {
    const { service, generate } = setup();
    generate.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('실패'));
    await expect(service.batch(7, { count: 3 })).rejects.toThrow('실패');
    expect(generate).toHaveBeenCalledTimes(2);
  });
  it('폐기 또는 이미 폐기된 경우 성공, 사용됨 409, 미존재 404', async () => {
    const { service, repository } = setup();
    repository.revoke.mockResolvedValueOnce('REVOKED').mockResolvedValueOnce('USED');
    await expect(service.revoke(1)).resolves.toBeUndefined();
    await expect(service.revoke(2)).rejects.toMatchObject({
      status: 409,
      response: { code: 'INVITE_CODE_ALREADY_USED', message: '이미 사용된 코드예요.' },
    });
    await expect(service.revoke(3)).rejects.toBeInstanceOf(NotFoundException);
  });
});
