// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 승급 API 4개 단위 테스트 (코드 확인 · 코드 승급 · 승급 B 신청 · 내 심사 중 신청)
// 📍 이 파일: apps/server/src/guardian/guardian.service.api.test.ts
// 🔨 상태: 작성(2026-12-23) — 정책 04 §6.15 · §6.16 · §8.3, Figma 06~08 구역 기준.
// ══════════════════════════════════════════════════════════════
//
// DB 없이 서비스의 "판단"과 "부르는 순서"만 시험해요. 리포지토리 · E · A · C 서비스는 가짜(vi.fn)예요.
// 트랜잭션은 콜백에 빈 tx를 넘기는 가짜예요(콜백이 던지면 롤백된 셈).
// 실제 DB에서의 롤백(코드가 다시 UNUSED인지 등)은 이 테스트로 알 수 없어요.

import {
  BadRequestException,
  ConflictException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ERROR_CODE } from '@gilnyang/shared';
import { describe, expect, it, vi } from 'vitest';

import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import type { Tx } from '../common/transaction/transaction.types.js';
import type { PrismaService } from '../database/prisma.service.js';
import type { S3StorageService } from '../uploads/s3-storage.service.js';
import type { InviteCodeService } from '../invite-codes/invite-codes.service.js';
import type { NeighborhoodService } from '../neighborhoods/neighborhoods.service.js';
import type { NeighborhoodSearchService } from '../neighborhoods/neighborhood-search.service.js';
import type { NotificationService } from '../notifications/notifications.service.js';
import type { UsersService } from '../users/users.service.js';
import type { GuardianRepository } from './guardian.repository.js';
import { GuardianApplicationService } from './guardian.service.js';

const tx = {} as Tx;
const USER_ID = 42;
const butler: RequestUser = { id: USER_ID, role: 'BUTLER', status: 'ACTIVE' };
const guardian: RequestUser = { id: USER_ID, role: 'GUARDIAN_BUTLER', status: 'ACTIVE' };

// 카카오(C verifyRegion)가 확인해 준 값 — 저장되는 값이에요
const YEONNAM = {
  regionCode: '1144012400',
  regionName: '마포구 연남동',
  lat: 37.5644,
  lng: 126.922,
};
const SEONGSU = {
  regionCode: '1120011400',
  regionName: '성동구 성수동1가',
  lat: 37.54,
  lng: 127.05,
};
// 요청으로 오는 값 — 코드와 이름만. 이름이 달라도 저장은 카카오 값으로 해요
const YEONNAM_INPUT = { regionCode: YEONNAM.regionCode, regionName: '연남동' };
const SEONGSU_INPUT = { regionCode: SEONGSU.regionCode, regionName: '성수동1가' };
const VERIFIED: Record<string, typeof YEONNAM> = {
  [YEONNAM.regionCode]: YEONNAM,
  [SEONGSU.regionCode]: SEONGSU,
};
const KEY_1 = `private/evidence/${USER_ID}/0b6f1c1e-6a8e-4c11-9a43-4f7d0c1d2e3f.webp`;
const KEY_2 = `private/evidence/${USER_ID}/1c7f2d2f-7b9f-4d22-8b54-5a8e1d2e3f40.webp`;
const APPLICATION_ID = 31;
const CREATED_AT = new Date('2026-11-26T05:03:00Z'); // KST 14:03

function setup() {
  const repository = {
    findPendingByUser: vi.fn().mockResolvedValue(null),
    findPendingById: vi.fn().mockResolvedValue({ id: APPLICATION_ID, createdAt: CREATED_AT }),
    findApplicationRegions: vi.fn().mockResolvedValue([
      { slot: 1, ...YEONNAM },
      { slot: 2, ...SEONGSU },
    ]),
    countApplicationImages: vi.fn().mockResolvedValue(2),
    createApplication: vi.fn().mockResolvedValue(APPLICATION_ID),
  };
  const usersService = { promote: vi.fn().mockResolvedValue(true) };
  const neighborhoodService = { setInitial: vi.fn().mockResolvedValue(undefined) };
  const inviteCodeService = {
    check: vi.fn().mockResolvedValue({ issuerType: 'USER', issuerNickname: '연남_대장집사' }),
    consume: vi.fn().mockResolvedValue(true),
  };
  const neighborhoodSearch = {
    verifyRegion: vi.fn(
      async (code: string): Promise<typeof YEONNAM | null> => VERIFIED[code] ?? null,
    ),
  };
  const transaction = vi.fn((fn: (tx: Tx) => Promise<unknown>) => fn(tx));
  const service = new GuardianApplicationService(
    repository as unknown as GuardianRepository,
    { notify: vi.fn() } as unknown as NotificationService,
    usersService as unknown as UsersService,
    neighborhoodService as unknown as NeighborhoodService,
    inviteCodeService as unknown as InviteCodeService,
    { db: { transaction } } as unknown as PrismaService,
    neighborhoodSearch as unknown as NeighborhoodSearchService,
    {} as S3StorageService,
  );
  return {
    service,
    repository,
    usersService,
    neighborhoodService,
    inviteCodeService,
    neighborhoodSearch,
    transaction,
  };
}

/** 오류 응답 본문까지 확인해요 */
async function expectError(
  promise: Promise<unknown>,
  type: typeof BadRequestException | typeof ConflictException,
  code: string,
) {
  const error = await promise.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(type);
  expect((error as BadRequestException).getResponse()).toMatchObject({ code });
}

// ── 코드 확인 (Figma `인증하기`) ─────────────────────────────

describe('checkInviteCode', () => {
  it('정리한 코드로 E check를 부르고 발급자 닉네임을 돌려줘요', async () => {
    const { service, inviteCodeService } = setup();

    expect(await service.checkInviteCode(butler, ' 5jrv3mkc ')).toEqual({
      issuerType: 'USER',
      issuerNickname: '연남_대장집사',
    });
    expect(inviteCodeService.check).toHaveBeenCalledWith(tx, 'GN-5JRV-3MKC');
  });

  it('운영자 코드면 ADMIN + 닉네임 대신 `운영자`', async () => {
    const { service, inviteCodeService } = setup();
    inviteCodeService.check.mockResolvedValueOnce({ issuerType: 'ADMIN', issuerNickname: null });

    expect(await service.checkInviteCode(butler, 'GN-5JRV-3MKC')).toEqual({
      issuerType: 'ADMIN',
      issuerNickname: '운영자',
    });
  });

  it('발급한 수호집사가 탈퇴했으면(닉네임 없음) WITHDRAWN + `탈퇴한 사용자`', async () => {
    const { service, inviteCodeService } = setup();
    inviteCodeService.check.mockResolvedValueOnce({ issuerType: 'USER', issuerNickname: null });

    expect(await service.checkInviteCode(butler, 'GN-5JRV-3MKC')).toEqual({
      issuerType: 'WITHDRAWN',
      issuerNickname: '탈퇴한 사용자',
    });
  });

  it('닉네임이 `운영자`인 수호집사의 코드는 USER라서 운영자 코드와 구분돼요', async () => {
    const { service, inviteCodeService } = setup();
    inviteCodeService.check.mockResolvedValueOnce({ issuerType: 'USER', issuerNickname: '운영자' });

    expect(await service.checkInviteCode(butler, 'GN-5JRV-3MKC')).toEqual({
      issuerType: 'USER',
      issuerNickname: '운영자',
    });
  });

  it('쓸 수 없는 코드면 400 INVALID_INVITE_CODE', async () => {
    const { service, inviteCodeService } = setup();
    inviteCodeService.check.mockResolvedValueOnce(null);

    await expectError(
      service.checkInviteCode(butler, 'GN-5JRV-3MKC'),
      BadRequestException,
      ERROR_CODE.INVALID_INVITE_CODE,
    );
  });

  it('형식이 틀리면 DB에 가지 않고 같은 400', async () => {
    const { service, transaction } = setup();

    await expectError(
      service.checkInviteCode(butler, '5JRV'),
      BadRequestException,
      ERROR_CODE.INVALID_INVITE_CODE,
    );
    expect(transaction).not.toHaveBeenCalled();
  });

  it('이미 수호집사면 409 ALREADY_GUARDIAN, 코드는 보지 않아요', async () => {
    const { service, inviteCodeService } = setup();

    await expectError(
      service.checkInviteCode(guardian, 'GN-5JRV-3MKC'),
      ConflictException,
      ERROR_CODE.ALREADY_GUARDIAN,
    );
    expect(inviteCodeService.check).not.toHaveBeenCalled();
  });
});

// ── 코드 승급 ────────────────────────────────────────────────

describe('promoteByCode', () => {
  const dto = { code: 'gn-5jrv-3mkc', neighborhoods: [YEONNAM_INPUT, SEONGSU_INPUT] };

  it('한 tx에서 consume → promote(INVITE_CODE) → setInitial(slot 1, 2) 순서로 불러요', async () => {
    const { service, inviteCodeService, usersService, neighborhoodService, transaction } = setup();

    await expect(service.promoteByCode(butler, dto)).resolves.toBeUndefined();

    expect(transaction).toHaveBeenCalledTimes(1);
    expect(inviteCodeService.consume).toHaveBeenCalledWith(tx, 'GN-5JRV-3MKC', USER_ID);
    expect(usersService.promote).toHaveBeenCalledWith(tx, USER_ID, 'INVITE_CODE');
    expect(neighborhoodService.setInitial).toHaveBeenCalledWith(tx, USER_ID, [
      { slot: 1, ...YEONNAM },
      { slot: 2, ...SEONGSU },
    ]);
    const order = [
      inviteCodeService.consume.mock.invocationCallOrder[0],
      usersService.promote.mock.invocationCallOrder[0],
      neighborhoodService.setInitial.mock.invocationCallOrder[0],
    ];
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('동네가 1곳이면 slot 1만 넣어요', async () => {
    const { service, neighborhoodService } = setup();

    await service.promoteByCode(butler, { code: 'GN-5JRV-3MKC', neighborhoods: [YEONNAM_INPUT] });

    expect(neighborhoodService.setInitial).toHaveBeenCalledWith(tx, USER_ID, [
      { slot: 1, ...YEONNAM },
    ]);
  });

  it('consume이 false면 400 INVALID_INVITE_CODE, 승급 · 동네 저장은 하지 않아요', async () => {
    const { service, inviteCodeService, usersService, neighborhoodService } = setup();
    inviteCodeService.consume.mockResolvedValueOnce(false);

    await expectError(
      service.promoteByCode(butler, dto),
      BadRequestException,
      ERROR_CODE.INVALID_INVITE_CODE,
    );
    expect(usersService.promote).not.toHaveBeenCalled();
    expect(neighborhoodService.setInitial).not.toHaveBeenCalled();
  });

  it('promote가 false(그사이 수호집사가 됨)면 409 ALREADY_GUARDIAN으로 롤백, 동네 저장 안 함', async () => {
    const { service, usersService, neighborhoodService } = setup();
    usersService.promote.mockResolvedValueOnce(false);

    await expectError(
      service.promoteByCode(butler, dto),
      ConflictException,
      ERROR_CODE.ALREADY_GUARDIAN,
    );
    expect(neighborhoodService.setInitial).not.toHaveBeenCalled();
  });

  it('setInitial 오류는 그대로 던져요(트랜잭션이 되돌아가도록)', async () => {
    const { service, neighborhoodService } = setup();
    const failure = new ConflictException('이미 활동 동네가 있어요.');
    neighborhoodService.setInitial.mockRejectedValueOnce(failure);

    await expect(service.promoteByCode(butler, dto)).rejects.toBe(failure);
  });

  it('형식이 틀리면 트랜잭션 없이 400', async () => {
    const { service, transaction } = setup();

    await expectError(
      service.promoteByCode(butler, { ...dto, code: 'GN-5JRV' }),
      BadRequestException,
      ERROR_CODE.INVALID_INVITE_CODE,
    );
    expect(transaction).not.toHaveBeenCalled();
  });

  it('이미 수호집사면 409, 코드를 쓰지 않아요', async () => {
    const { service, inviteCodeService } = setup();

    await expectError(
      service.promoteByCode(guardian, dto),
      ConflictException,
      ERROR_CODE.ALREADY_GUARDIAN,
    );
    expect(inviteCodeService.consume).not.toHaveBeenCalled();
  });
  it('동네는 트랜잭션 전에 요청의 코드 · 이름으로 verifyRegion을 불러요', async () => {
    const { service, neighborhoodSearch, transaction } = setup();

    await service.promoteByCode(butler, dto);

    expect(neighborhoodSearch.verifyRegion).toHaveBeenCalledTimes(2);
    expect(neighborhoodSearch.verifyRegion).toHaveBeenCalledWith(YEONNAM.regionCode, '연남동');
    expect(neighborhoodSearch.verifyRegion).toHaveBeenCalledWith(SEONGSU.regionCode, '성수동1가');
    expect(neighborhoodSearch.verifyRegion.mock.invocationCallOrder[1]).toBeLessThan(
      transaction.mock.invocationCallOrder[0],
    );
  });

  it('확인되지 않는 동네가 있으면 400 `동네를 다시 선택해 주세요.`, 트랜잭션 · 코드 사용 없음', async () => {
    const { service, neighborhoodSearch, inviteCodeService, transaction } = setup();
    neighborhoodSearch.verifyRegion.mockResolvedValueOnce(YEONNAM).mockResolvedValueOnce(null);

    const error = await service.promoteByCode(butler, dto).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).getResponse()).toMatchObject({
      message: '동네를 다시 선택해 주세요.',
    });
    expect(transaction).not.toHaveBeenCalled();
    expect(inviteCodeService.consume).not.toHaveBeenCalled();
  });

  it('카카오 장애(503)는 그대로 던지고 코드를 쓰지 않아요', async () => {
    const { service, neighborhoodSearch, inviteCodeService, transaction } = setup();
    const outage = new ServiceUnavailableException();
    neighborhoodSearch.verifyRegion.mockRejectedValueOnce(outage);

    await expect(service.promoteByCode(butler, dto)).rejects.toBe(outage);
    expect(transaction).not.toHaveBeenCalled();
    expect(inviteCodeService.consume).not.toHaveBeenCalled();
  });

  it('형식이 틀린 코드면 카카오를 부르지 않아요', async () => {
    const { service, neighborhoodSearch } = setup();

    await service.promoteByCode(butler, { ...dto, code: 'GN-5JRV' }).catch(() => undefined);
    expect(neighborhoodSearch.verifyRegion).not.toHaveBeenCalled();
  });
});

// ── 승급 B 신청 ──────────────────────────────────────────────

describe('apply', () => {
  const dto = {
    intro: '연남동 골목에서 2년째 고양이 세 마리 밥을 챙기고 있어요.',
    imageKeys: [KEY_1, KEY_2],
    neighborhoods: [YEONNAM_INPUT, SEONGSU_INPUT],
  };

  const expected = {
    id: APPLICATION_ID,
    status: 'PENDING',
    createdAt: '2026-11-26T14:03:00+09:00',
    neighborhoods: [
      { slot: 1, regionName: '마포구 연남동' },
      { slot: 2, regionName: '성동구 성수동1가' },
    ],
    imageCount: 2,
  };

  it('신청서를 만들고 접수 완료 화면 칸을 돌려줘요 (createdAt은 KST)', async () => {
    const { service, repository } = setup();

    expect(await service.apply(butler, dto)).toEqual(expected);
    expect(repository.createApplication).toHaveBeenCalledWith(tx, {
      userId: USER_ID,
      intro: dto.intro,
      imageKeys: [KEY_1, KEY_2],
      regions: [YEONNAM, SEONGSU],
    });
    expect(repository.findPendingById).toHaveBeenCalledWith(tx, APPLICATION_ID);
  });

  it('남이 올린 사진 키가 섞이면 400, 저장하지 않아요', async () => {
    const { service, transaction } = setup();
    const othersKey = 'private/evidence/7/0b6f1c1e-6a8e-4c11-9a43-4f7d0c1d2e3f.webp';

    await expect(
      service.apply(butler, { ...dto, imageKeys: [KEY_1, othersKey] }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(transaction).not.toHaveBeenCalled();
  });

  it('id 앞자리만 같은 키(42 → 421)도 남의 키로 봐요', async () => {
    const { service } = setup();
    const lookalike = 'private/evidence/421/0b6f1c1e-6a8e-4c11-9a43-4f7d0c1d2e3f.webp';

    await expect(service.apply(butler, { ...dto, imageKeys: [lookalike] })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('심사 중 신청이 있으면 409 APPLICATION_ALREADY_PENDING, 만들지 않아요', async () => {
    const { service, repository } = setup();
    repository.findPendingByUser.mockResolvedValueOnce({ id: 9, createdAt: CREATED_AT });

    await expectError(
      service.apply(butler, dto),
      ConflictException,
      ERROR_CODE.APPLICATION_ALREADY_PENDING,
    );
    expect(repository.createApplication).not.toHaveBeenCalled();
  });

  it('동시에 두 번 눌러 DB 부분 유니크에 걸리면 409 APPLICATION_ALREADY_PENDING', async () => {
    const { service, transaction } = setup();
    transaction.mockRejectedValueOnce(
      Object.assign(new Error('duplicate'), {
        sqlState: '23505',
        constraint: 'uq_guardian_applications_pending_9c2d2be2',
      }),
    );

    await expectError(
      service.apply(butler, dto),
      ConflictException,
      ERROR_CODE.APPLICATION_ALREADY_PENDING,
    );
  });

  it('다른 UNIQUE · DB 오류는 그대로 던져요', async () => {
    const { service, transaction } = setup();
    const other = Object.assign(new Error('dup'), {
      sqlState: '23505',
      constraint: 'something_else',
    });
    transaction.mockRejectedValueOnce(other);

    await expect(service.apply(butler, dto)).rejects.toBe(other);
  });

  it('이미 수호집사면 409 ALREADY_GUARDIAN', async () => {
    const { service, transaction } = setup();

    await expectError(service.apply(guardian, dto), ConflictException, ERROR_CODE.ALREADY_GUARDIAN);
    expect(transaction).not.toHaveBeenCalled();
  });
  it('신청 동네는 카카오가 확인한 이름 · 좌표로 저장해요 (요청 이름이 달라도)', async () => {
    const { service, repository } = setup();

    await service.apply(butler, dto);

    expect(repository.createApplication).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({ regions: [YEONNAM, SEONGSU] }),
    );
  });

  it('확인되지 않는 동네가 있으면 400, 트랜잭션 없음', async () => {
    const { service, neighborhoodSearch, repository, transaction } = setup();
    neighborhoodSearch.verifyRegion.mockResolvedValueOnce(null);

    await expect(service.apply(butler, dto)).rejects.toBeInstanceOf(BadRequestException);
    expect(transaction).not.toHaveBeenCalled();
    expect(repository.createApplication).not.toHaveBeenCalled();
  });

  it('남의 사진 키면 카카오를 부르기 전에 400', async () => {
    const { service, neighborhoodSearch } = setup();
    const foreign = KEY_1.replace(`/${USER_ID}/`, '/7/');

    await service.apply(butler, { ...dto, imageKeys: [foreign] }).catch(() => undefined);
    expect(neighborhoodSearch.verifyRegion).not.toHaveBeenCalled();
  });
});

// ── 내 심사 중 신청 ──────────────────────────────────────────

describe('getMyPendingApplication', () => {
  it('심사 중 신청이 없으면 application: null', async () => {
    const { service, repository } = setup();

    expect(await service.getMyPendingApplication(USER_ID)).toEqual({ application: null });
    expect(repository.findPendingByUser).toHaveBeenCalledWith(tx, USER_ID);
    expect(repository.findApplicationRegions).not.toHaveBeenCalled();
  });

  it('있으면 신청 일시(KST) · 동네(slot 순) · 사진 수를 돌려줘요', async () => {
    const { service, repository } = setup();
    repository.findPendingByUser.mockResolvedValueOnce({
      id: APPLICATION_ID,
      createdAt: CREATED_AT,
    });

    expect(await service.getMyPendingApplication(USER_ID)).toEqual({
      application: {
        id: APPLICATION_ID,
        status: 'PENDING',
        createdAt: '2026-11-26T14:03:00+09:00',
        neighborhoods: [
          { slot: 1, regionName: '마포구 연남동' },
          { slot: 2, regionName: '성동구 성수동1가' },
        ],
        imageCount: 2,
      },
    });
    expect(repository.countApplicationImages).toHaveBeenCalledWith(tx, APPLICATION_ID);
  });
});
