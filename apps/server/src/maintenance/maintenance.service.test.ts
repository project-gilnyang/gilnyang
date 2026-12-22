// 👤 담당: A — MaintenanceService(점검 여부 조회) 시험
// 진짜: MaintenanceService / 가짜: MaintenanceRepository(DB)
// 확인하는 것: 행이 없을 때의 기본 응답 · 점검 중 응답 · 시각을 한국 시간(+09:00) 문자열로 바꾸기 · 시각이 비었을 때 null

import { describe, expect, it, vi } from 'vitest';
import type { MaintenanceRepository } from './maintenance.repository.js';
import { MaintenanceService } from './maintenance.service.js';

type Setting = Awaited<ReturnType<MaintenanceRepository['findSetting']>>;

// DB에서 읽은 행처럼 보이는 가짜 값이에요(필요한 컬럼만 채워요)
const row = (overrides: Record<string, unknown> = {}) =>
  ({
    id: 1,
    isActive: true,
    startAt: null,
    endAt: null,
    message: null,
    updatedByAdminId: null,
    updatedAt: new Date('2026-12-01T00:00:00Z'),
    ...overrides,
  }) as unknown as Setting;

function setup(found: Setting) {
  const findSetting = vi.fn(async () => found);
  const service = new MaintenanceService({ findSetting } as unknown as MaintenanceRepository);
  return { service, findSetting };
}

describe('MaintenanceService.getMaintenance', () => {
  it('설정 행이 아직 없으면 오류 없이 "점검 중 아님"을 돌려줘요', async () => {
    const { service } = setup(null);

    await expect(service.getMaintenance()).resolves.toEqual({
      isActive: false,
      startAt: null,
      endAt: null,
      message: null,
    });
  });

  it('점검 중이고 시각·문구가 있으면 시각은 한국 시간(+09:00) 문자열로 바꿔요', async () => {
    const { service } = setup(
      row({
        isActive: true,
        // UTC 2026-12-09 17:00 = 한국 2026-12-10 02:00
        startAt: new Date('2026-12-09T17:00:00Z'),
        endAt: new Date('2026-12-09T19:00:00Z'),
        message: '서버 점검 중이에요',
      }),
    );

    await expect(service.getMaintenance()).resolves.toEqual({
      isActive: true,
      startAt: '2026-12-10T02:00:00+09:00',
      endAt: '2026-12-10T04:00:00+09:00',
      message: '서버 점검 중이에요',
    });
  });

  it('시각이 비어 있으면 "Invalid Date" 같은 문자열이 아니라 null이에요', async () => {
    const { service } = setup(row({ isActive: true, startAt: null, endAt: null }));

    const result = await service.getMaintenance();

    expect(result.startAt).toBeNull();
    expect(result.endAt).toBeNull();
  });

  it('시작만 있거나 종료만 있어도 있는 쪽만 변환하고 없는 쪽은 null이에요', async () => {
    const onlyStart = await setup(
      row({ startAt: new Date('2026-12-09T17:00:00Z') }),
    ).service.getMaintenance();
    const onlyEnd = await setup(
      row({ endAt: new Date('2026-12-09T19:00:00Z') }),
    ).service.getMaintenance();

    expect(onlyStart).toMatchObject({ startAt: '2026-12-10T02:00:00+09:00', endAt: null });
    expect(onlyEnd).toMatchObject({ startAt: null, endAt: '2026-12-10T04:00:00+09:00' });
  });

  it('점검이 꺼져 있으면(isActive=false) 저장된 시각·문구가 있어도 그대로 내려요(켜짐 여부는 프론트가 isActive로 봐요)', async () => {
    const { service } = setup(
      row({
        isActive: false,
        startAt: new Date('2026-12-09T17:00:00Z'),
        endAt: new Date('2026-12-09T19:00:00Z'),
        message: '지난 점검 안내',
      }),
    );

    await expect(service.getMaintenance()).resolves.toMatchObject({
      isActive: false,
      startAt: '2026-12-10T02:00:00+09:00',
      message: '지난 점검 안내',
    });
  });

  it('문구가 비어 있으면 null 그대로 내려요(기본 문구는 프론트가 채워요)', async () => {
    const { service } = setup(row({ message: null }));

    await expect(service.getMaintenance()).resolves.toMatchObject({ message: null });
  });

  it('응답에 DTO에 없는 값(수정한 운영자 id·수정 시각)은 담지 않아요', async () => {
    const { service } = setup(row({ updatedByAdminId: 7 }));

    const result = await service.getMaintenance();

    expect(Object.keys(result).sort()).toEqual(['endAt', 'isActive', 'message', 'startAt']);
  });

  it('repository를 한 번만 불러요', async () => {
    const { service, findSetting } = setup(null);

    await service.getMaintenance();

    expect(findSetting).toHaveBeenCalledTimes(1);
  });
});
