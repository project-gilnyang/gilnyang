// 👤 담당: A — 어드민 점검 설정(`A5`) 조회·저장을 "실제 서버처럼" 연결해서 시험 (DB만 가짜)
// 확인하는 것: 요청 본문 → 검증 파이프 → AdminAuthGuard → AdminMaintenanceController → Service → Repository → 오류 필터 응답이 정책 01 §7.3 대로 나오는지
//   - 로그인한 운영자(어드민 쿠키)만 쓸 수 있다(쿠키 없음 401)
//   - 조회: 행이 없으면 `isActive false` + 나머지 null, 저장 뒤에는 저장한 값이 `+09:00` 시각으로 나온다
//   - 저장: 시각은 시간대가 있어야 하고, 종료가 시작보다 앞서면 400, 한쪽만 있는 건 허용
//   - 안내 문구: 이모지 1개를 1자로 세어 100자까지, 공백만이면 null, 앞뒤 공백은 지워서 저장
//   - 마지막으로 저장한 운영자 id가 DB 쓰기에 함께 전달된다
// 쿠키 이름은 운영과 같게 접두사를 켜서(__Host-) 시험해요.

import 'reflect-metadata';

import { Global, Module, type INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory, RouterModule } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthModule } from '../../auth/auth.module.js';
import { TokenService } from '../../auth/token.service.js';
import { AllExceptionsFilter } from '../../common/filters/http-exception.filter.js';
import { createValidationPipe } from '../../common/pipes/validation.pipe.js';
import { PrismaService } from '../../database/prisma.service.js';
import { AdminMaintenanceModule } from './maintenance.module.js';

const ADMIN_ID = 7;
const ADMIN_COOKIE_NAME = '__Host-gn_admin_at';

// ── DB를 대신하는 가짜: maintenance_settings 한 줄(없을 수 있음)을 변수 하나로 흉내 내요 ──
interface Row {
  id: number;
  isActive: boolean;
  startAt: Date | null;
  endAt: Date | null;
  message: string | null;
  updatedByAdminId: number | null;
}
let stored: Row | null = null;

const upsert = vi.fn(
  async (input: {
    create: Omit<Row, 'updatedByAdminId'> & { updatedByAdminId: number };
    update: object;
  }) => {
    // 실제 upsert처럼: 행이 없으면 create 값으로, 있으면 update 값으로 덮어써요.
    stored = stored === null ? { ...input.create } : { ...stored, ...input.update };
    return stored;
  },
);

const fakePrisma = {
  db: {
    orm: {
      public: {
        Admin: {
          first: vi.fn(async (where: { id?: number }) =>
            where.id === ADMIN_ID ? { id: ADMIN_ID } : null,
          ),
        },
        User: { first: vi.fn(async () => null) },
        MaintenanceSetting: { first: vi.fn(async () => stored), upsert },
      },
    },
  },
};

@Global()
@Module({ providers: [{ provide: PrismaService, useValue: fakePrisma }], exports: [PrismaService] })
class FakePrismaModule {}

@Module({
  imports: [
    // 시험용 가짜 키·설정이에요(실제 키가 아니에요).
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: true,
      load: [
        () => ({
          JWT_USER_ACCESS_SECRET_KEY: 'a'.repeat(32),
          JWT_USER_REFRESH_SECRET_KEY: 'b'.repeat(32),
          JWT_ADMIN_ACCESS_SECRET_KEY: 'c'.repeat(32),
          JWT_USER_ACCESS_TTL_SECONDS: 1800,
          JWT_USER_REFRESH_TTL_SECONDS: 1209600,
          JWT_USER_REFRESH_MAX_LIFETIME_SECONDS: 7776000,
          JWT_ADMIN_ACCESS_TTL_SECONDS: 28800,
          AUTH_COOKIE_PREFIX_ENABLED: true,
        }),
      ],
    }),
    FakePrismaModule,
    AuthModule,
    AdminMaintenanceModule,
    RouterModule.register([{ path: 'api/admin/v1', children: [AdminMaintenanceModule] }]),
  ],
})
class TestRootModule {}

let app: INestApplication;
let baseUrl: string;
let adminCookie: string;

beforeAll(async () => {
  app = await NestFactory.create(TestRootModule, { logger: false });
  app.use(cookieParser());
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.listen(0);
  baseUrl = await app.getUrl();
  // 로그인 대신 어드민 토큰을 직접 만들어 쿠키로 붙여요(로그인 흐름은 admin/auth 시험이 확인해요).
  const token = await app.get(TokenService).generateAdminAccessToken(ADMIN_ID);
  adminCookie = `${ADMIN_COOKIE_NAME}=${token}`;
});

afterAll(async () => {
  await app.close();
});

beforeEach(() => {
  stored = null; // 시험마다 "행이 없는" 상태에서 시작해요.
  upsert.mockClear();
});

type Result = { status: number; body: Record<string, unknown> | null };

async function send(
  method: 'GET' | 'PUT',
  body?: unknown,
  cookie: string | null = adminCookie,
): Promise<Result> {
  const headers: Record<string, string> = {};
  if (cookie) headers.cookie = cookie;
  if (body !== undefined) headers['content-type'] = 'application/json';
  const response = await fetch(`${baseUrl}/api/admin/v1/maintenance`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: text ? (JSON.parse(text) as Record<string, unknown>) : null,
  };
}

const valid = {
  isActive: true,
  startAt: '2026-12-24T02:00:00+09:00',
  endAt: '2026-12-24T04:00:00+09:00',
  message: '서버 점검 중이에요.',
};

describe('A5 점검 설정 API — 접근 권한', () => {
  it('어드민 쿠키가 없으면 조회·저장 모두 401이다', async () => {
    expect((await send('GET', undefined, null)).status).toBe(401);
    expect((await send('PUT', valid, null)).status).toBe(401);
    expect(upsert).not.toHaveBeenCalled();
  });
});

describe('A5 점검 설정 API — 조회', () => {
  it('행이 없으면 오류 없이 "점검 아님"으로 내려간다', async () => {
    const result = await send('GET');
    expect(result.status).toBe(200);
    expect(result.body).toEqual({ isActive: false, startAt: null, endAt: null, message: null });
  });
});

describe('A5 점검 설정 API — 저장', () => {
  it('저장하면 값이 +09:00 시각으로 돌아오고, 이어지는 조회에도 같은 값이 나온다', async () => {
    const saved = await send('PUT', valid);
    expect(saved.status).toBe(200);
    expect(saved.body).toEqual(valid);
    expect((await send('GET')).body).toEqual(valid);
  });

  it('시각은 시간대가 반영된 같은 순간(UTC)으로 저장하고, 저장한 운영자 id를 함께 넘긴다', async () => {
    await send('PUT', valid);
    const [{ create }] = upsert.mock.calls[0] as unknown as [{ create: Row }];
    expect(create.id).toBe(1);
    expect(create.updatedByAdminId).toBe(ADMIN_ID);
    // 한국 시간 02:00 = UTC 전날 17:00
    expect(create.startAt?.toISOString()).toBe('2026-12-23T17:00:00.000Z');
    expect(create.endAt?.toISOString()).toBe('2026-12-23T19:00:00.000Z');
  });

  it('이미 행이 있으면 덮어쓴다(끄기)', async () => {
    await send('PUT', valid);
    const off = await send('PUT', { isActive: false, startAt: null, endAt: null, message: null });
    expect(off.status).toBe(200);
    expect(off.body).toEqual({ isActive: false, startAt: null, endAt: null, message: null });
  });

  it('시작·종료 한쪽만 있는 건 허용한다(시간 상자는 화면에서 숨겨져요)', async () => {
    const result = await send('PUT', { ...valid, endAt: null });
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ startAt: '2026-12-24T02:00:00+09:00', endAt: null });
  });

  it('종료가 시작보다 앞서면 400이고 저장하지 않는다', async () => {
    const result = await send('PUT', { ...valid, startAt: valid.endAt, endAt: valid.startAt });
    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({
      code: 'BAD_REQUEST',
      message: '종료 시각은 시작 시각보다 늦어야 해요.',
    });
    expect(upsert).not.toHaveBeenCalled();
  });

  it('시간대가 없는 시각은 400이다(서버가 UTC로 잘못 읽는 것을 막아요)', async () => {
    const result = await send('PUT', { ...valid, startAt: '2026-12-24T02:00:00' });
    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    expect(upsert).not.toHaveBeenCalled();
  });

  it('날짜가 아닌 문자열은 400이다', async () => {
    expect((await send('PUT', { ...valid, endAt: '내일 새벽' })).status).toBe(400);
  });
});

describe('A5 점검 설정 API — 안내 문구', () => {
  it('앞뒤 공백은 지우고 저장한다', async () => {
    const result = await send('PUT', { ...valid, message: '  점검 중이에요  ' });
    expect(result.body).toMatchObject({ message: '점검 중이에요' });
  });

  it('비었거나 공백만 있으면 null로 저장한다(기본 문구는 사용자 화면이 채워요)', async () => {
    expect((await send('PUT', { ...valid, message: '' })).body).toMatchObject({ message: null });
    expect((await send('PUT', { ...valid, message: '   ' })).body).toMatchObject({ message: null });
  });

  it('이모지 1개를 1자로 세어 100자까지 허용하고 101자는 400이다', async () => {
    const family = '👨‍👩‍👧‍👦'; // 눈에는 1자, 코드 포인트로는 7개
    expect((await send('PUT', { ...valid, message: family.repeat(100) })).status).toBe(200);
    const tooLong = await send('PUT', { ...valid, message: family.repeat(101) });
    expect(tooLong.status).toBe(400);
    expect(tooLong.body).toMatchObject({ code: 'VALIDATION_FAILED' });
  });
});

describe('A5 점검 설정 API — 요청 모양', () => {
  it('PUT은 네 필드를 모두 보내야 한다(message 빠짐 → 400)', async () => {
    const withoutMessage: Partial<typeof valid> = { ...valid };
    delete withoutMessage.message; // message 필드를 통째로 뺀 요청이에요.
    expect((await send('PUT', withoutMessage)).status).toBe(400);
  });

  it('isActive가 불리언이 아니거나 모르는 필드가 있으면 400이다', async () => {
    expect((await send('PUT', { ...valid, isActive: 'yes' })).status).toBe(400);
    expect((await send('PUT', { ...valid, extra: 1 })).status).toBe(400);
  });
});
