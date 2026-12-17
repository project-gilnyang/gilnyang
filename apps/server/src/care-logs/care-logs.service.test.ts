// ══════════════════════════════════════════════════════════════
// 👤 담당: D — CareLogService 단위 테스트
// 📍 이 파일: apps/server/src/care-logs/care-logs.service.test.ts
// 🔨 상태: 스텁 동작 확인용 첫 테스트 (2026-12-16) — 실제 구현(12/18) 때 정책 04 §9.1 기준으로 바꿔요.
// ══════════════════════════════════════════════════════════════

import { describe, expect, it } from 'vitest';

import { CareLogService } from './care-logs.service.js';

// describe: 테스트 묶음 이름 / it: 테스트 하나 / expect: "이 값이 이래야 한다"
describe('CareLogService.removeTodayBySpot', () => {
  it('스텁: 지운 기록이 없다고 돌려준다', async () => {
    // NestJS 주입 없이 new로 직접 만들어도 돼요(생성자에 받는 것이 없어서).
    const service = new CareLogService();

    // tx는 아직 임시 타입(unknown)이라 빈 객체를 넘겨요.
    const result = await service.removeTodayBySpot({}, 12);

    // toEqual: 객체의 내용이 같은지 비교해요.
    expect(result).toEqual({ removedLog: false });
  });
});
