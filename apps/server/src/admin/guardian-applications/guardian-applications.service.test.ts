// 담당 E · 조회는 저장소와 서명을 대체하고 심사는 D·C 서비스 및 afterCommit을 함께 검증한다.
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { toErrorResponse } from '../../common/filters/http-exception.filter.js';
import { enableAfterCommit } from '../../common/transaction/after-commit.js';
import type { Tx } from '../../common/transaction/transaction.types.js';
import { GuardianApplicationService } from '../../guardian/guardian.service.js';
import { NeighborhoodService } from '../../neighborhoods/neighborhoods.service.js';
import { AdminGuardianApplicationsService } from './guardian-applications.service.js';

const createdAt = new Date('2026-12-24T15:00:00Z');
const applicant = { id: 12, userId: 3, nickname: '길냥', createdAt, isAlreadyGuardian: false };
const item = {
  ...applicant,
  status: 'PENDING',
  reviewedAt: null,
  previousApplicationCount: 1,
  imageCount: 5,
  neighborhoods: ['연남동', '합정동'],
};
const row = {
  provider: 'kakao',
  ...applicant,
  status: 'PENDING',
  intro: '소개',
  reviewedAt: null,
  neighborhoods: [{ slot: 1, regionName: '연남동' }],
  images: [1, 2].map((sortOrder) => ({
    sortOrder,
    imageUrl: `private/evidence/3/${sortOrder}.webp`,
  })),
  previousApplications: [
    {
      id: 11,
      status: 'REJECTED',
      createdAt: new Date('2026-12-22T15:00:00Z'),
      reviewedAt: new Date('2026-12-23T15:00:00Z'),
    },
  ],
};

function setup() {
  const repository = {
    list: vi.fn().mockResolvedValue({
      items: [item],
      totalCount: 21,
      pendingCount: 21,
    }),
    find: vi.fn().mockResolvedValue(row),
  };
  const sign = vi
    .fn()
    .mockResolvedValueOnce('https://example.invalid/1')
    .mockResolvedValueOnce('https://example.invalid/2');
  const service = new AdminGuardianApplicationsService(
    {} as never,
    repository as never,
    {} as never,
    { sign } as never,
  );
  return { service, repository, sign };
}

describe('A2 조회', () => {
  it('기본 첫 페이지에 이전 신청 수와 전체 건수를 전달하고 서명하지 않는다', async () => {
    const { service, repository, sign } = setup();
    expect(await service.list()).toEqual({
      items: [{ ...item, createdAt: '2026-12-25T00:00:00+09:00' }],
      totalCount: 21,
      pendingCount: 21,
    });
    expect(repository.list).toHaveBeenCalledWith({ page: 1, status: 'PENDING' });
    expect(sign).not.toHaveBeenCalled();
  });
  it('페이지 범위를 벗어나도 전체 건수는 유지한다', async () => {
    const { service, repository } = setup();
    repository.list.mockResolvedValue({ items: [], totalCount: 21, pendingCount: 8 });
    expect(await service.list({ page: 3, status: 'ALL' })).toEqual({
      items: [],
      totalCount: 21,
      pendingCount: 8,
    });
    expect(repository.list).toHaveBeenCalledWith({ page: 3, status: 'ALL' });
  });
  it('승인 검색 결과의 처리일과 전체 대기 수를 분리한다', async () => {
    const { service, repository } = setup();
    repository.list.mockResolvedValue({
      items: [{ ...item, status: 'APPROVED', reviewedAt: createdAt }],
      totalCount: 1,
      pendingCount: 8,
    });
    expect(await service.list({ status: 'APPROVED', q: '길' })).toMatchObject({
      items: [{ status: 'APPROVED', reviewedAt: '2026-12-25T00:00:00+09:00' }],
      totalCount: 1,
      pendingCount: 8,
    });
    expect(repository.list).toHaveBeenCalledWith({ page: 1, status: 'APPROVED', q: '길' });
  });
  it.each(['PENDING', 'APPROVED', 'REJECTED'])(
    '%s 상세와 이력을 KST로 반환하고 증빙 키는 서명 URL로 바꾼다',
    async (status) => {
      const { service, repository, sign } = setup();
      const reviewedAt = status === 'PENDING' ? null : createdAt;
      repository.find.mockResolvedValue({ ...row, status, reviewedAt, isAlreadyGuardian: true });
      const detail = await service.detail(12);
      expect(repository.find).toHaveBeenCalledWith(12);
      expect(detail).toEqual({
        ...row,
        status,
        isAlreadyGuardian: true,
        createdAt: '2026-12-25T00:00:00+09:00',
        reviewedAt: reviewedAt ? '2026-12-25T00:00:00+09:00' : null,
        images: [
          { sortOrder: 1, url: 'https://example.invalid/1' },
          { sortOrder: 2, url: 'https://example.invalid/2' },
        ],
        previousApplications: [
          {
            id: 11,
            status: 'REJECTED',
            createdAt: '2026-12-23T00:00:00+09:00',
            reviewedAt: '2026-12-24T00:00:00+09:00',
          },
        ],
      });
      expect(sign.mock.calls).toEqual(row.images.map((i) => [i.imageUrl]));
    },
  );
  it('없거나 탈퇴로 삭제된 신청은 서명 없이 404', async () => {
    const { service, repository, sign } = setup();
    repository.find.mockResolvedValue(null);
    await expect(service.detail(12)).rejects.toBeInstanceOf(NotFoundException);
    expect(sign).not.toHaveBeenCalled();
  });
  it('타인의 증빙 키를 서명하지 않는다', async () => {
    const { service, repository, sign } = setup();
    repository.find.mockResolvedValue({
      ...row,
      images: [{ sortOrder: 1, imageUrl: 'private/evidence/33/a.webp' }],
    });
    await expect(service.detail(12)).rejects.toMatchObject({ status: 500 });
    expect(sign).not.toHaveBeenCalled();
  });
  it('일부 사진 서명이 실패하면 키나 부분 결과 없이 500', async () => {
    const { service, sign } = setup();
    sign
      .mockReset()
      .mockResolvedValueOnce('signed')
      .mockRejectedValueOnce(new BadRequestException(row.images[1].imageUrl));
    await expect(service.detail(12).catch(toErrorResponse)).resolves.toMatchObject({
      status: 500,
      body: { code: 'INTERNAL_SERVER_ERROR', message: expect.not.stringContaining('private/') },
    });
  });
});

function reviewSetup({ existing = false, rollback = false } = {}) {
  const tx = {} as Tx;
  const events: string[] = [];
  const db = {
    async transaction(fn: (tx: Tx) => Promise<unknown>) {
      const result = await fn(tx);
      if (rollback) throw new Error('rollback');
      events.push('commit');
      return result;
    },
  };
  enableAfterCommit(db);
  const pending = [{ id: 12, userId: 3 }];
  const repository = {
    approvePending: vi.fn().mockResolvedValue(pending),
    rejectPending: vi.fn().mockResolvedValue(pending),
    findApplicantForReview: vi.fn().mockResolvedValue({ status: 'ACTIVE', role: 'BUTLER' }),
    findApplicationRegions: vi
      .fn()
      .mockResolvedValue([
        { slot: 1, regionCode: '11440660', regionName: '연남동', lat: 37.56, lng: 126.92 },
      ]),
  };
  const notify = vi.fn(async () => {
    events.push('notify');
  });
  const promote = vi.fn().mockResolvedValue(true);
  const neighborhoods = new NeighborhoodService({
    existsByUser: vi.fn().mockResolvedValue(existing),
    create: vi.fn(),
  } as never);
  const setInitial = vi.spyOn(neighborhoods, 'setInitial');
  const guardian = new GuardianApplicationService(
    repository as never,
    { notify } as never,
    { promote } as never,
    neighborhoods,
    {} as never,
    { db } as never,
    {} as never,
    {} as never,
  );
  const service = new AdminGuardianApplicationsService(
    { db } as never,
    {} as never,
    guardian,
    {} as never,
  );
  return { service, repository, tx, events, notify, promote, setInitial, guardian };
}
describe('A2 심사', () => {
  it.each(['approve', 'reject'] as const)(
    '%s는 한 tx에서 D를 한 번 호출하고 커밋 뒤 알림은 한 번만 보낸다',
    async (action) => {
      const { service, guardian, tx, events, notify, promote, setInitial } = reviewSetup();
      const review = vi.spyOn(guardian, action);
      await expect(service[action](12, 7)).resolves.toBeUndefined();
      expect(review).toHaveBeenCalledExactlyOnceWith(tx, 12, 7);
      expect(events).toEqual(['commit', 'notify']);
      expect(notify).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'PROMOTION_RESULT', userId: 3 }),
      );
      expect(promote).toHaveBeenCalledTimes(action === 'approve' ? 1 : 0);
      expect(setInitial).toHaveBeenCalledTimes(action === 'approve' ? 1 : 0);
    },
  );
  it.each(['approve', 'reject'] as const)('%s 경합은 D의 409를 유지한다', async (action) => {
    const { service, repository, events } = reviewSetup();
    repository[action === 'approve' ? 'approvePending' : 'rejectPending'].mockResolvedValue([]);
    expect(await service[action](12, 7).catch(toErrorResponse)).toEqual({
      status: 409,
      body: {
        code: 'APPLICATION_STATE_CHANGED',
        message: '이미 처리되었거나 상태가 바뀐 신청이에요.',
      },
    });
    expect(events).toEqual([]);
  });
  it('이미 수호집사이면 D가 승인을 거부한다', async () => {
    const { service, repository, promote } = reviewSetup();
    repository.findApplicantForReview.mockResolvedValue({
      status: 'ACTIVE',
      role: 'GUARDIAN_BUTLER',
    });
    await expect(service.approve(12, 7)).rejects.toMatchObject({ status: 409 });
    expect(promote).not.toHaveBeenCalled();
  });
  it('approve가 C setInitial의 409를 그대로 전파한다 (D·C 확인 중)', async () => {
    const { service, tx, events, setInitial } = reviewSetup({ existing: true });
    expect(await service.approve(12, 7).catch(toErrorResponse)).toEqual({
      status: 409,
      body: { code: 'CONFLICT', message: '이미 활동 동네가 있어요.' },
    });
    expect(setInitial).toHaveBeenCalledWith(tx, 3, expect.any(Array));
    expect(events).toEqual([]);
  });
  it.each(['approve', 'reject'] as const)('%s 롤백 시 알림이 없다', async (action) => {
    const { service, events } = reviewSetup({ rollback: true });
    await expect(service[action](12, 7)).rejects.toThrow('rollback');
    expect(events).toEqual([]);
  });
});
