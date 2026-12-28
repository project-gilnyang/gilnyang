// 👤 담당: A — 어드민 사용자 관리(`A3`) 목록·상세·정지·해제를 "실제 서버처럼" 연결해서 시험 (DB·다른 담당 서비스만 가짜)
// 확인하는 것: 요청 → 검증 파이프 → AdminAuthGuard → AdminUsersController → AdminUsersService → 오류 필터 응답이 정책 01 §7.2 대로 나오는지
//   - 로그인한 운영자(어드민 쿠키)만 쓸 수 있다(쿠키 없음 401)
//   - 목록: 역할·상태 필터, 닉네임 검색(앞뒤 공백 제거), 페이지가 repository에 그대로 전달되고, 잘못된 값은 400
//   - 목록·상세: 시각은 KST(+09:00), 탈퇴한 사용자는 개인정보 칸이 null, 승급 행·초대 코드·재가입 가능일 계산
//   - 상세: 없는 사용자·숫자가 아닌 id는 404
//   - 정지: 한 트랜잭션에서 상태 변경 → 요청 SOS 마감 → 수락 SOS 재오픈 순서로 같은 tx로 부르고, 앞 단계가 실패하면 뒤를 부르지 않는다(204)
//   - 해제: 상태만 되돌리고 SOS는 건드리지 않는다(204)
// repository의 실제 DB 쿼리(필터·검색·개수)는 이 시험이 아니라 로컬 임시 DB 시험으로 확인해요(users.repository.itest.test.ts).
// 쿠키 이름은 운영과 같게 접두사를 켜서(__Host-) 시험해요.

import 'reflect-metadata';

import { ConflictException, Global, Module, type INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory, RouterModule } from '@nestjs/core';
import { ERROR_CODE } from '@gilnyang/shared';
import cookieParser from 'cookie-parser';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthModule } from '../../auth/auth.module.js';
import { TokenService } from '../../auth/token.service.js';
import { AllExceptionsFilter } from '../../common/filters/http-exception.filter.js';
import { createValidationPipe } from '../../common/pipes/validation.pipe.js';
import { PrismaService } from '../../database/prisma.service.js';
import { SosService } from '../../feeding-sos/feeding-sos.service.js';
import { UsersService } from '../../users/users.service.js';
import { AdminUsersController } from './users.controller.js';
import { AdminUsersRepository } from './users.repository.js';
import { AdminUsersService } from './users.service.js';

const ADMIN_ID = 7;
const ADMIN_COOKIE_NAME = '__Host-gn_admin_at';

// ── 가짜들 ────────────────────────────────────────────────────────────────
const TX = { name: 'fake-tx' }; // 트랜잭션 안에서 넘어가는 tx를 흉내 낸 값(같은 객체인지 비교해요)

const repository = { list: vi.fn(), findDetail: vi.fn() };
const usersService = { suspend: vi.fn(), unsuspend: vi.fn() };
const sosService = { closeActiveByRequester: vi.fn(), reopenByAcceptor: vi.fn() };

// db.transaction(콜백)은 콜백을 가짜 tx로 실행하고, 콜백이 던지면 그대로 던져요(롤백 흉내).
const transaction = vi.fn(async (callback: (tx: unknown) => Promise<unknown>) => callback(TX));

const fakePrisma = {
  db: {
    transaction,
    orm: {
      public: {
        Admin: {
          first: vi.fn(async (where: { id?: number }) =>
            where.id === ADMIN_ID ? { id: ADMIN_ID } : null,
          ),
        },
        User: { first: vi.fn(async () => null) },
      },
    },
  },
};

@Global()
@Module({ providers: [{ provide: PrismaService, useValue: fakePrisma }], exports: [PrismaService] })
class FakePrismaModule {}

// 실제 AdminUsersModule 대신, 같은 컨트롤러·서비스에 가짜 repository·서비스를 끼운 모듈이에요.
@Module({
  controllers: [AdminUsersController],
  providers: [
    AdminUsersService,
    { provide: AdminUsersRepository, useValue: repository },
    { provide: UsersService, useValue: usersService },
    { provide: SosService, useValue: sosService },
  ],
})
class TestAdminUsersModule {}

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
    TestAdminUsersModule,
    RouterModule.register([{ path: 'api/admin/v1', children: [TestAdminUsersModule] }]),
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
  vi.clearAllMocks();
  repository.list.mockResolvedValue({ items: [], totalCount: 0 });
  repository.findDetail.mockResolvedValue(null);
  usersService.suspend.mockResolvedValue(undefined);
  usersService.unsuspend.mockResolvedValue(undefined);
  sosService.closeActiveByRequester.mockResolvedValue(undefined);
  sosService.reopenByAcceptor.mockResolvedValue(undefined);
});

type Result = { status: number; body: Record<string, unknown> | null };

async function send(
  method: 'GET' | 'POST',
  path: string,
  cookie: string | null = adminCookie,
): Promise<Result> {
  const headers: Record<string, string> = {};
  if (cookie) headers.cookie = cookie;
  const response = await fetch(`${baseUrl}/api/admin/v1/users${path}`, { method, headers });
  const text = await response.text();
  return {
    status: response.status,
    body: text ? (JSON.parse(text) as Record<string, unknown>) : null,
  };
}

// 시험에 쓰는 시각: UTC 기준 값이 서울(+09:00)에서는 다음 날 아침이 되도록 골랐어요.
const UTC_NIGHT = new Date('2026-11-21T15:30:00Z'); // → 2026-11-22T00:30:00+09:00
const UTC_NIGHT_KST = '2026-11-22T00:30:00+09:00';

describe('로그인한 운영자만 쓸 수 있어요', () => {
  it.each([
    ['GET', ''],
    ['GET', '/5'],
    ['POST', '/5/suspend'],
    ['POST', '/5/unsuspend'],
  ] as const)('쿠키 없이 %s /users%s → 401', async (method, path) => {
    const result = await send(method, path, null);
    expect(result.status).toBe(401);
    expect(repository.list).not.toHaveBeenCalled();
    expect(transaction).not.toHaveBeenCalled();
  });
});

describe('GET /users — 목록', () => {
  it('아무것도 안 보내면 전체·1페이지로 조회해요', async () => {
    const result = await send('GET', '');
    expect(result).toEqual({ status: 200, body: { items: [], totalCount: 0 } });
    expect(repository.list).toHaveBeenCalledWith({
      role: undefined,
      status: undefined,
      q: undefined,
      page: 1,
    });
  });

  it('역할·상태·검색어·페이지를 그대로 전달하고, 검색어 앞뒤 공백은 지워요', async () => {
    await send('GET', '?role=GUARDIAN_BUTLER&status=ACTIVE&q=%20%ED%8F%AC%EA%B7%BC%20&page=3');
    expect(repository.list).toHaveBeenCalledWith({
      role: 'GUARDIAN_BUTLER',
      status: 'ACTIVE',
      q: '포근',
      page: 3,
    });
  });

  it('공백뿐인 검색어는 검색하지 않아요', async () => {
    await send('GET', '?q=%20%20');
    expect(repository.list).toHaveBeenCalledWith(expect.objectContaining({ q: undefined }));
  });

  it.each([
    ['허용하지 않는 역할', '?role=ADMIN'],
    ['허용하지 않는 상태', '?status=DELETED'],
    ['페이지 0', '?page=0'],
    ['페이지 음수', '?page=-1'],
    ['숫자가 아닌 페이지', '?page=abc'],
    ['소수 페이지', '?page=1.5'],
    ['안전 정수를 넘는 페이지', '?page=9007199254740993'],
    ['41자 검색어', `?q=${'a'.repeat(41)}`],
  ])('%s → 400 이고 DB를 읽지 않아요', async (_name, query) => {
    const result = await send('GET', query);
    expect(result.status).toBe(400);
    expect(repository.list).not.toHaveBeenCalled();
  });

  it('행을 화면 모양으로 바꿔요(KST 시각, 개수), 탈퇴한 사용자는 개인정보 칸이 null이에요', async () => {
    repository.list.mockResolvedValue({
      totalCount: 2,
      items: [
        {
          id: 12,
          nickname: '졸린고등어',
          provider: 'kakao',
          role: 'GUARDIAN_BUTLER',
          status: 'ACTIVE',
          createdAt: UTC_NIGHT,
          cats: 12,
          feedingSpots: 3,
        },
        {
          // 탈퇴 처리가 아직 정리되지 않아 값이 남아 있어도 내보내지 않아요.
          id: 9,
          nickname: '남은닉네임',
          provider: 'naver',
          role: 'BUTLER',
          status: 'WITHDRAWN',
          createdAt: UTC_NIGHT,
          cats: 6,
          feedingSpots: 0,
        },
      ],
    });

    const result = await send('GET', '');
    expect(result.status).toBe(200);
    expect(result.body).toEqual({
      totalCount: 2,
      items: [
        {
          id: 12,
          nickname: '졸린고등어',
          provider: 'kakao',
          role: 'GUARDIAN_BUTLER',
          status: 'ACTIVE',
          createdAt: UTC_NIGHT_KST,
          catCount: 12,
          spotCount: 3,
        },
        {
          id: 9,
          nickname: null,
          provider: null,
          role: null,
          status: 'WITHDRAWN',
          createdAt: UTC_NIGHT_KST,
          catCount: 6,
          spotCount: 0,
        },
      ],
    });
  });
});

describe('GET /users/:userId — 상세', () => {
  const baseUser = {
    id: 12,
    status: 'ACTIVE',
    nickname: '졸린고등어',
    provider: 'kakao',
    role: 'GUARDIAN_BUTLER',
    createdAt: UTC_NIGHT,
    promotedAt: new Date('2026-10-04T16:00:00Z'), // → 2026-10-05T01:00:00+09:00
    promotionType: 'INVITE_CODE',
    inviteCodeIssuedCount: 3,
    suspendedAt: null,
    withdrawnAt: null,
  };

  it('수호집사: 승급일·방식, 활동 동네 이름, 초대 코드 목록을 줘요(코드를 쓴 사람은 없어요)', async () => {
    repository.findDetail.mockResolvedValue({
      user: baseUser,
      catCount: 12,
      spotCount: 3,
      application: null,
      neighborhoods: [{ regionName: '성수1가1동' }, { regionName: '성수2가3동' }],
      inviteCodes: [
        {
          code: 'GN-4T9H-2WQA',
          status: 'USED',
          createdAt: new Date('2026-10-05T15:30:00Z'),
          usedAt: new Date('2026-10-11T15:30:00Z'),
        },
        { code: 'GN-7K2Q-4M9X', status: 'UNUSED', createdAt: UTC_NIGHT, usedAt: null },
      ],
    });

    const result = await send('GET', '/12');
    expect(repository.findDetail).toHaveBeenCalledWith(12);
    expect(result.status).toBe(200);
    expect(result.body).toEqual({
      id: 12,
      status: 'ACTIVE',
      nickname: '졸린고등어',
      provider: 'kakao',
      role: 'GUARDIAN_BUTLER',
      createdAt: UTC_NIGHT_KST,
      promotion: {
        kind: 'PROMOTED',
        date: '2026-10-05T01:00:00+09:00',
        type: 'INVITE_CODE',
        applicationId: null,
      },
      neighborhoods: ['성수1가1동', '성수2가3동'],
      catCount: 12,
      spotCount: 3,
      inviteCodes: {
        issuedCount: 3,
        codes: [
          {
            code: 'GN-4T9H-2WQA',
            status: 'USED',
            issuedAt: '2026-10-06T00:30:00+09:00',
            usedAt: '2026-10-12T00:30:00+09:00',
          },
          { code: 'GN-7K2Q-4M9X', status: 'UNUSED', issuedAt: UTC_NIGHT_KST, usedAt: null },
        ],
      },
      suspendedAt: null,
      withdrawnAt: null,
      rejoinAvailableAt: null,
    });
  });

  it.each([
    ['신청 없음', null, { kind: 'NONE', date: null, type: null, applicationId: null }],
    [
      '심사 중(신청일과 신청서 id)',
      { id: 41, status: 'PENDING', createdAt: UTC_NIGHT, reviewedAt: null },
      { kind: 'PENDING', date: UTC_NIGHT_KST, type: null, applicationId: 41 },
    ],
    [
      '반려(반려일)',
      {
        id: 40,
        status: 'REJECTED',
        createdAt: new Date('2026-11-01T00:00:00Z'),
        reviewedAt: new Date('2026-11-04T15:00:00Z'),
      },
      { kind: 'REJECTED', date: '2026-11-05T00:00:00+09:00', type: null, applicationId: null },
    ],
  ])('집사의 승급 행: %s', async (_name, application, expected) => {
    repository.findDetail.mockResolvedValue({
      user: { ...baseUser, role: 'BUTLER', promotedAt: null, promotionType: null },
      catCount: 0,
      spotCount: 0,
      application,
      neighborhoods: [],
      inviteCodes: [],
    });

    const result = await send('GET', '/12');
    expect(result.status).toBe(200);
    expect(result.body?.promotion).toEqual(expected);
    expect(result.body?.inviteCodes).toBeNull(); // 초대 코드는 수호집사만
  });

  it('정지한 사용자는 정지일시를 줘요', async () => {
    repository.findDetail.mockResolvedValue({
      user: { ...baseUser, status: 'SUSPENDED', suspendedAt: UTC_NIGHT },
      catCount: 1,
      spotCount: 0,
      application: null,
      neighborhoods: [],
      inviteCodes: [],
    });

    const result = await send('GET', '/12');
    expect(result.body).toMatchObject({ status: 'SUSPENDED', suspendedAt: UTC_NIGHT_KST });
  });

  it('탈퇴한 사용자: 개인정보·승급·동네·초대 코드는 비우고, 탈퇴일과 재가입 가능일(+14일)을 줘요', async () => {
    repository.findDetail.mockResolvedValue({
      user: {
        ...baseUser,
        id: 9,
        status: 'WITHDRAWN',
        nickname: '남은닉네임',
        provider: 'naver',
        withdrawnAt: new Date('2026-11-25T00:12:00Z'), // → 2026-11-25T09:12:00+09:00
      },
      catCount: 6,
      spotCount: 0,
      application: null,
      neighborhoods: [{ regionName: '지워져야하는동' }],
      inviteCodes: [],
    });

    const result = await send('GET', '/9');
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({
      id: 9,
      status: 'WITHDRAWN',
      nickname: null,
      provider: null,
      role: null,
      promotion: null,
      inviteCodes: null,
      catCount: 6,
      spotCount: 0,
      withdrawnAt: '2026-11-25T09:12:00+09:00',
      rejoinAvailableAt: '2026-12-09T09:12:00+09:00',
    });
  });

  it('없는 사용자는 404예요', async () => {
    repository.findDetail.mockResolvedValue(null);
    const result = await send('GET', '/404');
    expect(result.status).toBe(404);
  });

  it.each(['abc', '0', '-1', '1.5', '99999999999'])(
    '숫자가 아니거나 범위를 벗어난 id(%s)는 DB를 읽지 않고 404예요',
    async (id) => {
      const result = await send('GET', `/${id}`);
      expect(result.status).toBe(404);
      expect(repository.findDetail).not.toHaveBeenCalled();
    },
  );
});

describe('POST /users/:userId/suspend — 정지', () => {
  it('한 트랜잭션에서 상태 변경 → 요청 SOS 마감 → 수락 SOS 재오픈 순서로 같은 tx를 넘겨요(204)', async () => {
    const order: string[] = [];
    usersService.suspend.mockImplementation(async () => void order.push('suspend'));
    sosService.closeActiveByRequester.mockImplementation(async () => void order.push('close'));
    sosService.reopenByAcceptor.mockImplementation(async () => void order.push('reopen'));

    const result = await send('POST', '/5/suspend');

    expect(result).toEqual({ status: 204, body: null });
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(order).toEqual(['suspend', 'close', 'reopen']);
    expect(usersService.suspend).toHaveBeenCalledWith(TX, 5);
    expect(sosService.closeActiveByRequester).toHaveBeenCalledWith(TX, 5, 'ADMIN_ACTION');
    expect(sosService.reopenByAcceptor).toHaveBeenCalledWith(TX, 5);
  });

  it('이미 탈퇴한 계정이면 409 ALREADY_WITHDRAWN이고 SOS는 건드리지 않아요', async () => {
    usersService.suspend.mockRejectedValue(
      new ConflictException({
        code: ERROR_CODE.ALREADY_WITHDRAWN,
        message: '이미 탈퇴한 계정이에요.',
      }),
    );

    const result = await send('POST', '/5/suspend');
    expect(result.status).toBe(409);
    expect(result.body).toMatchObject({ code: ERROR_CODE.ALREADY_WITHDRAWN });
    expect(sosService.closeActiveByRequester).not.toHaveBeenCalled();
    expect(sosService.reopenByAcceptor).not.toHaveBeenCalled();
  });

  it('SOS 마감이 실패하면 오류를 그대로 내보내고 재오픈은 하지 않아요(트랜잭션이 롤백돼요)', async () => {
    sosService.closeActiveByRequester.mockRejectedValue(new Error('DB 오류'));

    const result = await send('POST', '/5/suspend');
    expect(result.status).toBe(500);
    expect(sosService.reopenByAcceptor).not.toHaveBeenCalled();
  });

  it('없는 사용자의 404를 그대로 내보내요', async () => {
    const { NotFoundException } = await import('@nestjs/common');
    usersService.suspend.mockRejectedValue(new NotFoundException('사용자 정보를 찾을 수 없어요.'));

    const result = await send('POST', '/5/suspend');
    expect(result.status).toBe(404);
    expect(sosService.closeActiveByRequester).not.toHaveBeenCalled();
  });

  it.each(['abc', '0', '-1'])('잘못된 id(%s)는 트랜잭션을 열지 않고 404예요', async (id) => {
    const result = await send('POST', `/${id}/suspend`);
    expect(result.status).toBe(404);
    expect(transaction).not.toHaveBeenCalled();
  });
});

describe('POST /users/:userId/unsuspend — 정지 해제', () => {
  it('상태만 되돌리고 SOS는 건드리지 않아요(204)', async () => {
    const result = await send('POST', '/5/unsuspend');

    expect(result).toEqual({ status: 204, body: null });
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(usersService.unsuspend).toHaveBeenCalledWith(TX, 5);
    expect(sosService.closeActiveByRequester).not.toHaveBeenCalled();
    expect(sosService.reopenByAcceptor).not.toHaveBeenCalled();
  });

  it('이미 탈퇴한 계정이면 409예요', async () => {
    usersService.unsuspend.mockRejectedValue(
      new ConflictException({
        code: ERROR_CODE.ALREADY_WITHDRAWN,
        message: '이미 탈퇴한 계정이에요.',
      }),
    );

    const result = await send('POST', '/5/unsuspend');
    expect(result.status).toBe(409);
    expect(result.body).toMatchObject({ code: ERROR_CODE.ALREADY_WITHDRAWN });
  });
});
