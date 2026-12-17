// ══════════════════════════════════════════════════════════════
// 👤 담당: D — CareLogService 단위 테스트
// 📍 이 파일: apps/server/src/care-logs/care-logs.service.test.ts
// 🔨 상태: removeTodayBySpot 단위 테스트 (2026-12-17) — 정책 04 §9.1 기준.
// ══════════════════════════════════════════════════════════════
//
// DB 없이 서비스의 "판단"만 시험해요.
// 리포지토리는 가짜(vi.fn)로 바꿔 끼우고, "지운 개수"를 원하는 값으로 정해 둬요.
// 그러면 서비스가 ① 어떤 날짜·밥자리로 지우라고 했는지 ② 결과를 어떻게 해석했는지만 보면 돼요.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CareLogsRepository } from './care-logs.repository.js';
import { CareLogService } from './care-logs.service.js';

// 서비스가 받는 tx 타입을 그대로 꺼내 써요. 테스트에서는 DB에 닿지 않으니 빈 객체면 충분해요.
type Tx = Parameters<CareLogService['removeTodayBySpot']>[0];
const tx = {} as Tx;
const SPOT_ID = 12;

/** 지운 개수를 정해 둔 가짜 리포지토리와, 그걸 넣은 서비스를 만들어요. */
function setup({ logCount, memoCount }: { logCount: number; memoCount: number }) {
  const repository = {
    deleteLogBySpotAndDate: vi.fn().mockResolvedValue(logCount),
    deleteMemoBySpotAndDate: vi.fn().mockResolvedValue(memoCount),
  };
  // NestJS 주입 대신 생성자에 직접 넣어요. 필요한 함수 2개만 있는 가짜라 타입을 맞춰 줘요.
  const service = new CareLogService(repository as unknown as CareLogsRepository);
  return { service, repository };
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
