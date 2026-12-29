// 👤 담당: E — InviteCodeService.consume 단위 테스트 (check 테스트는 2026-12-23 D 추가, 파일 끝)
// 저장소(DB)는 가짜예요. afterCommit은 진짜를 쓰고, 트랜잭션만 가짜 db에 enableAfterCommit을 걸어
// "커밋 뒤에만 · 1번만 알림"과 "롤백이면 알림 없음"을 실제 순서로 확인해요.
// 정지 · 탈퇴 발급자의 SQL 조건 자체는 DB가 필요해 test/e-invite-consume.itest.test.ts에서 확인해요.
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { enableAfterCommit } from '../common/transaction/after-commit.js';
import type { Tx } from '../common/transaction/transaction.types.js';
import type { NotificationService } from '../notifications/notifications.service.js';
import type { InviteCodesRepository } from './invite-codes.repository.js';
import { InviteCodeService } from './invite-codes.service.js';

const CODE = 'GN-5JRV-3MKC';
const USER_ID = 7;
const ISSUER_ID = 3;

type UsedRow = { issuerType: 'USER' | 'ADMIN'; issuerUserId: number | null };

function setup(options: {
  used: UsedRow[];
  issuerStatus?: 'ACTIVE' | 'SUSPENDED' | 'WITHDRAWN' | null;
}) {
  const repository = {
    consume: vi.fn().mockResolvedValue(options.used),
    findIssuerStatus: vi
      .fn()
      .mockResolvedValue(options.issuerStatus ? { status: options.issuerStatus } : null),
  };
  const notificationService = { notify: vi.fn().mockResolvedValue(undefined) };
  const service = new InviteCodeService(
    repository as unknown as InviteCodesRepository,
    notificationService as unknown as NotificationService,
  );

  // 콜백에 빈 tx를 넘기는 가짜 트랜잭션. 콜백이 던지면 롤백된 셈이에요.
  const fakeTx = {} as Tx;
  const db = { transaction: (fn: (tx: Tx) => Promise<unknown>) => fn(fakeTx) };
  enableAfterCommit(db);
  const transaction = db.transaction as unknown as <T>(fn: (tx: Tx) => Promise<T>) => Promise<T>;

  return { repository, notificationService, service, transaction, fakeTx };
}

describe('InviteCodeService.consume', () => {
  beforeEach(() => vi.clearAllMocks());

  it('성공: true를 돌려주고, 커밋 뒤에 발급자에게 INVITE_USED를 1번만 보낸다', async () => {
    const { repository, notificationService, service, transaction, fakeTx } = setup({
      used: [{ issuerType: 'USER', issuerUserId: ISSUER_ID }],
      issuerStatus: 'ACTIVE',
    });

    const result = await transaction(async (tx) => {
      const ok = await service.consume(tx, CODE, USER_ID);
      // 아직 커밋 전: 알림이 나가면 안 돼요
      expect(notificationService.notify).not.toHaveBeenCalled();
      return ok;
    });

    expect(result).toBe(true);
    expect(repository.consume).toHaveBeenCalledWith(fakeTx, CODE, USER_ID);
    expect(repository.findIssuerStatus).toHaveBeenCalledWith(fakeTx, ISSUER_ID);
    expect(notificationService.notify).toHaveBeenCalledTimes(1);
    expect(notificationService.notify).toHaveBeenCalledWith({
      userId: ISSUER_ID,
      type: 'INVITE_USED',
      title: '🔑 초대 코드가 사용됐어요',
      targetName: '초대 코드',
      targetType: 'INVITE_CODES',
      targetId: null,
    });
  });

  it('성공 뒤 트랜잭션이 롤백되면(예: 다음 단계 promote 실패) 알림을 보내지 않는다', async () => {
    const { notificationService, service, transaction } = setup({
      used: [{ issuerType: 'USER', issuerUserId: ISSUER_ID }],
      issuerStatus: 'ACTIVE',
    });

    await expect(
      transaction(async (tx) => {
        await service.consume(tx, CODE, USER_ID);
        throw new Error('promote 실패로 롤백');
      }),
    ).rejects.toThrow('promote 실패로 롤백');

    expect(notificationService.notify).not.toHaveBeenCalled();
  });

  it('0행(틀림 · 이미 사용 · 회수 · 발급자 정지): false를 돌려주고 알림이 없다', async () => {
    const { repository, notificationService, service, transaction } = setup({ used: [] });

    const result = await transaction((tx) => service.consume(tx, CODE, USER_ID));

    expect(result).toBe(false);
    expect(repository.findIssuerStatus).not.toHaveBeenCalled();
    expect(notificationService.notify).not.toHaveBeenCalled();
  });

  it('정지 발급자: UPDATE 조건에서 0행이 되어 false이고 알림이 없다', async () => {
    // 정지 발급자 코드는 저장소의 UPDATE가 바꾸지 않아요(빈 배열). SQL 조건은 itest에서 확인해요.
    const { notificationService, service, transaction } = setup({ used: [] });

    expect(await transaction((tx) => service.consume(tx, CODE, USER_ID))).toBe(false);
    expect(notificationService.notify).not.toHaveBeenCalled();
  });

  it('탈퇴 발급자: 사용은 되지만(true) 알림은 보내지 않는다', async () => {
    const { notificationService, service, transaction } = setup({
      used: [{ issuerType: 'USER', issuerUserId: ISSUER_ID }],
      issuerStatus: 'WITHDRAWN',
    });

    expect(await transaction((tx) => service.consume(tx, CODE, USER_ID))).toBe(true);
    expect(notificationService.notify).not.toHaveBeenCalled();
  });

  it('운영자 코드: 사용은 되지만(true) 알림은 보내지 않고 발급자 조회도 하지 않는다', async () => {
    const { repository, notificationService, service, transaction } = setup({
      used: [{ issuerType: 'ADMIN', issuerUserId: null }],
    });

    expect(await transaction((tx) => service.consume(tx, CODE, USER_ID))).toBe(true);
    expect(repository.findIssuerStatus).not.toHaveBeenCalled();
    expect(notificationService.notify).not.toHaveBeenCalled();
  });

  it('발급자 행을 찾지 못하면 사용은 되지만(true) 알림은 보내지 않는다', async () => {
    const { notificationService, service, transaction } = setup({
      used: [{ issuerType: 'USER', issuerUserId: ISSUER_ID }],
      issuerStatus: null,
    });

    expect(await transaction((tx) => service.consume(tx, CODE, USER_ID))).toBe(true);
    expect(notificationService.notify).not.toHaveBeenCalled();
  });
});

// ── check (2026-12-23 D 추가: Figma `인증하기` 단계, 코드를 쓰지 않고 확인만) ──────────

type UsableRow = { issuerType: 'USER' | 'ADMIN'; issuerUserId: number | null };

function setupCheck(options: {
  usable: UsableRow | null;
  issuer?: { nickname: string | null; status: 'ACTIVE' | 'SUSPENDED' | 'WITHDRAWN' } | null;
}) {
  const repository = {
    findUsable: vi.fn().mockResolvedValue(options.usable),
    findIssuerProfile: vi.fn().mockResolvedValue(options.issuer ?? null),
    consume: vi.fn(),
  };
  const notificationService = { notify: vi.fn() };
  const service = new InviteCodeService(
    repository as unknown as InviteCodesRepository,
    notificationService as unknown as NotificationService,
  );
  return { repository, notificationService, service, tx: {} as Tx };
}

describe('InviteCodeService.check', () => {
  it('쓸 수 없는 코드면 null (이유를 구분하지 않음)', async () => {
    const { service, repository, tx } = setupCheck({ usable: null });

    expect(await service.check(tx, CODE)).toBeNull();
    expect(repository.findUsable).toHaveBeenCalledWith(tx, CODE);
    expect(repository.findIssuerProfile).not.toHaveBeenCalled();
  });

  it('활동 중인 수호집사 코드면 발급자 닉네임을 돌려준다', async () => {
    const { service, repository, tx } = setupCheck({
      usable: { issuerType: 'USER', issuerUserId: ISSUER_ID },
      issuer: { nickname: '연남_대장집사', status: 'ACTIVE' },
    });

    expect(await service.check(tx, CODE)).toEqual({
      issuerType: 'USER',
      issuerNickname: '연남_대장집사',
    });
    expect(repository.findIssuerProfile).toHaveBeenCalledWith(tx, ISSUER_ID);
  });

  it('운영자 코드면 ADMIN · 닉네임 null로 통과하고 발급자를 조회하지 않는다', async () => {
    const { service, repository, tx } = setupCheck({
      usable: { issuerType: 'ADMIN', issuerUserId: null },
    });

    expect(await service.check(tx, CODE)).toEqual({ issuerType: 'ADMIN', issuerNickname: null });
    expect(repository.findIssuerProfile).not.toHaveBeenCalled();
  });

  it('탈퇴한 발급자 코드면 쓸 수는 있지만 닉네임은 null', async () => {
    const { service, tx } = setupCheck({
      usable: { issuerType: 'USER', issuerUserId: ISSUER_ID },
      issuer: { nickname: null, status: 'WITHDRAWN' },
    });

    expect(await service.check(tx, CODE)).toEqual({ issuerType: 'USER', issuerNickname: null });
  });

  it('코드를 쓰지 않고(consume 없음) 알림도 보내지 않는다', async () => {
    const { service, repository, notificationService, tx } = setupCheck({
      usable: { issuerType: 'USER', issuerUserId: ISSUER_ID },
      issuer: { nickname: '연남_대장집사', status: 'ACTIVE' },
    });

    await service.check(tx, CODE);
    expect(repository.consume).not.toHaveBeenCalled();
    expect(notificationService.notify).not.toHaveBeenCalled();
  });
});

describe('InviteCodeService.generate', () => {
  const tx = {} as Tx;
  const issuer = { issuerType: 'ADMIN' as const, adminId: 3, memo: null };
  function generator() {
    const tryInsert = vi.fn();
    return { tryInsert, service: new InviteCodeService({ tryInsert } as never, {} as never) };
  }
  it('같은 tx에서 충돌만 다시 시도하고 성공한 코드를 돌려준다', async () => {
    const { tryInsert, service } = generator();
    tryInsert.mockResolvedValueOnce(undefined).mockResolvedValueOnce(42);
    const result = await service.generate(tx, issuer);
    expect(tryInsert).toHaveBeenCalledTimes(2);
    expect(tryInsert).toHaveBeenLastCalledWith(tx, result.code, issuer);
    expect(result.id).toBe(42);
  });
  it('MY15 발급자도 전달할 수 있다', async () => {
    const { tryInsert, service } = generator();
    tryInsert.mockResolvedValue(99);
    const user = { issuerType: 'USER' as const, userId: 5 };
    const result = await service.generate(tx, user);
    expect(tryInsert).toHaveBeenCalledWith(tx, result.code, user);
  });
  it('5회 충돌하면 500', async () => {
    const { tryInsert, service } = generator();
    await expect(service.generate(tx, issuer)).rejects.toMatchObject({ status: 500 });
    expect(tryInsert).toHaveBeenCalledTimes(5);
  });
  it('다른 오류는 재시도하지 않는다', async () => {
    const { tryInsert, service } = generator();
    const error = new Error('FK');
    tryInsert.mockRejectedValue(error);
    await expect(service.generate(tx, issuer)).rejects.toBe(error);
    expect(tryInsert).toHaveBeenCalledTimes(1);
  });
});
