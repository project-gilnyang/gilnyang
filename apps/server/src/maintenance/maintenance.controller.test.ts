// 👤 담당: A — GET /api/v1/maintenance 를 "실제 서버처럼" 연결해서 시험
// 진짜: Nest 라우팅(/api/v1 앞부분) · 오류 필터 · MaintenanceController · MaintenanceService · MaintenanceRepository ·
//       MaintenanceGuard(전역으로 걸어서 점검 중 다른 API는 막히는 상황을 만들어요)
// 가짜: DB(PrismaService)
// 확인하는 것: 주소가 정확히 /api/v1/maintenance 인지 · 로그인 없이 응답하는지 · 점검 중에도 응답하는지(다른 API는 503)

import 'reflect-metadata';

import { Controller, Get, Module, type INestApplication } from '@nestjs/common';
import { APP_GUARD, NestFactory, RouterModule } from '@nestjs/core';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../database/prisma.service.js';
import { MaintenanceGuard } from '../common/guards/maintenance.guard.js';
import { AllExceptionsFilter } from '../common/filters/http-exception.filter.js';
import { MaintenanceController } from './maintenance.controller.js';
import { MaintenanceRepository } from './maintenance.repository.js';
import { MaintenanceService } from './maintenance.service.js';

// DB에서 읽은 점검 설정(가짜). 시험마다 바꿔요.
let setting: Record<string, unknown> | null = null;
const first = vi.fn(async (_where: unknown) => setting);
const fakePrisma = { db: { orm: { public: { MaintenanceSetting: { first } } } } };

// 점검 중이면 막혀야 하는 "다른 API" 흉내예요(점검 가드가 전역으로 걸려 있어요)
@Controller('probe')
class ProbeController {
  @Get()
  ping() {
    return { ok: true };
  }
}

@Module({
  controllers: [MaintenanceController, ProbeController],
  providers: [
    MaintenanceService,
    MaintenanceRepository,
    { provide: PrismaService, useValue: fakePrisma },
    { provide: APP_GUARD, useClass: MaintenanceGuard },
  ],
})
class MaintenanceTestModule {}

@Module({
  imports: [
    MaintenanceTestModule,
    RouterModule.register([{ path: 'api/v1', children: [MaintenanceTestModule] }]),
  ],
})
class TestRootModule {}

describe('GET /api/v1/maintenance', () => {
  let app: INestApplication;
  let baseUrl: string;

  beforeAll(async () => {
    app = await NestFactory.create(TestRootModule, { logger: false });
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.listen(0);
    baseUrl = await app.getUrl();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    setting = null;
    first.mockClear();
  });

  const get = (path: string) => fetch(`${baseUrl}${path}`);

  it('로그인(쿠키) 없이도 200으로 응답해요', async () => {
    const response = await get('/api/v1/maintenance');

    expect(response.status).toBe(200);
  });

  it('설정 행이 없으면 { isActive: false, 나머지 null }이에요', async () => {
    const response = await get('/api/v1/maintenance');

    expect(await response.json()).toEqual({
      isActive: false,
      startAt: null,
      endAt: null,
      message: null,
    });
  });

  it('점검 중이어도 200으로 응답하고 점검 정보를 내려요(점검 가드가 막지 않아요)', async () => {
    setting = {
      id: 1,
      isActive: true,
      startAt: new Date('2026-12-09T17:00:00Z'),
      endAt: new Date('2026-12-09T19:00:00Z'),
      message: '서버 점검 중이에요',
    };

    const response = await get('/api/v1/maintenance');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      isActive: true,
      startAt: '2026-12-10T02:00:00+09:00',
      endAt: '2026-12-10T04:00:00+09:00',
      message: '서버 점검 중이에요',
    });
  });

  it('같은 점검 중에 다른 API는 503 MAINTENANCE예요(비교용: 가드가 실제로 걸려 있어요)', async () => {
    setting = { id: 1, isActive: true, startAt: null, endAt: null, message: null };

    const response = await get('/api/v1/probe');

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ code: 'MAINTENANCE' });
  });

  it('주소가 /api/v1/maintenance/maintenance 처럼 겹치지 않아요', async () => {
    const response = await get('/api/v1/maintenance/maintenance');

    expect(response.status).toBe(404);
  });

  it('DB에서는 id가 1인 행 하나를 읽어요', async () => {
    await get('/api/v1/maintenance');

    expect(first).toHaveBeenCalledWith({ id: 1 });
  });
});
