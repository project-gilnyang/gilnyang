import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import type { Tx } from '../common/transaction/transaction.types.js';
import type { NeighborhoodService } from '../neighborhoods/neighborhoods.service.js';
import {
  NOTIFICATION_TARGET_TYPE,
  NOTIFICATION_TYPE,
} from '../notifications/notification.types.js';
import type { NotificationService } from '../notifications/notifications.service.js';
import type { UsersService } from '../users/users.service.js';
import { blurCatLocation } from './cat-location.js';
import type { CatRecord, CatsRepository } from './cats.repository.js';
import { CatsService } from './cats.service.js';
import { MY_CATS_SORT } from './dto/get-cats-mine.dto.js';
import { CAT_ATTRIBUTE, EAR_CUT_STATUS } from './dto/post-cats.dto.js';

const { afterCommitMock } = vi.hoisted(() => ({
  afterCommitMock: vi.fn(),
}));

vi.mock('../common/transaction/after-commit.js', () => ({
  afterCommit: afterCommitMock,
}));

function createCatsService(
  repository: CatsRepository,
  deps: {
    neighborhoodService?: NeighborhoodService;
    notificationService?: NotificationService;
    usersService?: UsersService;
  } = {},
) {
  const neighborhoodService =
    deps.neighborhoodService ??
    ({ findGuardianIdsWithin: vi.fn().mockResolvedValue([]) } as unknown as NeighborhoodService);
  const notificationService =
    deps.notificationService ??
    ({ notify: vi.fn().mockResolvedValue(undefined) } as unknown as NotificationService);
  const usersService =
    deps.usersService ??
    ({ nextCatalogNo: vi.fn().mockResolvedValue(1) } as unknown as UsersService);
  return new CatsService(repository, neighborhoodService, notificationService, usersService);
}

function createSampleCat(overrides: Partial<CatRecord> = {}): CatRecord {
  return {
    id: 101,
    authorId: 7,
    analysisId: '6d3f1a2b-4c5d-6e7f-8a9b-0c1d2e3f4a5b',
    catalogNo: 1,
    name: '치즈',
    coatCode: 'CHEESE',
    attribute: CAT_ATTRIBUTE.SUN,
    earCut: EAR_CUT_STATUS.YES,
    note: '연남동 골목 대장',
    lat: 37.5635,
    lng: 126.9235,
    regionName: '마포구 연남동',
    isRare: false,
    isFieldVerified: true,
    isEmergency: false,
    imageHash: 'a'.repeat(64),
    cutoutImageUrl: 'https://img.gilnyang.com/cutout/101.webp',
    artBgUrl: null,
    bodyBgUrl: null,
    careCount: 3,
    isHiddenByAdmin: false,
    hiddenByAdminId: null,
    hiddenAt: null,
    deletedAt: null,
    createdAt: new Date('2026-12-17T10:00:00Z'),
    updatedAt: new Date('2026-12-17T10:00:00Z'),
    ...overrides,
  };
}

describe('CatsService', () => {
  it('publicFilter는 삭제/숨김 제외 및 ACTIVE·WITHDRAWN 작성자만 허용한다', () => {
    const repository = {} as unknown as CatsRepository;
    const service = createCatsService(repository);

    expect(service.publicFilter()).toEqual({
      deletedAt: null,
      isHiddenByAdmin: false,
      authorStatuses: ['ACTIVE', 'WITHDRAWN'],
    });
  });

  it('setHidden은 대상 카드가 없으면 NotFoundException을 던진다', async () => {
    const repository = {
      setHidden: vi.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false),
    } as unknown as CatsRepository;
    const service = createCatsService(repository);
    const tx = {} as Tx;

    await expect(service.setHidden(tx, 101, true, 99)).resolves.toBeUndefined();
    await expect(service.setHidden(tx, 999, true, 99)).rejects.toThrow(NotFoundException);
  });

  it('createCat은 동일 imageHash가 있으면 레어 0%를 적용하고 응답 DTO를 반환한다', async () => {
    let computedRare = true;
    const createdCat = createSampleCat({ isRare: false });

    const repository = {
      createCatFromAnalysis: vi.fn(async (params) => {
        computedRare = params.computeIsRare({
          isFieldVerified: true,
          hasDuplicateImageHash: true,
        });
        return { ...createdCat, isRare: computedRare };
      }),
    } as unknown as CatsRepository;

    const service = createCatsService(repository);
    const res = await service.createCat(7, {
      analysisId: '6d3f1a2b-4c5d-6e7f-8a9b-0c1d2e3f4a5b',
      name: ' 치즈 ',
      coatCode: 'CHEESE',
      earCut: EAR_CUT_STATUS.YES,
      note: ' 골목 대장 ',
      lat: 37.5635,
      lng: 126.9235,
      regionName: ' 마포구 연남동 ',
      isEmergency: false,
    });

    expect(computedRare).toBe(false);
    expect(res.isRare).toBe(false);
    expect(res.attribute).toBe(CAT_ATTRIBUTE.SUN);
    expect(res.catalogNo).toBe(1);
  });

  it('createCat은 유효하지 않은 coatCode면 BadRequestException을 던진다', async () => {
    const repository = {} as unknown as CatsRepository;
    const service = createCatsService(repository);

    await expect(
      service.createCat(7, {
        analysisId: '6d3f1a2b-4c5d-6e7f-8a9b-0c1d2e3f4a5b',
        name: '치즈',
        coatCode: 'INVALID_COAT',
        earCut: EAR_CUT_STATUS.YES,
        lat: 37.5,
        lng: 127.0,
        regionName: '마포구 연남동',
        isEmergency: false,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('getCatDetail은 숨김/정지/탈퇴 가시성 규칙을 정확히 적용한다', async () => {
    const repository = {
      findByIdWithAuthor: vi.fn(),
      isCaredByUser: vi.fn().mockResolvedValue(true),
    } as unknown as CatsRepository;
    const service = createCatsService(repository);

    // 1) 운영자 숨김: 남에게는 404, 본인에게는 조회 허용
    vi.mocked(repository.findByIdWithAuthor).mockResolvedValue({
      cat: createSampleCat({ isHiddenByAdmin: true, authorId: 7 }),
      author: { id: 7, nickname: '집사', status: 'ACTIVE' },
    });
    await expect(service.getCatDetail(99, 101)).rejects.toThrow(NotFoundException);
    const mineHidden = await service.getCatDetail(7, 101);
    expect(mineHidden.isMine).toBe(true);
    expect(mineHidden.isHiddenByAdmin).toBe(true);

    // 2) 정지 작성자: 모두 404
    vi.mocked(repository.findByIdWithAuthor).mockResolvedValue({
      cat: createSampleCat({ authorId: 7 }),
      author: { id: 7, nickname: '정지집사', status: 'SUSPENDED' },
    });
    await expect(service.getCatDetail(7, 101)).rejects.toThrow(NotFoundException);

    // 3) 탈퇴 작성자: 조회 허용, 닉네임 '탈퇴한 사용자', 비로그인 허용
    vi.mocked(repository.findByIdWithAuthor).mockResolvedValue({
      cat: createSampleCat({ authorId: 7 }),
      author: { id: 7, nickname: '원래닉', status: 'WITHDRAWN' },
    });
    const guestWithdrawn = await service.getCatDetail(null, 101);
    expect(guestWithdrawn.authorNickname).toBe('탈퇴한 사용자');
    expect(guestWithdrawn.isMine).toBe(false);
    expect(guestWithdrawn.isCared).toBe(false);
  });

  it('getCatDetail은 작성자 본인에게만 정확한 좌표를 준다', async () => {
    const cat = createSampleCat({ authorId: 7 });
    const repository = {
      findByIdWithAuthor: vi.fn().mockResolvedValue({
        cat,
        author: { id: 7, nickname: '집사', status: 'ACTIVE' },
      }),
      isCaredByUser: vi.fn().mockResolvedValue(false),
    } as unknown as CatsRepository;
    const service = createCatsService(repository);
    const exact = { lat: cat.lat, lng: cat.lng };
    const blurred = blurCatLocation(cat);
    expect(blurred).not.toEqual(exact);

    expect(await service.getCatDetail(7, 101)).toMatchObject(exact);
    expect(await service.getCatDetail(99, 101)).toMatchObject(blurred);
    expect(await service.getCatDetail(null, 101)).toMatchObject(blurred);
  });

  it('updateCat과 deleteCat은 작성자 본인이 아니면 ForbiddenException을 던진다', async () => {
    const repository = {
      findByIdWithAuthor: vi.fn().mockResolvedValue({
        cat: createSampleCat({ authorId: 7 }),
        author: { id: 7, nickname: '집사', status: 'ACTIVE' },
      }),
      updateCat: vi.fn().mockResolvedValue(createSampleCat({ name: '새이름' })),
      softDeleteCat: vi.fn().mockResolvedValue(true),
    } as unknown as CatsRepository;
    const service = createCatsService(repository);

    await expect(service.updateCat(99, 101, { name: '해킹' })).rejects.toThrow(ForbiddenException);
    await expect(service.deleteCat(99, 101)).rejects.toThrow(ForbiddenException);

    const updated = await service.updateCat(7, 101, { name: '새이름' });
    expect(updated.id).toBe(101);
    const deleted = await service.deleteCat(7, 101);
    expect(deleted).toEqual({ deleted: true });
  });

  it('숨김 카드 · 정지 작성자 카드는 남이 수정 · 삭제하면 404 (존재를 숨김)', async () => {
    for (const detail of [
      {
        cat: createSampleCat({ authorId: 7, isHiddenByAdmin: true }),
        author: { id: 7, nickname: '집사', status: 'ACTIVE' },
      },
      {
        cat: createSampleCat({ authorId: 7 }),
        author: { id: 7, nickname: '집사', status: 'SUSPENDED' },
      },
    ]) {
      const repository = {
        findByIdWithAuthor: vi.fn().mockResolvedValue(detail),
        updateCat: vi.fn(),
        softDeleteCat: vi.fn(),
      } as unknown as CatsRepository;
      const service = createCatsService(repository);

      await expect(service.updateCat(99, 101, { name: '해킹' })).rejects.toThrow(NotFoundException);
      await expect(service.deleteCat(99, 101)).rejects.toThrow(NotFoundException);
      expect(repository.updateCat).not.toHaveBeenCalled();
      expect(repository.softDeleteCat).not.toHaveBeenCalled();
    }
  });

  it('getMyCats는 숨김 카드를 포함한 목록과 nextCursor · 전체 수 · 등록일을 반환한다', async () => {
    const repository = {
      findMyCats: vi.fn().mockResolvedValue({
        items: [createSampleCat({ isHiddenByAdmin: true })],
        nextCursor: 55,
        totalCount: 8,
      }),
    } as unknown as CatsRepository;
    const service = createCatsService(repository);

    const res = await service.getMyCats(7, { sort: MY_CATS_SORT.LATEST, limit: 20 });
    expect(res.nextCursor).toBe(55);
    expect(res.items).toHaveLength(1);
    expect(res.items[0]?.isHiddenByAdmin).toBe(true);
    expect(res.items[0]?.createdAt).toBe('2026-12-17T19:00:00+09:00');
    expect(res.totalCount).toBe(8);
  });

  it('createCat은 응급 제보(isEmergency=true)일 때 afterCommit에 3km 수호집사 알림을 등록한다', async () => {
    afterCommitMock.mockReset();
    const fakeTx = { id: 'tx-1' } as unknown as Tx;
    const createdCat = createSampleCat({
      id: 202,
      name: '길동이',
      lat: 37.55,
      lng: 126.92,
      isEmergency: true,
    });
    const repository = {
      createCatFromAnalysis: vi.fn(async (params) => {
        params.onCreated?.(fakeTx, createdCat);
        return createdCat;
      }),
    } as unknown as CatsRepository;
    const findGuardianIdsWithin = vi.fn().mockResolvedValue([11, 22]);
    const notify = vi.fn().mockResolvedValue(undefined);
    const service = createCatsService(repository, {
      neighborhoodService: { findGuardianIdsWithin } as unknown as NeighborhoodService,
      notificationService: { notify } as unknown as NotificationService,
    });

    await service.createCat(7, {
      analysisId: createdCat.analysisId ?? '6d3f1a2b-4c5d-6e7f-8a9b-0c1d2e3f4a5b',
      name: '길동이',
      coatCode: 'CHEESE',
      earCut: EAR_CUT_STATUS.YES,
      note: null,
      lat: 37.55,
      lng: 126.92,
      regionName: '마포구 연남동',
      isEmergency: true,
    });

    expect(afterCommitMock).toHaveBeenCalledTimes(1);
    expect(afterCommitMock).toHaveBeenCalledWith(fakeTx, expect.any(Function));

    const registeredCallback = afterCommitMock.mock.calls[0]?.[1] as () => Promise<void>;
    await registeredCallback();

    expect(findGuardianIdsWithin).toHaveBeenCalledWith(37.55, 126.92, 3, { excludeUserId: 7 });
    expect(notify).toHaveBeenCalledTimes(2);
    expect(notify).toHaveBeenNthCalledWith(1, {
      userId: 11,
      type: NOTIFICATION_TYPE.EMERGENCY_CAT,
      title: '🚨 근처에 도움이 필요한 냥이가 있어요',
      targetName: '길동이',
      targetType: NOTIFICATION_TARGET_TYPE.CAT,
      targetId: 202,
    });
    expect(notify).toHaveBeenNthCalledWith(2, {
      userId: 22,
      type: NOTIFICATION_TYPE.EMERGENCY_CAT,
      title: '🚨 근처에 도움이 필요한 냥이가 있어요',
      targetName: '길동이',
      targetType: NOTIFICATION_TARGET_TYPE.CAT,
      targetId: 202,
    });
  });

  it('createCat은 일반 제보(isEmergency=false)일 때 afterCommit 알림을 등록하지 않는다', async () => {
    afterCommitMock.mockReset();
    const fakeTx = { id: 'tx-2' } as unknown as Tx;
    const createdCat = createSampleCat({ isEmergency: false });
    const repository = {
      createCatFromAnalysis: vi.fn(async (params) => {
        params.onCreated?.(fakeTx, createdCat);
        return createdCat;
      }),
    } as unknown as CatsRepository;
    const service = createCatsService(repository);

    await service.createCat(7, {
      analysisId: createdCat.analysisId ?? '6d3f1a2b-4c5d-6e7f-8a9b-0c1d2e3f4a5b',
      name: '치즈',
      coatCode: 'CHEESE',
      earCut: EAR_CUT_STATUS.YES,
      note: null,
      lat: 37.5635,
      lng: 126.9235,
      regionName: '마포구 연남동',
      isEmergency: false,
    });

    expect(afterCommitMock).not.toHaveBeenCalled();
  });

  it('createCat은 트랜잭션 안에서 UsersService.nextCatalogNo(tx, userId)로 도감 번호를 발급한다', async () => {
    const fakeTx = { id: 'tx-catalog' } as unknown as Tx;
    const nextCatalogNo = vi.fn().mockResolvedValue(42);
    const repository = {
      createCatFromAnalysis: vi.fn(async (params) => {
        const catalogNo = await params.issueCatalogNo(fakeTx);
        return createSampleCat({ catalogNo });
      }),
    } as unknown as CatsRepository;
    const service = createCatsService(repository, {
      usersService: { nextCatalogNo } as unknown as UsersService,
    });

    const res = await service.createCat(7, {
      analysisId: '6d3f1a2b-4c5d-6e7f-8a9b-0c1d2e3f4a5b',
      name: '치즈',
      coatCode: 'CHEESE',
      earCut: EAR_CUT_STATUS.YES,
      note: null,
      lat: 37.5635,
      lng: 126.9235,
      regionName: '마포구 연남동',
      isEmergency: false,
    });

    expect(nextCatalogNo).toHaveBeenCalledWith(fakeTx, 7);
    expect(res.catalogNo).toBe(42);
  });
});
