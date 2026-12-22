// ══════════════════════════════════════════════════════════════
// 👤 담당: D — CareLogService 단위 테스트
// 📍 이 파일: apps/server/src/care-logs/care-logs.service.test.ts
// 🔨 상태: 단위 테스트 — removeTodayBySpot(2026-12-17) · API 5개(2026-12-18), 함수마다 KST 자정 경계 포함 · 오류 문구 확인(2026-12-20). · 급식 기록 · 해제에 밥자리 잠금(2026-12-21, SOS 완료와 경합 방지). · ?date 카드에 첫 사진 서명 URL · 숨김 여부 추가(2026-12-22).
// ══════════════════════════════════════════════════════════════
//
// DB 없이 서비스의 "판단"만 시험해요.
// 리포지토리는 가짜(vi.fn)로 바꿔 끼우고, "지운 개수"를 원하는 값으로 정해 둬요.
// 그러면 서비스가 ① 어떤 날짜·밥자리로 지우라고 했는지 ② 결과를 어떻게 해석했는지만 보면 돼요.

import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PrismaService } from '../database/prisma.service.js';
import type { SpotCoreService } from '../feeding-spots/spot-core.service.js';
import type { ImageUrlService } from '../uploads/image-url.service.js';
import type { CareLogsRepository } from './care-logs.repository.js';
import { CareLogService } from './care-logs.service.js';

// 서비스가 받는 tx 타입을 그대로 꺼내 써요. 테스트에서는 DB에 닿지 않으니 빈 객체면 충분해요.
type Tx = Parameters<CareLogService['removeTodayBySpot']>[0];
const tx = {} as Tx;
const SPOT_ID = 12;

const USER_ID = 2;

// 오류 응답 본문: 화면에 그대로 보이는 문구라 글자까지 고정해요(정책 06 §1.3).
const DATE_CHANGED_BODY = {
  code: 'DATE_CHANGED',
  message: '날짜가 바뀌었어요. 오늘 기록을 다시 확인해 주세요.',
};
const STATE_CHANGED_BODY = {
  code: 'STATE_CHANGED',
  message: '상태가 바뀌었어요. 다시 확인해 주세요.',
};

/** 지운 개수 등을 정해 둔 가짜 리포지토리 · 가짜 Prisma와, 그걸 넣은 서비스를 만들어요. */
function setup({
  logCount = 0,
  memoCount = 0,
  spotFound = true,
  createdCount = 1,
  completedSos = null,
  convertedCount = 1,
  ownerDeletedCount = 1,
  existingLog = { fedByType: 'OWNER', fedAt: new Date('2026-12-18T09:40:00Z') },
}: {
  logCount?: number;
  memoCount?: number;
  spotFound?: boolean;
  createdCount?: number;
  existingLog?: { fedByType: 'OWNER' | 'SOS_NEIGHBOR'; fedAt: Date } | null;
  completedSos?: { acceptedByUserId: number | null; completedAt: Date | null } | null;
  convertedCount?: number;
  ownerDeletedCount?: number;
} = {}) {
  const repository = {
    deleteLogBySpotAndDate: vi.fn().mockResolvedValue(logCount),
    deleteMemoBySpotAndDate: vi.fn().mockResolvedValue(memoCount),
    findMySpot: vi.fn().mockResolvedValue(spotFound ? { id: SPOT_ID } : null),
    lockMySpot: vi.fn().mockResolvedValue(spotFound ? { id: SPOT_ID } : null),
    // 받은 content를 그대로 저장한 것처럼 돌려줘요.
    upsertMemo: vi.fn(
      (_tx: Tx, _spotId: number, _authorId: number, _date: string, content: string) =>
        Promise.resolve({ content }),
    ),
    createLogIfAbsent: vi.fn().mockResolvedValue(createdCount),
    findLogBySpotAndDate: vi.fn().mockResolvedValue(existingLog),
    findFirstCompletedSos: vi.fn().mockResolvedValue(completedSos),
    convertOwnerLogToNeighbor: vi.fn().mockResolvedValue(convertedCount),
    deleteOwnerLog: vi.fn().mockResolvedValue(ownerDeletedCount),
    findAllMySpots: vi.fn().mockResolvedValue([]),
    findLogsBySpotsAndDate: vi.fn().mockResolvedValue([]),
    findMemosBySpotsAndDate: vi.fn().mockResolvedValue([]),
    findLogDatesBySpotsBetween: vi.fn().mockResolvedValue([]),
    findImagesBySpots: vi.fn().mockResolvedValue([]),
  };
  // C의 누적 급식 수 함수(가짜): 불렸는지 · 몇으로 불렸는지만 봐요.
  const spotCore = { changeFeedCount: vi.fn().mockResolvedValue(undefined) };
  // 가짜 트랜잭션: 콜백에 tx를 넣어 실행하고, 콜백 결과(또는 오류)를 그대로 돌려줘요.
  const transaction = vi.fn((fn: (t: Tx) => Promise<unknown>) => fn(tx));
  const prisma = { db: { transaction } };
  // B의 서명 함수(가짜): 키 앞에 표시만 붙여 돌려줘요.
  const imageUrl = { sign: vi.fn((key: string) => Promise.resolve(`signed:${key}`)) };
  // NestJS 주입 대신 생성자에 직접 넣어요. 필요한 함수만 있는 가짜라 타입을 맞춰 줘요.
  const service = new CareLogService(
    repository as unknown as CareLogsRepository,
    prisma as unknown as PrismaService,
    spotCore as unknown as SpotCoreService,
    imageUrl as unknown as ImageUrlService,
  );
  return { service, repository, transaction, spotCore, imageUrl };
}

/** 던진 오류의 응답 본문({ code } 등)을 꺼내요. */
async function catchError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('오류가 나야 하는데 나지 않았어요');
}

/** "지금"을 정해진 UTC 시각으로 고정해요. KST = UTC + 9시간. */
function freezeNow(isoUtc: string) {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(isoUtc));
}

describe('CareLogService.removeTodayBySpot', () => {
  beforeEach(() => {
    freezeNow('2026-12-17T03:00:00Z'); // KST 2026-12-17 12:00 (낮)
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('오늘 급식 기록을 지웠으면 removedLog: true', async () => {
    const { service } = setup({ logCount: 1, memoCount: 0 });

    await expect(service.removeTodayBySpot(tx, SPOT_ID)).resolves.toEqual({ removedLog: true });
  });

  it('지울 급식 기록이 없으면 removedLog: false', async () => {
    const { service } = setup({ logCount: 0, memoCount: 0 });

    await expect(service.removeTodayBySpot(tx, SPOT_ID)).resolves.toEqual({ removedLog: false });
  });

  it('메모만 지워졌으면 removedLog: false (메모는 누적 급식 수와 무관)', async () => {
    const { service } = setup({ logCount: 0, memoCount: 1 });

    await expect(service.removeTodayBySpot(tx, SPOT_ID)).resolves.toEqual({ removedLog: false });
  });

  it('받은 tx·밥자리·오늘(KST) 날짜로 기록과 메모를 둘 다 지운다', async () => {
    const { service, repository } = setup({ logCount: 1, memoCount: 1 });

    await service.removeTodayBySpot(tx, SPOT_ID);

    // toHaveBeenCalledWith: 가짜 함수가 이 값들로 불렸는지 확인해요.
    // 같은 tx를 넘겨야 C의 트랜잭션 한 묶음 안에서 지워져요.
    expect(repository.deleteLogBySpotAndDate).toHaveBeenCalledWith(tx, SPOT_ID, '2026-12-17');
    expect(repository.deleteMemoBySpotAndDate).toHaveBeenCalledWith(tx, SPOT_ID, '2026-12-17');
  });

  // ── 자정 경계: 서버 시계(UTC)가 아니라 KST 날짜로 지워야 해요 ──
  it('KST 자정 직후(UTC로는 전날 15:00)면 KST 기준 새 날짜로 지운다', async () => {
    freezeNow('2026-12-17T15:00:00Z'); // KST 2026-12-18 00:00:00
    const { service, repository } = setup({ logCount: 0, memoCount: 0 });

    await service.removeTodayBySpot(tx, SPOT_ID);

    expect(repository.deleteLogBySpotAndDate).toHaveBeenCalledWith(tx, SPOT_ID, '2026-12-18');
    expect(repository.deleteMemoBySpotAndDate).toHaveBeenCalledWith(tx, SPOT_ID, '2026-12-18');
  });

  it('KST 자정 직전이면 아직 그날 날짜로 지운다', async () => {
    freezeNow('2026-12-17T14:59:59Z'); // KST 2026-12-17 23:59:59
    const { service, repository } = setup({ logCount: 0, memoCount: 0 });

    await service.removeTodayBySpot(tx, SPOT_ID);

    expect(repository.deleteLogBySpotAndDate).toHaveBeenCalledWith(tx, SPOT_ID, '2026-12-17');
  });

  it('기록 삭제가 실패하면 오류를 그대로 던져 C의 트랜잭션이 취소되게 한다', async () => {
    const { service, repository } = setup({ logCount: 0, memoCount: 0 });
    repository.deleteLogBySpotAndDate.mockRejectedValue(new Error('DB 오류'));

    await expect(service.removeTodayBySpot(tx, SPOT_ID)).rejects.toThrow('DB 오류');
    // 앞에서 실패했으니 메모 삭제까지 가지 않아요.
    expect(repository.deleteMemoBySpotAndDate).not.toHaveBeenCalled();
  });
});

describe('CareLogService.saveMemo (PUT /feeding-spots/:spotId/care-memo)', () => {
  beforeEach(() => {
    freezeNow('2026-12-18T03:00:00Z'); // KST 2026-12-18 12:00 (낮)
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const TODAY = '2026-12-18';

  // ── 정상 저장 ──
  it('내용이 있으면 오늘 날짜로 upsert하고 { memo: { content } }를 돌려준다', async () => {
    const { service, repository } = setup();

    await expect(
      service.saveMemo(USER_ID, SPOT_ID, { targetDate: TODAY, content: '두 마리 왔어요' }),
    ).resolves.toEqual({ memo: { content: '두 마리 왔어요' } });

    // 트랜잭션이 넘겨준 tx로, 작성자는 로그인한 사람으로 저장해요.
    expect(repository.findMySpot).toHaveBeenCalledWith(tx, USER_ID, SPOT_ID);
    expect(repository.upsertMemo).toHaveBeenCalledWith(
      tx,
      SPOT_ID,
      USER_ID,
      TODAY,
      '두 마리 왔어요',
    );
    expect(repository.deleteMemoBySpotAndDate).not.toHaveBeenCalled();
  });

  it('공백만 있는 내용도 그대로 저장한다 (0자가 아님)', async () => {
    const { service, repository } = setup();

    await expect(
      service.saveMemo(USER_ID, SPOT_ID, { targetDate: TODAY, content: '   ' }),
    ).resolves.toEqual({ memo: { content: '   ' } });
    expect(repository.upsertMemo).toHaveBeenCalledWith(tx, SPOT_ID, USER_ID, TODAY, '   ');
  });

  // ── 0자 = 삭제 ──
  it('0자면 오늘 메모를 지우고 { memo: null }을 돌려준다', async () => {
    const { service, repository } = setup({ memoCount: 1 });

    await expect(
      service.saveMemo(USER_ID, SPOT_ID, { targetDate: TODAY, content: '' }),
    ).resolves.toEqual({ memo: null });
    expect(repository.deleteMemoBySpotAndDate).toHaveBeenCalledWith(tx, SPOT_ID, TODAY);
    expect(repository.upsertMemo).not.toHaveBeenCalled();
  });

  it('지울 메모가 없어도 0자면 { memo: null } (오류 아님)', async () => {
    const { service } = setup({ memoCount: 0 });

    await expect(
      service.saveMemo(USER_ID, SPOT_ID, { targetDate: TODAY, content: '' }),
    ).resolves.toEqual({ memo: null });
  });

  // ── 404: 없음 · 남의 것 · 삭제됨 (있는지 숨김, 정책 06 §1.3) ──
  it('내 밥자리를 찾지 못하면 404이고 저장 · 삭제하지 않는다', async () => {
    const { service, repository } = setup({ spotFound: false });

    const error = await catchError(
      service.saveMemo(USER_ID, SPOT_ID, { targetDate: TODAY, content: '메모' }),
    );
    expect(error).toBeInstanceOf(NotFoundException);
    expect(repository.upsertMemo).not.toHaveBeenCalled();
    expect(repository.deleteMemoBySpotAndDate).not.toHaveBeenCalled();
  });

  it('0자 요청이어도 내 밥자리가 아니면 404 (남의 메모를 지우지 않음)', async () => {
    const { service, repository } = setup({ spotFound: false });

    const error = await catchError(
      service.saveMemo(USER_ID, SPOT_ID, { targetDate: TODAY, content: '' }),
    );
    expect(error).toBeInstanceOf(NotFoundException);
    expect(repository.deleteMemoBySpotAndDate).not.toHaveBeenCalled();
  });

  // ── 날짜: targetDate ≠ 오늘(KST)이면 400 DATE_CHANGED ──
  it('targetDate가 어제면 400 DATE_CHANGED이고 트랜잭션을 시작하지 않는다', async () => {
    const { service, transaction } = setup();

    const error = await catchError(
      service.saveMemo(USER_ID, SPOT_ID, { targetDate: '2026-12-17', content: '메모' }),
    );
    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).getResponse()).toEqual(DATE_CHANGED_BODY);
    expect(transaction).not.toHaveBeenCalled();
  });

  it('KST 자정을 넘긴 뒤 어제 화면에서 보낸 요청은 DATE_CHANGED (UTC로는 아직 같은 날)', async () => {
    freezeNow('2026-12-18T15:00:00Z'); // KST 2026-12-19 00:00:00, UTC로는 12-18
    const { service } = setup();

    const error = await catchError(
      service.saveMemo(USER_ID, SPOT_ID, { targetDate: '2026-12-18', content: '메모' }),
    );
    expect((error as BadRequestException).getResponse()).toEqual(DATE_CHANGED_BODY);
  });

  it('KST 자정 직후에는 KST 새 날짜로 저장된다', async () => {
    freezeNow('2026-12-18T15:00:00Z'); // KST 2026-12-19 00:00:00
    const { service, repository } = setup();

    await service.saveMemo(USER_ID, SPOT_ID, { targetDate: '2026-12-19', content: '메모' });
    expect(repository.upsertMemo).toHaveBeenCalledWith(tx, SPOT_ID, USER_ID, '2026-12-19', '메모');
  });

  it('KST 자정 직전에는 아직 그날 날짜로 저장된다', async () => {
    freezeNow('2026-12-18T14:59:59Z'); // KST 2026-12-18 23:59:59
    const { service, repository } = setup();

    await service.saveMemo(USER_ID, SPOT_ID, { targetDate: TODAY, content: '메모' });
    expect(repository.upsertMemo).toHaveBeenCalledWith(tx, SPOT_ID, USER_ID, TODAY, '메모');
  });

  // ── 오류 전달 ──
  it('저장 중 DB 오류는 그대로 던져 트랜잭션이 취소되게 한다', async () => {
    const { service, repository } = setup();
    repository.upsertMemo.mockRejectedValue(new Error('DB 오류'));

    await expect(
      service.saveMemo(USER_ID, SPOT_ID, { targetDate: TODAY, content: '메모' }),
    ).rejects.toThrow('DB 오류');
  });
});

describe('CareLogService.createLog (POST /feeding-spots/:spotId/care-log)', () => {
  beforeEach(() => {
    freezeNow('2026-12-18T03:00:00Z'); // KST 2026-12-18 12:00 (낮)
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const TODAY = '2026-12-18';

  it('새로 기록하면 누적 급식 수 +1, 기록을 KST(+09:00)로 돌려준다', async () => {
    const { service, repository, spotCore } = setup({
      createdCount: 1,
      existingLog: { fedByType: 'OWNER', fedAt: new Date('2026-12-18T09:40:00Z') },
    });

    await expect(service.createLog(USER_ID, SPOT_ID, { targetDate: TODAY })).resolves.toEqual({
      careLog: { type: 'OWNER', fedAt: '2026-12-18T18:40:00+09:00' },
    });
    // 트랜잭션의 tx로 밥자리를 잠그고, 급식한 사람 = 로그인한 작성자, 날짜 = 오늘(KST)
    expect(repository.lockMySpot).toHaveBeenCalledWith(tx, USER_ID, SPOT_ID);
    expect(repository.findMySpot).not.toHaveBeenCalled();
    expect(repository.createLogIfAbsent).toHaveBeenCalledWith(tx, SPOT_ID, USER_ID, TODAY);
    expect(spotCore.changeFeedCount).toHaveBeenCalledTimes(1);
    expect(spotCore.changeFeedCount).toHaveBeenCalledWith(tx, SPOT_ID, 1);
  });

  it('이미 내 기록이 있으면(연타) 누적 수를 올리지 않고 지금 기록을 돌려준다', async () => {
    const { service, spotCore } = setup({
      createdCount: 0,
      existingLog: { fedByType: 'OWNER', fedAt: new Date('2026-12-18T01:00:00Z') },
    });

    await expect(service.createLog(USER_ID, SPOT_ID, { targetDate: TODAY })).resolves.toEqual({
      careLog: { type: 'OWNER', fedAt: '2026-12-18T10:00:00+09:00' },
    });
    expect(spotCore.changeFeedCount).not.toHaveBeenCalled();
  });

  it('이웃(SOS) 기록이 이미 있으면 그대로 두고 수를 올리지 않는다', async () => {
    const { service, spotCore } = setup({
      createdCount: 0,
      existingLog: { fedByType: 'SOS_NEIGHBOR', fedAt: new Date('2026-12-18T00:30:00Z') },
    });

    await expect(service.createLog(USER_ID, SPOT_ID, { targetDate: TODAY })).resolves.toEqual({
      careLog: { type: 'SOS_NEIGHBOR', fedAt: '2026-12-18T09:30:00+09:00' },
    });
    expect(spotCore.changeFeedCount).not.toHaveBeenCalled();
  });

  it('내 밥자리가 아니면 404이고 기록 · 누적 수를 건드리지 않는다', async () => {
    const { service, repository, spotCore } = setup({ spotFound: false });

    const error = await catchError(service.createLog(USER_ID, SPOT_ID, { targetDate: TODAY }));
    expect(error).toBeInstanceOf(NotFoundException);
    expect(repository.createLogIfAbsent).not.toHaveBeenCalled();
    expect(spotCore.changeFeedCount).not.toHaveBeenCalled();
  });

  it('targetDate가 오늘이 아니면 400 DATE_CHANGED이고 트랜잭션을 시작하지 않는다', async () => {
    const { service, transaction } = setup();

    const error = await catchError(
      service.createLog(USER_ID, SPOT_ID, { targetDate: '2026-12-17' }),
    );
    expect((error as BadRequestException).getResponse()).toEqual(DATE_CHANGED_BODY);
    expect(transaction).not.toHaveBeenCalled();
  });

  it('23:58에 연 화면에서 00:01에 기록하면 DATE_CHANGED (정책 04 꼭 해 볼 테스트)', async () => {
    freezeNow('2026-12-18T15:01:00Z'); // KST 2026-12-19 00:01
    const { service } = setup();

    const error = await catchError(service.createLog(USER_ID, SPOT_ID, { targetDate: TODAY }));
    expect((error as BadRequestException).getResponse()).toEqual(DATE_CHANGED_BODY);
  });

  it('누적 수 변경이 실패하면 오류를 그대로 던져 기록도 함께 취소되게 한다', async () => {
    const { service, spotCore } = setup({ createdCount: 1 });
    spotCore.changeFeedCount.mockRejectedValue(new Error('DB 오류'));

    await expect(service.createLog(USER_ID, SPOT_ID, { targetDate: TODAY })).rejects.toThrow(
      'DB 오류',
    );
  });
});

describe('CareLogService.deleteLog (DELETE /feeding-spots/:spotId/care-log)', () => {
  it('SOS 완료와 동시에 돌지 않게 밥자리를 잠그는 lockMySpot으로 확인해요', async () => {
    const { service, repository } = setup();

    await service.deleteLog(USER_ID, SPOT_ID, { targetDate: TODAY });

    expect(repository.lockMySpot).toHaveBeenCalledWith(tx, USER_ID, SPOT_ID);
    expect(repository.findMySpot).not.toHaveBeenCalled();
  });

  beforeEach(() => {
    freezeNow('2026-12-18T03:00:00Z'); // KST 2026-12-18 12:00 (낮)
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const TODAY = '2026-12-18';
  const OWNER_LOG = { fedByType: 'OWNER' as const, fedAt: new Date('2026-12-18T01:00:00Z') };
  const NEIGHBOR_ID = 5;

  it('내 기록을 지우면 누적 수 -1, { careLog: null }', async () => {
    const { service, repository, spotCore } = setup({ ownerDeletedCount: 1 });
    // 처음 읽을 땐 OWNER 기록, 지운 뒤 다시 읽을 땐 없음
    repository.findLogBySpotAndDate.mockResolvedValueOnce(OWNER_LOG).mockResolvedValueOnce(null);

    await expect(service.deleteLog(USER_ID, SPOT_ID, { targetDate: TODAY })).resolves.toEqual({
      careLog: null,
    });
    expect(repository.deleteOwnerLog).toHaveBeenCalledWith(tx, SPOT_ID, TODAY);
    expect(spotCore.changeFeedCount).toHaveBeenCalledTimes(1);
    expect(spotCore.changeFeedCount).toHaveBeenCalledWith(tx, SPOT_ID, -1);
    expect(repository.convertOwnerLogToNeighbor).not.toHaveBeenCalled();
  });

  it('동시에 다른 요청이 먼저 지웠으면(지운 개수 0) 누적 수를 다시 내리지 않는다', async () => {
    const { service, repository, spotCore } = setup({ ownerDeletedCount: 0 });
    repository.findLogBySpotAndDate.mockResolvedValueOnce(OWNER_LOG).mockResolvedValueOnce(null);

    await expect(service.deleteLog(USER_ID, SPOT_ID, { targetDate: TODAY })).resolves.toEqual({
      careLog: null,
    });
    expect(spotCore.changeFeedCount).not.toHaveBeenCalled();
  });

  it('기록이 없으면 아무것도 하지 않고 { careLog: null } (연타 · 재시도)', async () => {
    const { service, repository, spotCore } = setup({ existingLog: null });

    await expect(service.deleteLog(USER_ID, SPOT_ID, { targetDate: TODAY })).resolves.toEqual({
      careLog: null,
    });
    expect(repository.deleteOwnerLog).not.toHaveBeenCalled();
    expect(spotCore.changeFeedCount).not.toHaveBeenCalled();
  });

  it('이웃(SOS) 기록은 지울 수 없다 → 409 STATE_CHANGED', async () => {
    const { service, repository, spotCore } = setup({
      existingLog: { fedByType: 'SOS_NEIGHBOR', fedAt: new Date('2026-12-18T00:30:00Z') },
    });

    const error = await catchError(service.deleteLog(USER_ID, SPOT_ID, { targetDate: TODAY }));
    expect(error).toBeInstanceOf(ConflictException);
    expect((error as ConflictException).getResponse()).toEqual(STATE_CHANGED_BODY);
    expect(repository.deleteOwnerLog).not.toHaveBeenCalled();
    expect(spotCore.changeFeedCount).not.toHaveBeenCalled();
  });

  it('같은 날 완료된 SOS가 있으면 지우지 않고 수락자의 이웃 기록으로 바꾼다 (누적 수 그대로)', async () => {
    const completedAt = new Date('2026-12-18T00:40:00Z'); // KST 09:40
    const { service, repository, spotCore } = setup({
      completedSos: { acceptedByUserId: NEIGHBOR_ID, completedAt },
    });
    repository.findLogBySpotAndDate
      .mockResolvedValueOnce(OWNER_LOG)
      .mockResolvedValueOnce({ fedByType: 'SOS_NEIGHBOR', fedAt: completedAt });

    await expect(service.deleteLog(USER_ID, SPOT_ID, { targetDate: TODAY })).resolves.toEqual({
      careLog: { type: 'SOS_NEIGHBOR', fedAt: '2026-12-18T09:40:00+09:00' },
    });
    expect(repository.findFirstCompletedSos).toHaveBeenCalledWith(tx, SPOT_ID, TODAY);
    expect(repository.convertOwnerLogToNeighbor).toHaveBeenCalledWith(
      tx,
      SPOT_ID,
      TODAY,
      NEIGHBOR_ID,
      completedAt,
    );
    expect(repository.deleteOwnerLog).not.toHaveBeenCalled();
    expect(spotCore.changeFeedCount).not.toHaveBeenCalled();
  });

  it('내 밥자리가 아니면 404이고 아무것도 바꾸지 않는다', async () => {
    const { service, repository, spotCore } = setup({ spotFound: false });

    const error = await catchError(service.deleteLog(USER_ID, SPOT_ID, { targetDate: TODAY }));
    expect(error).toBeInstanceOf(NotFoundException);
    expect(repository.findLogBySpotAndDate).not.toHaveBeenCalled();
    expect(spotCore.changeFeedCount).not.toHaveBeenCalled();
  });

  it('targetDate가 오늘이 아니면 400 DATE_CHANGED이고 트랜잭션을 시작하지 않는다', async () => {
    const { service, transaction } = setup();

    const error = await catchError(
      service.deleteLog(USER_ID, SPOT_ID, { targetDate: '2026-12-17' }),
    );
    expect((error as BadRequestException).getResponse()).toEqual(DATE_CHANGED_BODY);
    expect(transaction).not.toHaveBeenCalled();
  });

  it('23:58에 연 화면에서 00:01에 해제하면 DATE_CHANGED이고 어제 기록을 지우지 않는다', async () => {
    freezeNow('2026-12-18T15:01:00Z'); // KST 2026-12-19 00:01
    const { service, transaction, spotCore } = setup();

    const error = await catchError(service.deleteLog(USER_ID, SPOT_ID, { targetDate: TODAY }));
    expect((error as BadRequestException).getResponse()).toEqual(DATE_CHANGED_BODY);
    expect(transaction).not.toHaveBeenCalled();
    expect(spotCore.changeFeedCount).not.toHaveBeenCalled();
  });
});

describe('CareLogService.getDayLogs (GET /care-logs?date=)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  /** 밥자리 한 개. 시각은 UTC로 적어요(KST = +9시간). */
  function spot(
    id: number,
    createdAt: string,
    deletedAt: string | null = null,
    isHiddenByAdmin = false,
  ) {
    return {
      id,
      alias: `밥자리${id}`,
      createdAt: new Date(createdAt),
      deletedAt: deletedAt === null ? null : new Date(deletedAt),
      isHiddenByAdmin,
    };
  }

  it('밥자리를 한 번도 안 만들었으면 hasEverCreatedSpot: false, spots: [] (㊶)', async () => {
    const { service, repository } = setup();

    await expect(service.getDayLogs(USER_ID, { date: '2026-12-03' })).resolves.toEqual({
      date: '2026-12-03',
      hasEverCreatedSpot: false,
      spots: [],
    });
    expect(repository.findAllMySpots).toHaveBeenCalledWith(tx, USER_ID);
    expect(repository.findLogsBySpotsAndDate).not.toHaveBeenCalled();
  });

  it('만든 적은 있지만 그날엔 없었으면 hasEverCreatedSpot: true, spots: [] (㊳-1)', async () => {
    const { service, repository } = setup();
    repository.findAllMySpots.mockResolvedValue([spot(1, '2026-12-10T03:00:00Z')]);

    await expect(service.getDayLogs(USER_ID, { date: '2026-12-03' })).resolves.toEqual({
      date: '2026-12-03',
      hasEverCreatedSpot: true,
      spots: [],
    });
    expect(repository.findLogsBySpotsAndDate).not.toHaveBeenCalled();
  });

  it('그날 존재했던 밥자리만 고르고 기록 · 메모를 짝지어 돌려준다 (정책 §8.4 모양)', async () => {
    const { service, repository } = setup();
    repository.findAllMySpots.mockResolvedValue([
      spot(12, '2026-12-01T03:00:00Z'), // 그날 있음
      spot(13, '2026-12-01T03:00:00Z', '2026-12-05T03:00:00Z'), // 그 뒤에 삭제 → 그날 있음, isDeleted
      spot(14, '2026-12-01T03:00:00Z', '2026-12-03T03:00:00Z'), // 그날 삭제 → 그날 없음
      spot(15, '2026-12-04T03:00:00Z'), // 그 뒤에 생성 → 그날 없음
    ]);
    repository.findLogsBySpotsAndDate.mockResolvedValue([
      { spotId: 12, fedByType: 'SOS_NEIGHBOR', fedAt: new Date('2026-12-03T09:40:00Z') },
    ]);
    repository.findMemosBySpotsAndDate.mockResolvedValue([
      { spotId: 12, content: '오늘은 두 마리만 왔어요' },
    ]);

    await expect(service.getDayLogs(USER_ID, { date: '2026-12-03' })).resolves.toEqual({
      date: '2026-12-03',
      hasEverCreatedSpot: true,
      spots: [
        {
          spotId: 12,
          alias: '밥자리12',
          isDeleted: false,
          isHiddenByAdmin: false,
          imageUrl: null,
          careLog: { type: 'SOS_NEIGHBOR', fedAt: '2026-12-03T18:40:00+09:00' },
          memo: { content: '오늘은 두 마리만 왔어요' },
        },
        {
          spotId: 13,
          alias: '밥자리13',
          isDeleted: true,
          isHiddenByAdmin: false,
          imageUrl: null,
          careLog: null,
          memo: null,
        },
      ],
    });
    // 그날 있었던 밥자리 id로만 기록 · 메모를 찾아요.
    expect(repository.findLogsBySpotsAndDate).toHaveBeenCalledWith(tx, [12, 13], '2026-12-03');
    expect(repository.findMemosBySpotsAndDate).toHaveBeenCalledWith(tx, [12, 13], '2026-12-03');
  });

  // ── KST 경계: DB 시각은 UTC라서 KST 날짜로 바꿔 판단해야 해요 ──
  it('KST 12-04 08:00(UTC 12-03 23:00)에 만든 밥자리는 12-03에 없다', async () => {
    const { service, repository } = setup();
    repository.findAllMySpots.mockResolvedValue([spot(1, '2026-12-03T23:00:00Z')]);

    const result = await service.getDayLogs(USER_ID, { date: '2026-12-03' });
    expect(result.spots).toEqual([]);

    const next = await service.getDayLogs(USER_ID, { date: '2026-12-04' });
    expect(next.spots.map((s) => s.spotId)).toEqual([1]);
  });

  it('KST 12-04 08:00(UTC 12-03 23:00)에 삭제한 밥자리는 12-03에는 있고 12-04에는 없다', async () => {
    const { service, repository } = setup();
    repository.findAllMySpots.mockResolvedValue([
      spot(1, '2026-12-01T03:00:00Z', '2026-12-03T23:00:00Z'),
    ]);

    const before = await service.getDayLogs(USER_ID, { date: '2026-12-03' });
    expect(before.spots.map((s) => s.spotId)).toEqual([1]);
    expect(before.spots[0]?.isDeleted).toBe(true);

    const after = await service.getDayLogs(USER_ID, { date: '2026-12-04' });
    expect(after.spots).toEqual([]);
  });

  it('미래 날짜는 지금 있는 밥자리를 기록 · 메모 없이 보여준다 (㊵)', async () => {
    const { service, repository } = setup();
    repository.findAllMySpots.mockResolvedValue([spot(1, '2026-12-01T03:00:00Z')]);

    await expect(service.getDayLogs(USER_ID, { date: '2026-12-25' })).resolves.toEqual({
      date: '2026-12-25',
      hasEverCreatedSpot: true,
      spots: [
        {
          spotId: 1,
          alias: '밥자리1',
          isDeleted: false,
          isHiddenByAdmin: false,
          imageUrl: null,
          careLog: null,
          memo: null,
        },
      ],
    });
  });

  it('밥자리마다 첫 사진만 서명하고, 사진이 없으면 imageUrl: null · 숨김은 그대로 알려준다', async () => {
    const { service, repository, imageUrl, transaction } = setup();
    repository.findAllMySpots.mockResolvedValue([
      spot(1, '2026-12-01T03:00:00Z'),
      spot(2, '2026-12-01T03:00:00Z', '2026-12-05T03:00:00Z'), // 그 뒤 삭제: 작성자라 사진도 보여요
      spot(3, '2026-12-01T03:00:00Z', null, true), // 운영자 숨김
    ]);
    // sortOrder 순으로 읽었다고 가정: 밥자리 1은 두 장, 3은 사진 없음
    repository.findImagesBySpots.mockResolvedValue([
      { spotId: 1, imageUrl: 'spots/1-a.webp' },
      { spotId: 2, imageUrl: 'spots/2-a.webp' },
      { spotId: 1, imageUrl: 'spots/1-b.webp' },
    ]);

    const result = await service.getDayLogs(USER_ID, { date: '2026-12-03' });

    expect(result.spots.map((s) => [s.spotId, s.imageUrl, s.isHiddenByAdmin])).toEqual([
      [1, 'signed:spots/1-a.webp', false],
      [2, 'signed:spots/2-a.webp', false],
      [3, null, true],
    ]);
    expect(imageUrl.sign).toHaveBeenCalledTimes(2);
    expect(repository.findImagesBySpots).toHaveBeenCalledWith(tx, [1, 2, 3]);
    // 서명은 트랜잭션이 끝난 뒤에 해요(트랜잭션 한 번만 열림).
    expect(transaction).toHaveBeenCalledTimes(1);
  });
});

describe('CareLogService.getCalendar (GET /care-logs/calendar)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  /** 밥자리 한 개. 시각은 UTC로 적어요(KST = +9시간). */
  function spotCreatedAt(id: number, createdAt: string, deletedAt: string | null = null) {
    return {
      id,
      alias: `밥자리${id}`,
      createdAt: new Date(createdAt),
      deletedAt: deletedAt === null ? null : new Date(deletedAt),
    };
  }

  it('범위: 첫 밥자리 생성 주의 월요일 ~ 이번 주 월요일 + 13일(다음 주 일요일)', async () => {
    freezeNow('2026-12-18T03:00:00Z'); // KST 2026-12-18(금) 12:00
    const { service, repository } = setup();
    repository.findAllMySpots.mockResolvedValue([
      spotCreatedAt(1, '2026-12-03T03:00:00Z'), // KST 12-03(목) → 그 주 월요일 11-30
      spotCreatedAt(2, '2026-12-10T03:00:00Z'),
    ]);

    const result = await service.getCalendar(USER_ID);
    expect(result.range).toEqual({ start: '2026-11-30', end: '2026-12-27' });
    // 삭제 포함 내 밥자리 전부의 id로, 범위 안 기록 날짜를 찾아요.
    expect(repository.findLogDatesBySpotsBetween).toHaveBeenCalledWith(
      tx,
      [1, 2],
      '2026-11-30',
      '2026-12-27',
    );
  });

  it('fedDates: 같은 날 여러 밥자리 기록은 한 번만, 날짜순 정렬', async () => {
    freezeNow('2026-12-18T03:00:00Z');
    const { service, repository } = setup();
    repository.findAllMySpots.mockResolvedValue([spotCreatedAt(1, '2026-12-03T03:00:00Z')]);
    repository.findLogDatesBySpotsBetween.mockResolvedValue([
      { careDate: '2026-12-10' },
      { careDate: '2026-12-03' },
      { careDate: '2026-12-10' }, // 같은 날 다른 밥자리
      { careDate: '2026-12-05' },
    ]);

    const result = await service.getCalendar(USER_ID);
    expect(result.fedDates).toEqual(['2026-12-03', '2026-12-05', '2026-12-10']);
  });

  it('밥자리를 한 번도 안 만들었으면 이번 주 월요일부터, fedDates: [] (기록 조회 안 함)', async () => {
    freezeNow('2026-12-18T03:00:00Z');
    const { service, repository } = setup();

    await expect(service.getCalendar(USER_ID)).resolves.toEqual({
      range: { start: '2026-12-14', end: '2026-12-27' },
      fedDates: [],
    });
    expect(repository.findLogDatesBySpotsBetween).not.toHaveBeenCalled();
  });

  // ── KST 경계: 서버 시계(UTC)가 아니라 KST로 주를 계산해야 해요 ──
  it('KST 월요일 00:30(UTC 일요일)에 만든 밥자리는 그 월요일부터 (전주 월요일 아님)', async () => {
    freezeNow('2026-12-18T03:00:00Z');
    const { service, repository } = setup();
    repository.findAllMySpots.mockResolvedValue([
      spotCreatedAt(1, '2026-12-13T15:30:00Z'), // KST 2026-12-14(월) 00:30, UTC로는 12-13(일)
    ]);

    const result = await service.getCalendar(USER_ID);
    expect(result.range.start).toBe('2026-12-14');
  });

  it('KST 일요일 23:30(UTC 일요일 14:30)에 만든 밥자리는 그 주 월요일부터', async () => {
    freezeNow('2026-12-18T03:00:00Z');
    const { service, repository } = setup();
    repository.findAllMySpots.mockResolvedValue([
      spotCreatedAt(1, '2026-12-13T14:30:00Z'), // KST 2026-12-13(일) 23:30
    ]);

    const result = await service.getCalendar(USER_ID);
    expect(result.range.start).toBe('2026-12-07');
  });

  it('지금이 KST 월요일 00:10(UTC 일요일)이면 끝은 이번 주(KST) 기준 다음 주 일요일', async () => {
    freezeNow('2026-12-20T15:10:00Z'); // KST 2026-12-21(월) 00:10, UTC로는 12-20(일)
    const { service } = setup();

    const result = await service.getCalendar(USER_ID);
    expect(result.range).toEqual({ start: '2026-12-21', end: '2027-01-03' });
  });

  it('달 · 해 넘김: 2026-12-31(목) 기준이면 끝은 2027-01-10', async () => {
    freezeNow('2026-12-31T03:00:00Z'); // KST 2026-12-31(목)
    const { service, repository } = setup();
    repository.findAllMySpots.mockResolvedValue([spotCreatedAt(1, '2026-12-01T03:00:00Z')]);

    const result = await service.getCalendar(USER_ID);
    expect(result.range).toEqual({ start: '2026-11-30', end: '2027-01-10' });
  });
});
