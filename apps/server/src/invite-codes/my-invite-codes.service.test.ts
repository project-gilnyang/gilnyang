// 담당 E · MY14·MY15 수호집사 초대 코드 (정책 05 §6.8)
import { describe, expect, it, vi } from 'vitest';
import { MyInviteCodesService } from './my-invite-codes.service.js';

const createdAt = new Date('2026-12-28T15:00:00Z');
const code = 'GN-5JRV-3MKC';
function setup() {
  const tx = {};
  const transaction = vi.fn((fn: (client: unknown) => Promise<unknown>) => fn(tx));
  const users = { incrementInviteIssued: vi.fn().mockResolvedValue(2) };
  const codes = { generate: vi.fn().mockResolvedValue({ id: 5, code }) };
  const repo = {
    issuedCount: vi.fn().mockResolvedValue({ inviteCodeIssuedCount: 0 }),
    listMine: vi.fn().mockResolvedValue([]),
    issuedAt: vi.fn().mockResolvedValue({ createdAt }),
  };
  const service = new MyInviteCodesService(
    { db: { transaction } } as never,
    users as never,
    codes as never,
    repo as never,
  );
  return { service, tx, users, codes, repo, transaction };
}
describe('MY14·15', () => {
  it('첫 발급 전에는 빈 목록을 반환한다', async () => {
    const { service, tx, repo } = setup();
    await expect(service.list(7)).resolves.toEqual({ issuedCount: 0, items: [] });
    expect(repo.issuedCount).toHaveBeenCalledWith(tx, 7);
    expect(repo.listMine).toHaveBeenCalledWith(tx, 7);
  });
  it('발급 수는 DB 기준, 사용자의 정보가 섞여도 응답에는 허용한 세 필드만 담는다', async () => {
    const { service, repo } = setup();
    repo.issuedCount.mockResolvedValue({ inviteCodeIssuedCount: 2 });
    repo.listMine.mockResolvedValue([
      {
        id: 5,
        code,
        status: 'USED',
        createdAt,
        usedByUserId: 99,
        nickname: '비공개',
        usedAt: createdAt,
      },
    ]);
    expect(await service.list(7)).toStrictEqual({
      issuedCount: 2,
      items: [{ code, status: 'USED', createdAt: '2026-12-29T00:00:00+09:00' }],
    });
  });
  it('같은 트랜잭션에서 증가 → 발급 → 실제 발급 시각 조회', async () => {
    const { service, tx, users, codes, repo, transaction } = setup();
    expect(await service.issue(7)).toEqual({
      code,
      status: 'UNUSED',
      issuedCount: 2,
      createdAt: '2026-12-29T00:00:00+09:00',
    });
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(users.incrementInviteIssued).toHaveBeenCalledWith(tx, 7);
    expect(codes.generate).toHaveBeenCalledWith(tx, { issuerType: 'USER', userId: 7 });
    expect(repo.issuedAt).toHaveBeenCalledWith(tx, 5);
    expect(users.incrementInviteIssued).toHaveBeenCalledBefore(codes.generate);
    expect(codes.generate).toHaveBeenCalledBefore(repo.issuedAt);
  });
  const name = 'users_invite_code_issued_count_range';
  it.each([
    { sqlState: '23514', constraint: name + '_988c4962' },
    { code: '23514', constraint: name },
  ])('한도 CHECK만 400으로 변환 #%#', async (error) => {
    const { service, users, codes } = setup();
    users.incrementInviteIssued.mockRejectedValue(error);
    await expect(service.issue(7)).rejects.toMatchObject({
      status: 400,
      response: { code: 'INVITE_LIMIT_REACHED', message: '더 이상 발급할 수 없어요.' },
    });
    expect(codes.generate).not.toHaveBeenCalled();
  });
  it.each([
    { sqlState: '23514' },
    { sqlState: '23514', constraint: name + '_other' },
    { sqlState: '23514', constraint: 'invite_codes_issuer_match' },
    { sqlState: '23505', constraint: name },
  ])('다른 제약 오류는 전파 #%#', async (error) => {
    const { service, users } = setup();
    users.incrementInviteIssued.mockRejectedValue(error);
    await expect(service.issue(7)).rejects.toBe(error);
  });
  it('코드 생성 실패 시 트랜잭션에 예외를 전달한다', async () => {
    const { service, codes, repo } = setup();
    const error = new Error('generation failed');
    codes.generate.mockRejectedValue(error);
    await expect(service.issue(7)).rejects.toBe(error);
    expect(repo.issuedAt).not.toHaveBeenCalled();
  });
});
