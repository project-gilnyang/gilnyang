// ══════════════════════════════════════════════════════════════
// 👤 담당: D — SosService SOS API 7개 단위 테스트
// 📍 이 파일: apps/server/src/feeding-sos/feeding-sos.service.api.test.ts
// 🔨 상태: API 7개 일반 테스트 · 자정 경계 테스트(2026-12-21) · 밥자리 삭제 · 운영 조치 마감 SOS의 3km 이웃 열람(2026-12-22) · SOS 작성 SOS_CREATED 알림(2026-12-23) · 운영자 정지 경합(트랜잭션 안 상태 확인, 2026-12-28) — 권한 · 404/403/409/400 · 연타 · 알림 예약 · KST 자정 · 시간대 · 주 경계.
// ══════════════════════════════════════════════════════════════
//
// DB 없이 서비스의 "판단"만 시험해요. 리포지토리 · C SpotCoreService는 가짜(vi.fn)로 바꿔 끼워요.
// 트랜잭션은 콜백에 빈 tx를 그대로 넘기는 가짜예요. 알림은 afterCommit을 가짜로 바꿔 예약만 모아요.
// "지금"은 KST 2026-12-17(목) 12:00으로 고정해요. 다음 주 일요일은 12-27이에요.

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ERROR_CODE, ERROR_DEFINITIONS } from '@gilnyang/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import type { PrismaService } from '../database/prisma.service.js';
import type { SpotCoreService } from '../feeding-spots/spot-core.service.js';
import type { NeighborhoodService } from '../neighborhoods/neighborhoods.service.js';
import type { NotificationService } from '../notifications/notifications.service.js';
import type { ImageUrlService } from '../uploads/image-url.service.js';
import type { FeedingSosRepository, SosRow, SpotForSos } from './feeding-sos.repository.js';
import type { SpotForSosDetail } from './feeding-sos.types.js';
import { SosService } from './feeding-sos.service.js';

const { scheduled } = vi.hoisted(() => ({
  scheduled: [] as { tx: unknown; fn: () => unknown }[],
}));
vi.mock('../common/transaction/after-commit.js', () => ({
  afterCommit: (tx: unknown, fn: () => unknown) => {
    scheduled.push({ tx, fn });
  },
}));

/** 예약된 알림을 커밋 후처럼 실행해요. */
async function runScheduled() {
  for (const job of scheduled) await job.fn();
}

type Tx = Parameters<SosService['closeActiveBySpot']>[0];
const tx = {} as Tx;

const TODAY = '2026-12-17';
const YESTERDAY = '2026-12-16';
const TOMORROW = '2026-12-18';
const SOS_ID = 77;
const SPOT_ID = 12;
const ALIAS = '연남동 골목 밥자리';
const REQUESTER_ID = 1;
const ACCEPTOR_ID = 2;
const NEIGHBOR_ID = 3;

function guardian(id: number): RequestUser {
  return { id, role: 'GUARDIAN_BUTLER', status: 'ACTIVE' };
}
const requester = guardian(REQUESTER_ID);
const acceptor = guardian(ACCEPTOR_ID);
const neighbor = guardian(NEIGHBOR_ID);

/** 가짜 DB의 SOS 한 건. 기본은 오늘 저녁 · OPEN */
function sosRow(over: Partial<SosRow> = {}): SosRow {
  return {
    id: SOS_ID,
    spotId: SPOT_ID,
    requesterId: REQUESTER_ID,
    targetDate: TODAY,
    timeSlot: 'EVENING',
    memo: '사료는 문 옆 통에 있어요.',
    status: 'OPEN',
    closeReason: null,
    acceptedByUserId: null,
    acceptedAt: null,
    completedAt: null,
    createdAt: new Date('2026-12-16T12:00:00Z'), // KST 12-16 21:00
    ...over,
  };
}

function acceptedRow(over: Partial<SosRow> = {}): SosRow {
  return sosRow({
    status: 'ACCEPTED',
    acceptedByUserId: ACCEPTOR_ID,
    acceptedAt: new Date('2026-12-17T00:10:00Z'), // KST 09:10
    ...over,
  });
}

function completedRow(over: Partial<SosRow> = {}): SosRow {
  return acceptedRow({
    status: 'COMPLETED',
    completedAt: new Date('2026-12-17T02:00:00Z'), // KST 11:00
    ...over,
  });
}

/** 가짜 DB의 밥자리. 기본은 요청자의 정상 밥자리 */
function spotRow(over: Partial<SpotForSos> = {}): SpotForSos {
  return {
    id: SPOT_ID,
    authorId: REQUESTER_ID,
    alias: ALIAS,
    lat: 37.5635,
    lng: 126.9235,
    isHiddenByAdmin: false,
    deletedAt: null,
    ...over,
  };
}

const ADDRESS = '서울 마포구 연남동 224-12';
const IMAGE_KEY = 'feeding-spots/12/first.jpg';

/** 상세 카드용 밥자리(Figma ⑦-1 · ⑰). 기본은 요청자의 정상 밥자리 */
function detailSpotRow(over: Partial<SpotForSosDetail> = {}): SpotForSosDetail {
  return {
    alias: ALIAS,
    authorId: REQUESTER_ID,
    regionName: '마포구 연남동',
    address: ADDRESS,
    lat: 37.5635,
    lng: 126.9235,
    isHiddenByAdmin: false,
    deletedAt: null,
    ...over,
  };
}

/** 기본값을 넣은 가짜 리포지토리 · 트랜잭션 · C 서비스와, 그걸 넣은 SosService를 만들어요. */
function setup(sos: SosRow | null = sosRow()) {
  const repository = {
    // 트랜잭션 안에서 다시 읽는 요청자 상태. 기본은 활동 중
    lockUserStatus: vi.fn().mockResolvedValue('ACTIVE'),
    findSpot: vi.fn().mockResolvedValue(spotRow()),
    lockSpot: vi.fn().mockResolvedValue(spotRow()),
    hasActiveSos: vi.fn().mockResolvedValue(false),
    createSos: vi.fn().mockResolvedValue(SOS_ID),
    findSosById: vi.fn().mockResolvedValue(sos),
    findNickname: vi.fn().mockResolvedValue('길냥이'),
    findSpotAliases: vi.fn().mockResolvedValue([{ id: SPOT_ID, alias: ALIAS }]),
    findSpotForDetail: vi.fn().mockResolvedValue(detailSpotRow()),
    findFirstSpotImageKey: vi.fn().mockResolvedValue(IMAGE_KEY),
    closeByRequester: vi.fn().mockResolvedValue([]),
    acceptOpen: vi.fn().mockResolvedValue([]),
    giveUp: vi.fn().mockResolvedValue([]),
    complete: vi.fn().mockResolvedValue([]),
    cancelComplete: vi.fn().mockResolvedValue([]),
    hasCompletedSosOn: vi.fn().mockResolvedValue(false),
    createNeighborLogIfAbsent: vi.fn().mockResolvedValue(1),
    deleteNeighborLog: vi.fn().mockResolvedValue(1),
  };
  const notificationService = { notify: vi.fn().mockResolvedValue(undefined) };
  const prismaService = {
    db: { transaction: vi.fn((fn: (t: Tx) => Promise<unknown>) => fn(tx)) },
  };
  const spotCoreService = {
    canView: vi.fn().mockResolvedValue(true),
    changeFeedCount: vi.fn().mockResolvedValue(undefined),
  };
  // 밥자리 3km 안 수호집사 ID (C). 기본은 아무도 없음
  const neighborhoodService = {
    findGuardianIdsWithin: vi.fn().mockResolvedValue([]),
  };
  // 사진 서명(B). 키를 그대로 넣은 가짜 URL
  const imageUrlService = { sign: vi.fn((key: string) => Promise.resolve(`signed:${key}`)) };
  const service = new SosService(
    repository as unknown as FeedingSosRepository,
    notificationService as unknown as NotificationService,
    prismaService as unknown as PrismaService,
    spotCoreService as unknown as SpotCoreService,
    neighborhoodService as unknown as NeighborhoodService,
    imageUrlService as unknown as ImageUrlService,
  );
  return {
    service,
    repository,
    notificationService,
    prismaService,
    spotCoreService,
    neighborhoodService,
    imageUrlService,
  };
}

/** SOS API가 { code, message }로 던지는 오류 code */
type SosErrorCode =
  | 'SOS_DATE_OUT_OF_RANGE'
  | 'TIME_SLOT_PASSED'
  | 'SOS_ALREADY_ACTIVE'
  | 'STATE_CHANGED'
  | 'SOS_ENDED'
  | 'SOS_SPOT_DELETED'
  | 'SOS_NOT_TARGET_DATE'
  | 'NEW_SOS_EXISTS';

/** 오류 종류와 응답 본문({ code, message })을 확인해요. code가 없으면 종류만 봐요. */
async function expectError(
  promise: Promise<unknown>,
  type: new (...args: never[]) => Error,
  code?: SosErrorCode,
) {
  const error = await promise.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(type);
  if (code) {
    expect((error as ConflictException).getResponse()).toEqual({
      code: ERROR_CODE[code],
      message: ERROR_DEFINITIONS[code].message,
    });
  }
}

/** 요청자에게 가는 알림 한 건의 모양 (정책 01 §6.5) */
function requesterNotice(type: string, title: string) {
  return {
    userId: REQUESTER_ID,
    type,
    title,
    targetName: ALIAS,
    targetType: 'SOS',
    targetId: SOS_ID,
  };
}

const changed = { id: SOS_ID, spotId: SPOT_ID, requesterId: REQUESTER_ID };

beforeEach(() => {
  scheduled.length = 0;
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-17T03:00:00Z')); // KST 12-17(목) 12:00
});

afterEach(() => {
  vi.useRealTimers();
});

// ── create ─────────────────────────────────────────────────────

describe('SosService.create', () => {
  const input = {
    targetDate: TODAY,
    timeSlot: 'EVENING' as const,
    memo: '사료는 문 옆 통에 있어요.',
  };

  it('밥자리를 잠근 뒤 SOS를 만들고 요청자 시점의 상세를 돌려줘요 (시각은 KST)', async () => {
    const { service, repository } = setup();

    const detail = await service.create(REQUESTER_ID, SPOT_ID, input);

    expect(repository.lockSpot).toHaveBeenCalledWith(tx, SPOT_ID);
    expect(repository.createSos).toHaveBeenCalledWith(tx, {
      spotId: SPOT_ID,
      requesterId: REQUESTER_ID,
      ...input,
    });
    expect(repository.lockSpot.mock.invocationCallOrder[0]).toBeLessThan(
      repository.createSos.mock.invocationCallOrder[0]!,
    );
    expect(detail).toEqual({
      id: SOS_ID,
      spot: {
        id: SPOT_ID,
        alias: ALIAS,
        state: 'VISIBLE',
        regionName: '마포구 연남동',
        address: ADDRESS,
        lat: 37.5635,
        lng: 126.9235,
        imageUrl: `signed:${IMAGE_KEY}`,
      },
      requesterNickname: '길냥이',
      acceptorNickname: null,
      targetDate: TODAY,
      timeSlot: 'EVENING',
      memo: '사료는 문 옆 통에 있어요.',
      status: 'OPEN',
      closeReason: null,
      viewerRole: 'REQUESTER',
      acceptedAt: null,
      completedAt: null,
      createdAt: '2026-12-16T21:00:00+09:00',
    });
    expect(scheduled).toHaveLength(1); // SOS_CREATED 알림 1건 예약 (받는 사람은 커밋 뒤에 찾아요)
  });

  // ── SOS_CREATED (정책 04 §6.6, 2026-12-23 팀 결정) ──
  function createdNotice(userId: number) {
    return {
      userId,
      type: 'SOS_CREATED',
      title: '🚨 근처 밥자리에 급식 SOS가 열렸어요',
      targetName: ALIAS,
      targetType: 'SOS',
      targetId: SOS_ID,
    };
  }

  it('커밋 뒤에 밥자리 3km 안 수호집사(요청자 제외)를 찾아 한 명씩 SOS_CREATED를 저장해요', async () => {
    const { service, neighborhoodService, notificationService } = setup();
    neighborhoodService.findGuardianIdsWithin.mockResolvedValue([NEIGHBOR_ID, 99]);

    await service.create(REQUESTER_ID, SPOT_ID, input);

    // 커밋 전에는 조회도 저장도 하지 않아요
    expect(neighborhoodService.findGuardianIdsWithin).not.toHaveBeenCalled();
    expect(notificationService.notify).not.toHaveBeenCalled();
    expect(scheduled).toHaveLength(1);
    expect(scheduled[0]!.tx).toBe(tx);

    await runScheduled();
    expect(neighborhoodService.findGuardianIdsWithin).toHaveBeenCalledWith(37.5635, 126.9235, 3, {
      excludeUserId: REQUESTER_ID,
    });
    expect(notificationService.notify).toHaveBeenCalledTimes(2);
    expect(notificationService.notify).toHaveBeenCalledWith(createdNotice(NEIGHBOR_ID));
    expect(notificationService.notify).toHaveBeenCalledWith(createdNotice(99));
  });

  it('3km 안에 아무도 없으면 알림 없이 끝나요 (작성자에게도 따로 알리지 않음)', async () => {
    const { service, notificationService } = setup();

    await service.create(REQUESTER_ID, SPOT_ID, input);
    await runScheduled();

    expect(notificationService.notify).not.toHaveBeenCalled();
  });

  it('한 사람 저장이 실패해도 나머지에게는 보내고, 던지지 않아요', async () => {
    const { service, neighborhoodService, notificationService } = setup();
    neighborhoodService.findGuardianIdsWithin.mockResolvedValue([NEIGHBOR_ID, 99]);
    notificationService.notify.mockRejectedValueOnce(new Error('DB 오류'));
    const logError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    await service.create(REQUESTER_ID, SPOT_ID, input);
    await expect(runScheduled()).resolves.toBeUndefined();

    expect(notificationService.notify).toHaveBeenCalledTimes(2);
    expect(notificationService.notify).toHaveBeenLastCalledWith(createdNotice(99));
    expect(logError).toHaveBeenCalledTimes(1);
    logError.mockRestore();
  });

  it('닉네임이 없으면 빈 문자열, 밥자리를 못 읽으면 DELETED · 빈 별칭으로 내려요', async () => {
    const { service, repository } = setup();
    repository.findNickname.mockResolvedValue(null);
    repository.findSpotForDetail.mockResolvedValue(null);

    const detail = await service.create(REQUESTER_ID, SPOT_ID, input);

    expect(detail.requesterNickname).toBe('');
    expect(detail.spot).toEqual({
      id: SPOT_ID,
      alias: '',
      state: 'DELETED',
      regionName: null,
      address: null,
      lat: null,
      lng: null,
      imageUrl: null,
    });
  });

  it.each([
    ['어제', YESTERDAY],
    ['다음 주 월요일', '2026-12-28'],
  ])('대상일이 %s이면 400 SOS_DATE_OUT_OF_RANGE, 트랜잭션도 열지 않아요', async (_label, date) => {
    const { service, prismaService } = setup();

    await expectError(
      service.create(REQUESTER_ID, SPOT_ID, { ...input, targetDate: date }),
      BadRequestException,
      'SOS_DATE_OUT_OF_RANGE',
    );
    expect(prismaService.db.transaction).not.toHaveBeenCalled();
  });

  it.each([TODAY, TOMORROW, '2026-12-27'])(
    '대상일 %s(오늘 ~ 다음 주 일요일)는 만들어요',
    async (date) => {
      const { service, repository } = setup();

      await service.create(REQUESTER_ID, SPOT_ID, { ...input, targetDate: date });

      expect(repository.createSos).toHaveBeenCalledTimes(1);
    },
  );

  it('오늘 이미 끝난 시간대(12시 이후 MORNING)는 400 TIME_SLOT_PASSED', async () => {
    const { service, repository } = setup();

    await expectError(
      service.create(REQUESTER_ID, SPOT_ID, { ...input, timeSlot: 'MORNING' }),
      BadRequestException,
      'TIME_SLOT_PASSED',
    );
    expect(repository.createSos).not.toHaveBeenCalled();
  });

  it.each([
    ['오늘 ANY', TODAY, 'ANY'],
    ['오늘 AFTERNOON', TODAY, 'AFTERNOON'],
    ['내일 MORNING', TOMORROW, 'MORNING'],
  ] as const)('%s은 지난 시간대가 아니라 만들어요', async (_label, date, timeSlot) => {
    const { service, repository } = setup();

    await service.create(REQUESTER_ID, SPOT_ID, { ...input, targetDate: date, timeSlot });

    expect(repository.createSos).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['없는 밥자리', null],
    ['남의 밥자리', spotRow({ authorId: NEIGHBOR_ID })],
    ['삭제된 밥자리', spotRow({ deletedAt: new Date('2026-12-16T00:00:00Z') })],
  ])('%s면 404', async (_label, spot) => {
    const { service, repository } = setup();
    repository.lockSpot.mockResolvedValue(spot);

    await expectError(service.create(REQUESTER_ID, SPOT_ID, input), NotFoundException);
    expect(repository.createSos).not.toHaveBeenCalled();
  });

  it('운영자가 숨긴 밥자리면 403', async () => {
    const { service, repository } = setup();
    repository.lockSpot.mockResolvedValue(spotRow({ isHiddenByAdmin: true }));

    await expectError(service.create(REQUESTER_ID, SPOT_ID, input), ForbiddenException);
    expect(repository.createSos).not.toHaveBeenCalled();
  });

  it('활성 SOS가 이미 있으면 409 SOS_ALREADY_ACTIVE', async () => {
    const { service, repository } = setup();
    repository.hasActiveSos.mockResolvedValue(true);

    await expectError(
      service.create(REQUESTER_ID, SPOT_ID, input),
      ConflictException,
      'SOS_ALREADY_ACTIVE',
    );
    expect(repository.hasActiveSos).toHaveBeenCalledWith(tx, SPOT_ID);
    expect(repository.createSos).not.toHaveBeenCalled();
  });
});

// ── getDetail ──────────────────────────────────────────────────

describe('SosService.getDetail', () => {
  it('없는 SOS는 404', async () => {
    const { service } = setup(null);

    await expectError(service.getDetail(neighbor, SOS_ID), NotFoundException);
  });

  it.each([
    ['요청자 마감', sosRow({ status: 'CLOSED', closeReason: 'OWNER_CLOSED' })],
    ['만료', sosRow({ status: 'EXPIRED' })],
    ['밥자리 삭제로 마감', sosRow({ status: 'CLOSED', closeReason: 'SPOT_DELETED' })],
  ])('요청자는 %s도 봐요', async (_label, sos) => {
    const { service, spotCoreService } = setup(sos);

    const detail = await service.getDetail(requester, SOS_ID);

    expect(detail.viewerRole).toBe('REQUESTER');
    expect(spotCoreService.canView).not.toHaveBeenCalled();
  });

  it.each([
    ['요청자 마감', acceptedRow({ status: 'CLOSED', closeReason: 'OWNER_CLOSED' })],
    ['만료', acceptedRow({ status: 'EXPIRED' })],
  ])('%s는 수락자 · 이웃 모두 404 (canView · 3km 조회도 부르지 않음)', async (_label, sos) => {
    for (const user of [acceptor, neighbor]) {
      const { service, spotCoreService, neighborhoodService } = setup(sos);
      await expectError(service.getDetail(user, SOS_ID), NotFoundException);
      expect(spotCoreService.canView).not.toHaveBeenCalled();
      expect(neighborhoodService.findGuardianIdsWithin).not.toHaveBeenCalled();
    }
  });

  describe.each(['SPOT_DELETED', 'ADMIN_ACTION'] as const)('%s 마감 (㊱ · ㊱-1)', (closeReason) => {
    const closed = () => acceptedRow({ status: 'CLOSED', closeReason });

    it('수락자는 3km 조회 없이 봐요', async () => {
      const { service, neighborhoodService } = setup(closed());

      const detail = await service.getDetail(acceptor, SOS_ID);

      expect(detail.viewerRole).toBe('ACCEPTOR');
      expect(detail.closeReason).toBe(closeReason);
      expect(neighborhoodService.findGuardianIdsWithin).not.toHaveBeenCalled();
    });

    it('밥자리 3km 안 수호집사는 봐요 (삭제 · 숨김이라 canView 대신 C 3km 함수)', async () => {
      const { service, repository, spotCoreService, neighborhoodService } = setup(closed());
      repository.findSpot.mockResolvedValue(
        spotRow({ deletedAt: new Date('2026-12-17T05:00:00Z'), isHiddenByAdmin: true }),
      );
      neighborhoodService.findGuardianIdsWithin.mockResolvedValue([99, NEIGHBOR_ID]);

      const detail = await service.getDetail(neighbor, SOS_ID);

      expect(detail.viewerRole).toBe('NEIGHBOR');
      expect(detail.closeReason).toBe(closeReason);
      expect(neighborhoodService.findGuardianIdsWithin).toHaveBeenCalledWith(37.5635, 126.9235, 3);
      expect(spotCoreService.canView).not.toHaveBeenCalled();
    });

    it('3km 밖 사람(주소로 직접 들어옴)은 404 (㉟)', async () => {
      const { service, neighborhoodService } = setup(closed());
      neighborhoodService.findGuardianIdsWithin.mockResolvedValue([99]);

      await expectError(service.getDetail(neighbor, SOS_ID), NotFoundException);
    });

    it('밥자리 행이 없으면 404', async () => {
      const { service, repository, neighborhoodService } = setup(closed());
      repository.findSpot.mockResolvedValue(null);

      await expectError(service.getDetail(neighbor, SOS_ID), NotFoundException);
      expect(neighborhoodService.findGuardianIdsWithin).not.toHaveBeenCalled();
    });
  });

  it('수락자는 대상일 자정 전이면 canView 없이 봐요 (3km 밖 예외)', async () => {
    const { service, spotCoreService } = setup(acceptedRow());

    const detail = await service.getDetail(acceptor, SOS_ID);

    expect(detail.viewerRole).toBe('ACCEPTOR');
    expect(detail.acceptedAt).toBe('2026-12-17T09:10:00+09:00');
    expect(spotCoreService.canView).not.toHaveBeenCalled();
  });

  it('대상일이 지난 수락자는 canView를 통과해야 봐요', async () => {
    const { service, spotCoreService } = setup(completedRow({ targetDate: YESTERDAY }));
    spotCoreService.canView.mockResolvedValue(false);

    await expectError(service.getDetail(acceptor, SOS_ID), NotFoundException);
    expect(spotCoreService.canView).toHaveBeenCalledTimes(1);
  });

  it('이웃은 canView를 통과하면 봐요 (밥자리 정보를 넘김)', async () => {
    const { service, spotCoreService } = setup();

    const detail = await service.getDetail(neighbor, SOS_ID);

    expect(detail.viewerRole).toBe('NEIGHBOR');
    expect(spotCoreService.canView).toHaveBeenCalledWith(neighbor, spotRow());
  });

  it('이웃이 canView를 통과하지 못하거나 밥자리가 없으면 404', async () => {
    const blocked = setup();
    blocked.spotCoreService.canView.mockResolvedValue(false);
    await expectError(blocked.service.getDetail(neighbor, SOS_ID), NotFoundException);

    const noSpot = setup();
    noSpot.repository.findSpot.mockResolvedValue(null);
    await expectError(noSpot.service.getDetail(neighbor, SOS_ID), NotFoundException);
    expect(noSpot.spotCoreService.canView).not.toHaveBeenCalled();
  });
});

// ── close ──────────────────────────────────────────────────────

describe('상세 응답 — 밥자리 카드 · 수락자 닉네임 (Figma ⑦-1 · ⑧-2 · ⑰ · ⑱ · ㊱)', () => {
  it('요청자(작성자)는 상세 주소 · 좌표 · 첫 사진을 받고, 수락자가 생기면 그 닉네임도 받아요', async () => {
    const { service, repository, imageUrlService } = setup(acceptedRow());
    repository.findNickname.mockImplementation((_tx: Tx, userId: number) =>
      Promise.resolve(userId === ACCEPTOR_ID ? '연남_대장집사' : '길냥이'),
    );

    const detail = await service.getDetail(requester, SOS_ID);

    expect(detail.spot).toMatchObject({
      state: 'VISIBLE',
      address: ADDRESS,
      lat: 37.5635,
      lng: 126.9235,
      imageUrl: `signed:${IMAGE_KEY}`,
    });
    expect(detail.requesterNickname).toBe('길냥이');
    expect(detail.acceptorNickname).toBe('연남_대장집사');
    expect(repository.findFirstSpotImageKey).toHaveBeenCalledWith(tx, SPOT_ID);
    expect(imageUrlService.sign).toHaveBeenCalledWith(IMAGE_KEY);
  });

  it('이웃도 상세 주소 · 좌표 · 구+동 · 사진을 받아요(급식하러 가야 해서 03 §6.4의 예외)', async () => {
    const { service } = setup();

    const detail = await service.getDetail(neighbor, SOS_ID);

    expect(detail.spot).toMatchObject({
      state: 'VISIBLE',
      regionName: '마포구 연남동',
      address: ADDRESS,
      lat: 37.5635,
      lng: 126.9235,
      imageUrl: `signed:${IMAGE_KEY}`,
    });
    expect(detail.acceptorNickname).toBeNull();
  });

  it('수락자도 상세 주소를 받고, 수락자 닉네임은 자기 닉네임이에요', async () => {
    const { service, repository } = setup(acceptedRow());
    repository.findNickname.mockImplementation((_tx: Tx, userId: number) =>
      Promise.resolve(userId === ACCEPTOR_ID ? '연남_대장집사' : '길냥이'),
    );

    const detail = await service.getDetail(acceptor, SOS_ID);

    expect(detail.spot.address).toBe(ADDRESS);
    expect(detail.acceptorNickname).toBe('연남_대장집사');
  });

  it('남이 수락한 SOS를 보는 이웃(⑱)도 수락자 닉네임을 받아요', async () => {
    const { service, repository } = setup(acceptedRow());
    repository.findNickname.mockImplementation((_tx: Tx, userId: number) =>
      Promise.resolve(userId === ACCEPTOR_ID ? '연남_대장집사' : '길냥이'),
    );

    const detail = await service.getDetail(neighbor, SOS_ID);

    expect(detail.acceptorNickname).toBe('연남_대장집사');
    expect(detail.spot.address).toBe(ADDRESS);
  });

  it('수락자 닉네임이 없으면 빈 문자열이에요', async () => {
    const { service, repository } = setup(acceptedRow());
    repository.findNickname.mockResolvedValue(null);

    const detail = await service.getDetail(requester, SOS_ID);

    expect(detail.acceptorNickname).toBe('');
  });

  it('사진이 없으면 imageUrl은 null이고 서명하지 않아요', async () => {
    const { service, repository, imageUrlService } = setup();
    repository.findFirstSpotImageKey.mockResolvedValue(null);

    const detail = await service.getDetail(requester, SOS_ID);

    expect(detail.spot.imageUrl).toBeNull();
    expect(imageUrlService.sign).not.toHaveBeenCalled();
  });

  it('삭제된 밥자리(㊱)는 DELETED, 이름 말고는 모두 null이고 사진도 읽지 않아요', async () => {
    const { service, repository, imageUrlService } = setup(
      acceptedRow({ status: 'CLOSED', closeReason: 'SPOT_DELETED' }),
    );
    repository.findSpotForDetail.mockResolvedValue(
      detailSpotRow({ deletedAt: new Date('2026-12-17T05:00:00Z') }),
    );

    const detail = await service.getDetail(acceptor, SOS_ID);

    expect(detail.spot).toEqual({
      id: SPOT_ID,
      alias: ALIAS,
      state: 'DELETED',
      regionName: null,
      address: null,
      lat: null,
      lng: null,
      imageUrl: null,
    });
    expect(repository.findFirstSpotImageKey).not.toHaveBeenCalled();
    expect(imageUrlService.sign).not.toHaveBeenCalled();
  });

  it('운영자 숨김 밥자리(㊱-1)는 수락자에게 HIDDEN(모두 null), 작성자 본인에게는 VISIBLE이에요', async () => {
    const sos = () => acceptedRow({ status: 'CLOSED', closeReason: 'ADMIN_ACTION' });
    const hidden = detailSpotRow({ isHiddenByAdmin: true });

    const asAcceptor = setup(sos());
    asAcceptor.repository.findSpotForDetail.mockResolvedValue(hidden);
    const forAcceptor = await asAcceptor.service.getDetail(acceptor, SOS_ID);
    expect(forAcceptor.spot).toMatchObject({
      state: 'HIDDEN',
      regionName: null,
      address: null,
      lat: null,
      lng: null,
      imageUrl: null,
    });

    const asRequester = setup(sos());
    asRequester.repository.findSpotForDetail.mockResolvedValue(hidden);
    const forRequester = await asRequester.service.getDetail(requester, SOS_ID);
    expect(forRequester.spot).toMatchObject({ state: 'VISIBLE', address: ADDRESS });
  });
});

describe('SosService.close', () => {
  it('화면이 알던 상태로 마감하고, 수락자가 있으면 커밋 후 SOS_CLOSED를 보내요', async () => {
    const { service, repository, notificationService } = setup(
      acceptedRow({ status: 'CLOSED', closeReason: 'OWNER_CLOSED' }),
    );
    repository.closeByRequester.mockResolvedValue([
      { id: SOS_ID, spotId: SPOT_ID, acceptedByUserId: ACCEPTOR_ID },
    ]);

    const detail = await service.close(REQUESTER_ID, SOS_ID, 'ACCEPTED');

    expect(repository.closeByRequester).toHaveBeenCalledWith(tx, SOS_ID, REQUESTER_ID, 'ACCEPTED');
    expect(detail.status).toBe('CLOSED');
    expect(notificationService.notify).not.toHaveBeenCalled(); // 커밋 전
    await runScheduled();
    expect(notificationService.notify).toHaveBeenCalledWith({
      userId: ACCEPTOR_ID,
      type: 'SOS_CLOSED',
      title: '🍚 급식 SOS가 마감됐어요',
      targetName: ALIAS,
      targetType: 'SOS',
      targetId: SOS_ID,
    });
  });

  it('수락자가 없던 OPEN 마감은 알림이 없어요', async () => {
    const { service, repository } = setup(
      sosRow({ status: 'CLOSED', closeReason: 'OWNER_CLOSED' }),
    );
    repository.closeByRequester.mockResolvedValue([
      { id: SOS_ID, spotId: SPOT_ID, acceptedByUserId: null },
    ]);

    await service.close(REQUESTER_ID, SOS_ID, 'OPEN');

    expect(scheduled).toHaveLength(0);
  });

  it('연타: 이미 내가 마감했으면 오류 없이 지금 상세를 돌려주고 알림도 다시 보내지 않아요', async () => {
    const { service } = setup(sosRow({ status: 'CLOSED', closeReason: 'OWNER_CLOSED' }));

    const detail = await service.close(REQUESTER_ID, SOS_ID, 'OPEN');

    expect(detail.status).toBe('CLOSED');
    expect(scheduled).toHaveLength(0);
  });

  it('없는 SOS · 남의 SOS는 404', async () => {
    const missing = setup(null);
    await expectError(missing.service.close(REQUESTER_ID, SOS_ID, 'OPEN'), NotFoundException);

    const others = setup(sosRow());
    await expectError(others.service.close(NEIGHBOR_ID, SOS_ID, 'OPEN'), NotFoundException);
  });

  it.each([
    ['화면은 OPEN인데 그새 수락됨', acceptedRow()],
    ['만료됨', sosRow({ status: 'EXPIRED' })],
    ['밥자리 삭제로 마감됨', sosRow({ status: 'CLOSED', closeReason: 'SPOT_DELETED' })],
  ])('%s: 409 STATE_CHANGED', async (_label, sos) => {
    const { service } = setup(sos);

    await expectError(
      service.close(REQUESTER_ID, SOS_ID, 'OPEN'),
      ConflictException,
      'STATE_CHANGED',
    );
  });
});

// ── accept ─────────────────────────────────────────────────────

describe('SosService.accept', () => {
  it('OPEN을 오늘 기준으로 수락하고 요청자에게 커밋 후 SOS_ACCEPTED를 보내요', async () => {
    const { service, repository, notificationService } = setup();
    repository.findSosById.mockResolvedValueOnce(sosRow()).mockResolvedValueOnce(acceptedRow());
    repository.acceptOpen.mockResolvedValue([changed]);

    const detail = await service.accept(acceptor, SOS_ID);

    expect(repository.acceptOpen).toHaveBeenCalledWith(tx, SOS_ID, ACCEPTOR_ID, TODAY);
    expect(detail.viewerRole).toBe('ACCEPTOR');
    await runScheduled();
    expect(notificationService.notify).toHaveBeenCalledWith(
      requesterNotice('SOS_ACCEPTED', '🍚 급식 SOS를 수락했어요'),
    );
  });

  it('없는 SOS는 404', async () => {
    const { service } = setup(null);

    await expectError(service.accept(acceptor, SOS_ID), NotFoundException);
  });

  it('본인 SOS는 403이고 수락을 시도하지 않아요', async () => {
    const { service, repository } = setup();

    await expectError(service.accept(requester, SOS_ID), ForbiddenException);
    expect(repository.acceptOpen).not.toHaveBeenCalled();
  });

  it('OPEN인데 canView를 통과하지 못하면 404이고 수락을 시도하지 않아요', async () => {
    const { service, repository, spotCoreService } = setup();
    spotCoreService.canView.mockResolvedValue(false);

    await expectError(service.accept(acceptor, SOS_ID), NotFoundException);
    expect(repository.acceptOpen).not.toHaveBeenCalled();
  });

  it('연타: 이미 내가 수락했으면 오류 없이 지금 상세, 알림은 다시 보내지 않아요', async () => {
    const { service } = setup(acceptedRow());

    const detail = await service.accept(acceptor, SOS_ID);

    expect(detail.status).toBe('ACCEPTED');
    expect(scheduled).toHaveLength(0);
  });

  it('다른 이웃이 먼저 수락: 409 ALREADY_ACCEPTED + 최신 sos { id, status }', async () => {
    const { service, repository } = setup();
    repository.findSosById
      .mockResolvedValueOnce(sosRow())
      .mockResolvedValueOnce(acceptedRow({ acceptedByUserId: NEIGHBOR_ID }));

    const error = await service.accept(acceptor, SOS_ID).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ConflictException);
    expect((error as ConflictException).getResponse()).toEqual({
      code: ERROR_CODE.ALREADY_ACCEPTED,
      sos: { id: SOS_ID, status: 'ACCEPTED' },
    });
    expect(scheduled).toHaveLength(0);
  });

  it.each([
    [
      '밥자리 삭제로 마감',
      sosRow({ status: 'CLOSED', closeReason: 'SPOT_DELETED' }),
      'SOS_SPOT_DELETED',
    ],
    ['요청자 마감', sosRow({ status: 'CLOSED', closeReason: 'OWNER_CLOSED' }), 'SOS_ENDED'],
    ['만료', sosRow({ status: 'EXPIRED' }), 'SOS_ENDED'],
    ['완료', completedRow({ acceptedByUserId: NEIGHBOR_ID }), 'SOS_ENDED'],
  ] as const)('%s된 SOS는 400 %s', async (_label, sos, code) => {
    const { service } = setup(sos);

    await expectError(service.accept(acceptor, SOS_ID), BadRequestException, code);
  });
});

// ── giveUp ─────────────────────────────────────────────────────

describe('SosService.giveUp', () => {
  it('내 수락을 OPEN으로 되돌리고 요청자에게만 SOS_REOPENED를 보내요', async () => {
    const { service, repository, notificationService } = setup(sosRow());
    repository.giveUp.mockResolvedValue([changed]);

    const detail = await service.giveUp(ACCEPTOR_ID, SOS_ID);

    expect(repository.giveUp).toHaveBeenCalledWith(tx, SOS_ID, ACCEPTOR_ID, TODAY);
    expect(detail.viewerRole).toBe('NEIGHBOR'); // 포기했으니 이제 수락자가 아니에요
    await runScheduled();
    expect(notificationService.notify).toHaveBeenCalledTimes(1);
    expect(notificationService.notify).toHaveBeenCalledWith(
      requesterNotice('SOS_REOPENED', '🚨 급식 SOS가 다시 열렸어요'),
    );
  });

  it('없는 SOS는 404', async () => {
    const { service } = setup(null);

    await expectError(service.giveUp(ACCEPTOR_ID, SOS_ID), NotFoundException);
  });

  it.each([
    ['남이 수락한 SOS', acceptedRow({ acceptedByUserId: NEIGHBOR_ID })],
    ['아직 OPEN(이미 포기함)', sosRow()],
    ['이미 완료', completedRow()],
  ])('%s: 409 STATE_CHANGED', async (_label, sos) => {
    const { service } = setup(sos);

    await expectError(service.giveUp(ACCEPTOR_ID, SOS_ID), ConflictException, 'STATE_CHANGED');
  });

  it.each([
    [
      '밥자리 삭제로 마감',
      acceptedRow({ status: 'CLOSED', closeReason: 'SPOT_DELETED' }),
      'SOS_SPOT_DELETED',
    ],
    ['요청자 마감', acceptedRow({ status: 'CLOSED', closeReason: 'OWNER_CLOSED' }), 'SOS_ENDED'],
    ['대상일 지남', acceptedRow({ targetDate: YESTERDAY }), 'SOS_ENDED'],
  ] as const)('%s: 400 %s', async (_label, sos, code) => {
    const { service } = setup(sos);

    await expectError(service.giveUp(ACCEPTOR_ID, SOS_ID), BadRequestException, code);
  });
});

// ── complete ───────────────────────────────────────────────────

describe('SosService.complete', () => {
  it('밥자리를 먼저 잠그고 완료 → 이웃 급식 기록 + 누적 +1 → SOS_COMPLETED', async () => {
    const { service, repository, spotCoreService, notificationService } = setup(acceptedRow());
    repository.complete.mockResolvedValue([changed]);

    const detail = await service.complete(ACCEPTOR_ID, SOS_ID);

    expect(repository.lockSpot).toHaveBeenCalledWith(tx, SPOT_ID);
    expect(repository.lockSpot.mock.invocationCallOrder[0]).toBeLessThan(
      repository.complete.mock.invocationCallOrder[0]!,
    );
    expect(repository.complete).toHaveBeenCalledWith(tx, SOS_ID, ACCEPTOR_ID, TODAY);
    expect(repository.createNeighborLogIfAbsent).toHaveBeenCalledWith(
      tx,
      SPOT_ID,
      ACCEPTOR_ID,
      TODAY,
    );
    expect(spotCoreService.changeFeedCount).toHaveBeenCalledWith(tx, SPOT_ID, 1);
    expect(detail.viewerRole).toBe('ACCEPTOR');
    await runScheduled();
    expect(notificationService.notify).toHaveBeenCalledWith(
      requesterNotice('SOS_COMPLETED', '✅ 급식이 완료됐어요'),
    );
  });

  it('그날 기록이 이미 있으면(작성자 기록 등) 누적 수는 그대로, 알림은 보내요', async () => {
    const { service, repository, spotCoreService } = setup(acceptedRow());
    repository.complete.mockResolvedValue([changed]);
    repository.createNeighborLogIfAbsent.mockResolvedValue(0);

    await service.complete(ACCEPTOR_ID, SOS_ID);

    expect(spotCoreService.changeFeedCount).not.toHaveBeenCalled();
    expect(scheduled).toHaveLength(1);
  });

  it('없는 SOS는 404이고 잠그지 않아요', async () => {
    const { service, repository } = setup(null);

    await expectError(service.complete(ACCEPTOR_ID, SOS_ID), NotFoundException);
    expect(repository.lockSpot).not.toHaveBeenCalled();
  });

  it('연타: 이미 내가 완료했으면 지금 상세, 기록 · 누적 · 알림은 다시 하지 않아요', async () => {
    const { service, repository, spotCoreService } = setup(completedRow());

    const detail = await service.complete(ACCEPTOR_ID, SOS_ID);

    expect(detail.status).toBe('COMPLETED');
    expect(repository.createNeighborLogIfAbsent).not.toHaveBeenCalled();
    expect(spotCoreService.changeFeedCount).not.toHaveBeenCalled();
    expect(scheduled).toHaveLength(0);
  });

  it('내 수락인데 대상일 전이면 400 SOS_NOT_TARGET_DATE', async () => {
    const { service } = setup(acceptedRow({ targetDate: TOMORROW }));

    await expectError(
      service.complete(ACCEPTOR_ID, SOS_ID),
      BadRequestException,
      'SOS_NOT_TARGET_DATE',
    );
  });

  it.each([
    ['남이 수락한 SOS', acceptedRow({ acceptedByUserId: NEIGHBOR_ID })],
    ['남이 수락한 내일 SOS', acceptedRow({ acceptedByUserId: NEIGHBOR_ID, targetDate: TOMORROW })],
    ['OPEN(포기됨)', sosRow()],
  ])('%s: 409 STATE_CHANGED', async (_label, sos) => {
    const { service } = setup(sos);

    await expectError(service.complete(ACCEPTOR_ID, SOS_ID), ConflictException, 'STATE_CHANGED');
  });

  it.each([
    [
      '밥자리 삭제로 마감',
      acceptedRow({ status: 'CLOSED', closeReason: 'SPOT_DELETED' }),
      'SOS_SPOT_DELETED',
    ],
    [
      '운영자 조치로 마감',
      acceptedRow({ status: 'CLOSED', closeReason: 'ADMIN_ACTION' }),
      'SOS_ENDED',
    ],
    ['만료', acceptedRow({ status: 'EXPIRED' }), 'SOS_ENDED'],
  ] as const)('%s: 400 %s', async (_label, sos, code) => {
    const { service } = setup(sos);

    await expectError(service.complete(ACCEPTOR_ID, SOS_ID), BadRequestException, code);
  });
});

// ── cancelComplete ─────────────────────────────────────────────

describe('SosService.cancelComplete', () => {
  it('완료를 ACCEPTED로 되돌리고, 같은 날 다른 완료가 없으면 이웃 기록 삭제 + 누적 -1 → SOS_CORRECTED', async () => {
    const { service, repository, spotCoreService, notificationService } = setup(completedRow());
    repository.cancelComplete.mockResolvedValue([changed]);

    await service.cancelComplete(ACCEPTOR_ID, SOS_ID);

    expect(repository.lockSpot).toHaveBeenCalledWith(tx, SPOT_ID);
    expect(repository.cancelComplete).toHaveBeenCalledWith(tx, SOS_ID, ACCEPTOR_ID, TODAY);
    expect(repository.hasCompletedSosOn).toHaveBeenCalledWith(tx, SPOT_ID, TODAY);
    expect(repository.deleteNeighborLog).toHaveBeenCalledWith(tx, SPOT_ID, TODAY);
    expect(spotCoreService.changeFeedCount).toHaveBeenCalledWith(tx, SPOT_ID, -1);
    await runScheduled();
    expect(notificationService.notify).toHaveBeenCalledWith(
      requesterNotice('SOS_CORRECTED', '🔄 급식 완료 기록이 정정됐어요'),
    );
  });

  it('같은 날 다른 완료 SOS가 남아 있으면 기록 · 누적은 그대로예요', async () => {
    const { service, repository, spotCoreService } = setup(completedRow());
    repository.cancelComplete.mockResolvedValue([changed]);
    repository.hasCompletedSosOn.mockResolvedValue(true);

    await service.cancelComplete(ACCEPTOR_ID, SOS_ID);

    expect(repository.deleteNeighborLog).not.toHaveBeenCalled();
    expect(spotCoreService.changeFeedCount).not.toHaveBeenCalled();
    expect(scheduled).toHaveLength(1);
  });

  it('지울 이웃 기록이 없으면(작성자 기록) 누적 수는 그대로예요', async () => {
    const { service, repository, spotCoreService } = setup(completedRow());
    repository.cancelComplete.mockResolvedValue([changed]);
    repository.deleteNeighborLog.mockResolvedValue(0);

    await service.cancelComplete(ACCEPTOR_ID, SOS_ID);

    expect(spotCoreService.changeFeedCount).not.toHaveBeenCalled();
  });

  it('같은 밥자리에 새 활성 SOS가 있으면 409 NEW_SOS_EXISTS, 되돌리지 않아요', async () => {
    const { service, repository } = setup(completedRow());
    repository.hasActiveSos.mockResolvedValue(true);

    await expectError(
      service.cancelComplete(ACCEPTOR_ID, SOS_ID),
      ConflictException,
      'NEW_SOS_EXISTS',
    );
    expect(repository.cancelComplete).not.toHaveBeenCalled();
  });

  it('연타: 이미 내가 취소해 ACCEPTED면 지금 상세, 기록 · 알림은 다시 하지 않아요', async () => {
    const { service, repository } = setup(acceptedRow());

    const detail = await service.cancelComplete(ACCEPTOR_ID, SOS_ID);

    expect(detail.status).toBe('ACCEPTED');
    expect(repository.hasActiveSos).not.toHaveBeenCalled(); // 내 COMPLETED가 아니면 새 SOS 확인도 안 해요
    expect(repository.deleteNeighborLog).not.toHaveBeenCalled();
    expect(scheduled).toHaveLength(0);
  });

  it('남이 완료한 SOS: 409 STATE_CHANGED', async () => {
    const { service } = setup(completedRow({ acceptedByUserId: NEIGHBOR_ID }));

    await expectError(
      service.cancelComplete(ACCEPTOR_ID, SOS_ID),
      ConflictException,
      'STATE_CHANGED',
    );
  });

  it('대상일이 지난 완료는 400 SOS_ENDED', async () => {
    const { service } = setup(completedRow({ targetDate: YESTERDAY }));

    await expectError(
      service.cancelComplete(ACCEPTOR_ID, SOS_ID),
      BadRequestException,
      'SOS_ENDED',
    );
  });

  it('없는 SOS는 404', async () => {
    const { service } = setup(null);

    await expectError(service.cancelComplete(ACCEPTOR_ID, SOS_ID), NotFoundException);
  });
});

// ── 운영자 정지 경합 (#200 검토) ────────────────────────────────
// 가드는 트랜잭션 전에 상태를 봐요. 그 사이 정지가 커밋되면 트랜잭션 안에서 다시 읽은 상태로 거절해요.
// 실제 잠금 대기는 test/d-concurrency.itest.test.ts에서 확인해요.

describe('트랜잭션 안 요청자 상태 확인 (작성 · 수락 · 완료 취소)', () => {
  const input = { targetDate: TODAY, timeSlot: 'EVENING' as const, memo: '' };
  const cases = [
    {
      name: '작성',
      sos: sosRow(),
      userId: REQUESTER_ID,
      run: (service: SosService) => service.create(REQUESTER_ID, SPOT_ID, input),
    },
    {
      name: '수락',
      sos: sosRow(),
      userId: ACCEPTOR_ID,
      run: (service: SosService) => service.accept(acceptor, SOS_ID),
    },
    {
      name: '완료 취소',
      sos: completedRow(),
      userId: ACCEPTOR_ID,
      run: (service: SosService) => service.cancelComplete(ACCEPTOR_ID, SOS_ID),
    },
  ];

  for (const { name, sos, userId, run } of cases) {
    it(`${name}: 정지면 403 USER_SUSPENDED, 밥자리 · SOS를 건드리지 않고 알림도 없어요`, async () => {
      const { service, repository } = setup(sos);
      repository.lockUserStatus.mockResolvedValue('SUSPENDED');

      const error = await run(service).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(ForbiddenException);
      expect((error as ForbiddenException).getResponse()).toEqual({
        code: ERROR_CODE.USER_SUSPENDED,
      });
      expect(repository.lockUserStatus).toHaveBeenCalledWith(tx, userId);
      expect(repository.lockSpot).not.toHaveBeenCalled();
      expect(repository.findSosById).not.toHaveBeenCalled();
      expect(repository.createSos).not.toHaveBeenCalled();
      expect(repository.acceptOpen).not.toHaveBeenCalled();
      expect(repository.cancelComplete).not.toHaveBeenCalled();
      expect(scheduled).toHaveLength(0);
    });

    it(`${name}: 탈퇴 · 없는 사용자는 401`, async () => {
      for (const status of ['WITHDRAWN', null]) {
        const { service, repository } = setup(sos);
        repository.lockUserStatus.mockResolvedValue(status);

        await expectError(run(service), UnauthorizedException);
        expect(repository.lockSpot).not.toHaveBeenCalled();
        expect(repository.findSosById).not.toHaveBeenCalled();
      }
    });
  }

  it('사용자 행을 밥자리 · SOS보다 먼저 잠가요 (정지 처리와 같은 순서라 교착 없음)', async () => {
    const { service, repository } = setup(completedRow());
    repository.cancelComplete.mockResolvedValue([changed]);

    await service.cancelComplete(ACCEPTOR_ID, SOS_ID);

    const userOrder = repository.lockUserStatus.mock.invocationCallOrder[0]!;
    expect(userOrder).toBeLessThan(repository.findSosById.mock.invocationCallOrder[0]!);
    expect(userOrder).toBeLessThan(repository.lockSpot.mock.invocationCallOrder[0]!);
  });

  it('포기 · 완료 · 마감은 다시 확인하지 않아요 (정지 처리와 같은 SOS 행에서 부딪혀 DB가 순서를 정함)', async () => {
    const { service, repository } = setup(acceptedRow());
    repository.lockUserStatus.mockResolvedValue('SUSPENDED');

    await service.giveUp(ACCEPTOR_ID, SOS_ID).catch(() => undefined);
    await service.complete(ACCEPTOR_ID, SOS_ID).catch(() => undefined);
    await service.close(REQUESTER_ID, SOS_ID, 'ACCEPTED').catch(() => undefined);

    expect(repository.lockUserStatus).not.toHaveBeenCalled();
  });
});

// ── 자정 경계 (정책 04 §6.10 Cron ② 직전의 경합 방어) ─────────────
// Cron ②는 5분마다라 00:00 ~ 00:05 사이에는 어제 SOS가 아직 ACCEPTED로 남아 있어요.
// 그래서 API가 직접 "오늘(KST)"과 비교해 거절해야 해요. 여기서는 가짜 리포지토리가
// 실제 SQL의 WHERE 조건(대상일 = 오늘 / 대상일 >= 오늘)을 흉내 내서, 서비스가
// 자정 전후로 넘기는 "오늘"이 맞는지까지 확인해요. KST = UTC + 9시간.

/** "지금"을 UTC 시각으로 바꿔요. */
function at(isoUtc: string) {
  vi.setSystemTime(new Date(isoUtc));
}

const BEFORE_MIDNIGHT = '2026-12-17T14:59:59Z'; // KST 12-17(목) 23:59:59
const AFTER_MIDNIGHT = '2026-12-17T15:00:01Z'; // KST 12-18(금) 00:00:01

/** 대상일 12-17 SOS 한 건으로, WHERE 조건을 흉내 내는 가짜 리포지토리를 만들어요. */
function setupMidnight(sos: SosRow) {
  const ctx = setup(sos);
  const mine = (userId: number) => sos.acceptedByUserId === userId;
  ctx.repository.acceptOpen.mockImplementation(
    (_tx: unknown, _id: number, _userId: number, today: string) =>
      Promise.resolve(sos.status === 'OPEN' && sos.targetDate >= today ? [changed] : []),
  );
  ctx.repository.giveUp.mockImplementation(
    (_tx: unknown, _id: number, userId: number, today: string) =>
      Promise.resolve(
        sos.status === 'ACCEPTED' && mine(userId) && sos.targetDate >= today ? [changed] : [],
      ),
  );
  ctx.repository.complete.mockImplementation(
    (_tx: unknown, _id: number, userId: number, today: string) =>
      Promise.resolve(
        sos.status === 'ACCEPTED' && mine(userId) && sos.targetDate === today ? [changed] : [],
      ),
  );
  ctx.repository.cancelComplete.mockImplementation(
    (_tx: unknown, _id: number, userId: number, today: string) =>
      Promise.resolve(
        sos.status === 'COMPLETED' && mine(userId) && sos.targetDate >= today ? [changed] : [],
      ),
  );
  return ctx;
}

describe('자정 경계 — 수락자 동작', () => {
  it('대상일 23:59:59에는 완료돼요', async () => {
    at(BEFORE_MIDNIGHT);
    const { service, repository } = setupMidnight(acceptedRow());

    await service.complete(ACCEPTOR_ID, SOS_ID);

    expect(repository.complete).toHaveBeenCalledWith(tx, SOS_ID, ACCEPTOR_ID, '2026-12-17');
    expect(repository.createNeighborLogIfAbsent).toHaveBeenCalledWith(
      tx,
      SPOT_ID,
      ACCEPTOR_ID,
      '2026-12-17',
    );
  });

  it('다음 날 00:00:01에는 완료가 400 SOS_ENDED (Cron ② 전이라 아직 ACCEPTED여도)', async () => {
    at(AFTER_MIDNIGHT);
    const { service, repository, spotCoreService } = setupMidnight(acceptedRow());

    await expectError(service.complete(ACCEPTOR_ID, SOS_ID), BadRequestException, 'SOS_ENDED');
    expect(repository.complete).toHaveBeenCalledWith(tx, SOS_ID, ACCEPTOR_ID, '2026-12-18');
    expect(repository.createNeighborLogIfAbsent).not.toHaveBeenCalled();
    expect(spotCoreService.changeFeedCount).not.toHaveBeenCalled();
    expect(scheduled).toHaveLength(0);
  });

  it('대상일 전날 23:59:59에는 완료가 400 SOS_NOT_TARGET_DATE, 자정이 지나면 완료돼요', async () => {
    at('2026-12-16T14:59:59Z'); // KST 12-16 23:59:59
    const early = setupMidnight(acceptedRow());
    await expectError(
      early.service.complete(ACCEPTOR_ID, SOS_ID),
      BadRequestException,
      'SOS_NOT_TARGET_DATE',
    );

    at('2026-12-16T15:00:00Z'); // KST 12-17 00:00:00
    const onTime = setupMidnight(acceptedRow());
    await onTime.service.complete(ACCEPTOR_ID, SOS_ID);
    expect(scheduled).toHaveLength(1);
  });

  it('대상일 23:59:59에는 포기돼요', async () => {
    at(BEFORE_MIDNIGHT);
    const { service } = setupMidnight(acceptedRow());

    await service.giveUp(ACCEPTOR_ID, SOS_ID);

    expect(scheduled).toHaveLength(1);
  });

  it('다음 날 00:00:01에는 포기가 400 SOS_ENDED', async () => {
    at(AFTER_MIDNIGHT);
    const { service } = setupMidnight(acceptedRow());

    await expectError(service.giveUp(ACCEPTOR_ID, SOS_ID), BadRequestException, 'SOS_ENDED');
    expect(scheduled).toHaveLength(0);
  });

  it('대상일 23:59:59에는 완료 취소돼요', async () => {
    at(BEFORE_MIDNIGHT);
    const { service, repository } = setupMidnight(completedRow());

    await service.cancelComplete(ACCEPTOR_ID, SOS_ID);

    expect(repository.deleteNeighborLog).toHaveBeenCalledWith(tx, SPOT_ID, '2026-12-17');
  });

  it('다음 날 00:00:01에는 완료 취소가 400 SOS_ENDED, 어제 기록은 그대로예요', async () => {
    at(AFTER_MIDNIGHT);
    const { service, repository, spotCoreService } = setupMidnight(completedRow());

    await expectError(
      service.cancelComplete(ACCEPTOR_ID, SOS_ID),
      BadRequestException,
      'SOS_ENDED',
    );
    expect(repository.deleteNeighborLog).not.toHaveBeenCalled();
    expect(spotCoreService.changeFeedCount).not.toHaveBeenCalled();
  });

  it('대상일 23:59:59에는 수락돼요', async () => {
    at(BEFORE_MIDNIGHT);
    const { service } = setupMidnight(sosRow());

    await service.accept(acceptor, SOS_ID);

    expect(scheduled).toHaveLength(1);
  });

  it('다음 날 00:00:01에는 수락이 400 SOS_ENDED (아직 OPEN이어도)', async () => {
    at(AFTER_MIDNIGHT);
    const { service } = setupMidnight(sosRow());

    await expectError(service.accept(acceptor, SOS_ID), BadRequestException, 'SOS_ENDED');
    expect(scheduled).toHaveLength(0);
  });

  it('수락자의 3km 예외는 대상일 23:59:59까지, 자정이 지나면 canView를 거쳐요', async () => {
    at(BEFORE_MIDNIGHT);
    const before = setup(acceptedRow());
    before.spotCoreService.canView.mockResolvedValue(false);
    await expect(before.service.getDetail(acceptor, SOS_ID)).resolves.toMatchObject({
      viewerRole: 'ACCEPTOR',
    });

    at(AFTER_MIDNIGHT);
    const after = setup(acceptedRow());
    after.spotCoreService.canView.mockResolvedValue(false);
    await expectError(after.service.getDetail(acceptor, SOS_ID), NotFoundException);
  });
});

describe('자정 경계 — SOS 작성', () => {
  const input = {
    targetDate: TODAY,
    timeSlot: 'MORNING' as const,
    memo: '사료는 문 옆 통에 있어요.',
  };

  it('오늘 MORNING은 11:59:59까지 만들고 12:00:00부터 400 TIME_SLOT_PASSED', async () => {
    at('2026-12-17T02:59:59Z'); // KST 11:59:59
    const before = setup();
    await before.service.create(REQUESTER_ID, SPOT_ID, input);
    expect(before.repository.createSos).toHaveBeenCalledTimes(1);

    at('2026-12-17T03:00:00Z'); // KST 12:00:00
    const after = setup();
    await expectError(
      after.service.create(REQUESTER_ID, SPOT_ID, input),
      BadRequestException,
      'TIME_SLOT_PASSED',
    );
  });

  it('오늘 AFTERNOON은 17:59:59까지, 18:00:00부터 400', async () => {
    const afternoon = { ...input, timeSlot: 'AFTERNOON' as const };
    at('2026-12-17T08:59:59Z'); // KST 17:59:59
    await setup().service.create(REQUESTER_ID, SPOT_ID, afternoon);

    at('2026-12-17T09:00:00Z'); // KST 18:00:00
    await expectError(
      setup().service.create(REQUESTER_ID, SPOT_ID, afternoon),
      BadRequestException,
      'TIME_SLOT_PASSED',
    );
  });

  it('오늘 EVENING · ANY는 23:59:59에도 만들어요 (끝은 자정)', async () => {
    at(BEFORE_MIDNIGHT);
    for (const timeSlot of ['EVENING', 'ANY'] as const) {
      const { service, repository } = setup();
      await service.create(REQUESTER_ID, SPOT_ID, { ...input, timeSlot });
      expect(repository.createSos).toHaveBeenCalledTimes(1);
    }
  });

  it('자정이 지나면 어제 날짜는 400 SOS_DATE_OUT_OF_RANGE', async () => {
    at(AFTER_MIDNIGHT);

    await expectError(
      setup().service.create(REQUESTER_ID, SPOT_ID, { ...input, timeSlot: 'ANY' }),
      BadRequestException,
      'SOS_DATE_OUT_OF_RANGE',
    );
  });

  it('일요일 23:59:59에는 다음 주 일요일(12-27)까지, 월요일 00:00:00부터는 그다음 일요일(01-03)까지', async () => {
    const anyDay = (targetDate: string) => ({ ...input, targetDate, timeSlot: 'ANY' as const });

    at('2026-12-20T14:59:59Z'); // KST 12-20(일) 23:59:59
    await setup().service.create(REQUESTER_ID, SPOT_ID, anyDay('2026-12-27'));
    await expectError(
      setup().service.create(REQUESTER_ID, SPOT_ID, anyDay('2026-12-28')),
      BadRequestException,
      'SOS_DATE_OUT_OF_RANGE',
    );

    at('2026-12-20T15:00:00Z'); // KST 12-21(월) 00:00:00
    await setup().service.create(REQUESTER_ID, SPOT_ID, anyDay('2026-12-28'));
    await setup().service.create(REQUESTER_ID, SPOT_ID, anyDay('2027-01-03'));
    await expectError(
      setup().service.create(REQUESTER_ID, SPOT_ID, anyDay('2027-01-04')),
      BadRequestException,
      'SOS_DATE_OUT_OF_RANGE',
    );
  });
});
