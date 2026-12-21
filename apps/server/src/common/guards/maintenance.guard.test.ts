// 👤 담당: A — MaintenanceGuard 시험 (DB는 MaintenanceSetting.first만 가짜)

import { type ExecutionContext, ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../database/prisma.service.js';
import { MaintenanceGuard } from './maintenance.guard.js';

function createGuard(setting: unknown) {
  const first = vi.fn().mockResolvedValue(setting);
  const prisma = {
    db: { orm: { public: { MaintenanceSetting: { first } } } },
  } as unknown as PrismaService;
  return { guard: new MaintenanceGuard(prisma), first };
}

function createContext(method: string, path: string) {
  return {
    switchToHttp: () => ({ getRequest: () => ({ method, path }) }),
  } as unknown as ExecutionContext;
}

// 2026-12-10 02:00~04:00 (한국 시간)
const ACTIVE = {
  id: 1,
  isActive: true,
  startAt: new Date('2026-12-09T17:00:00.000Z'),
  endAt: new Date('2026-12-09T19:00:00.000Z'),
  message: '새벽 점검이에요.',
};

describe('MaintenanceGuard', () => {
  it('점검 중이 아니면 통과해요', async () => {
    const { guard } = createGuard({ ...ACTIVE, isActive: false });

    await expect(guard.canActivate(createContext('GET', '/api/v1/cats'))).resolves.toBe(true);
  });

  it('점검 설정 행이 없어도 통과해요', async () => {
    const { guard } = createGuard(null);

    await expect(guard.canActivate(createContext('GET', '/api/v1/cats'))).resolves.toBe(true);
  });

  it('점검 중이면 503 MAINTENANCE와 한국 시간(+09:00) 시각·문구를 내요', async () => {
    const { guard, first } = createGuard(ACTIVE);

    const error = await guard
      .canActivate(createContext('GET', '/api/v1/cats'))
      .catch((e: unknown) => e);

    expect(first).toHaveBeenCalledWith({ id: 1 });
    expect(error).toBeInstanceOf(ServiceUnavailableException);
    expect((error as ServiceUnavailableException).getResponse()).toEqual({
      code: 'MAINTENANCE',
      startAt: '2026-12-10T02:00:00+09:00',
      endAt: '2026-12-10T04:00:00+09:00',
      message: '새벽 점검이에요.',
    });
  });

  it('시각·문구가 비어 있으면 null로 내요', async () => {
    const { guard } = createGuard({ ...ACTIVE, startAt: null, endAt: null, message: null });

    const error = await guard
      .canActivate(createContext('POST', '/api/v1/cats'))
      .catch((e: unknown) => e);

    expect((error as ServiceUnavailableException).getResponse()).toEqual({
      code: 'MAINTENANCE',
      startAt: null,
      endAt: null,
      message: null,
    });
  });

  it('점검 중에도 GET /api/v1/maintenance는 DB를 읽지 않고 통과해요', async () => {
    const { guard, first } = createGuard(ACTIVE);

    await expect(guard.canActivate(createContext('GET', '/api/v1/maintenance'))).resolves.toBe(
      true,
    );
    await expect(guard.canActivate(createContext('GET', '/api/v1/maintenance/'))).resolves.toBe(
      true,
    );
    expect(first).not.toHaveBeenCalled();
  });

  it('GET이 아닌 /api/v1/maintenance나 비슷한 다른 주소는 막아요', async () => {
    const { guard } = createGuard(ACTIVE);

    await expect(guard.canActivate(createContext('POST', '/api/v1/maintenance'))).rejects.toThrow(
      ServiceUnavailableException,
    );
    await expect(
      guard.canActivate(createContext('GET', '/api/v1/maintenance/extra')),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('점검 중에도 어드민 API 전체는 DB를 읽지 않고 통과해요', async () => {
    const { guard, first } = createGuard(ACTIVE);

    await expect(
      guard.canActivate(createContext('PUT', '/api/admin/v1/maintenance')),
    ).resolves.toBe(true);
    await expect(guard.canActivate(createContext('GET', '/api/admin/v1/users'))).resolves.toBe(
      true,
    );
    expect(first).not.toHaveBeenCalled();
  });

  it('주소가 어드민 앞부분과 비슷할 뿐이면 막아요', async () => {
    const { guard } = createGuard(ACTIVE);

    await expect(guard.canActivate(createContext('GET', '/api/admin/v1x/users'))).rejects.toThrow(
      ServiceUnavailableException,
    );
  });
});
