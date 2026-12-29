// 👤 담당: A — 회원 탈퇴(DELETE /users/me)를 "실제 서버처럼" 연결해서 시험 (DB·S3·다른 담당 함수만 가짜)
// 확인하는 것: 요청 → 점검·로그인·정지 가드 → WithdrawalController → WithdrawalService → 오류 필터 응답이 정책 01 §6.7 대로 나오는지
//   - 로그인한 사용자만(쿠키 없음 401), 정지 사용자는 403
//   - 순서: users 익명화 → 재가입 차단 해시 → B → C → D → E → C 동네 → D 승급 신청 → 알림·푸시 구독 삭제(마지막)
//   - 재가입 차단 해시 = SHA-256(provider:socialId + salt), 14일 뒤 만료
//   - 성공하면 204 + 쿠키 2개 삭제, 실패(롤백)면 쿠키는 그대로
//   - 프로필 사진은 커밋 뒤에만 S3에서 지우고(현재 사진 1개 + 폴더 정리), 폴더 정리가 실패해도 탈퇴는 성공
// 쿠키 이름은 운영과 같게 접두사를 켜서(__Host-) 시험해요.

import 'reflect-metadata';

import { Global, Module, type INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory, RouterModule } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthModule } from '../auth/auth.module.js';
import { createRejoinBlockHash } from '../auth/rejoin-block-hash.js';
import { TokenService } from '../auth/token.service.js';
import { CareService } from '../cats/care.service.js';
import { AllExceptionsFilter } from '../common/filters/http-exception.filter.js';
import { createValidationPipe } from '../common/pipes/validation.pipe.js';
import { enableAfterCommit } from '../common/transaction/after-commit.js';
import { PrismaService } from '../database/prisma.service.js';
import { SosService } from '../feeding-sos/feeding-sos.service.js';
import { SpotService } from '../feeding-spots/feeding-spots.service.js';
import { GuardianApplicationService } from '../guardian/guardian.service.js';
import { NeighborhoodService } from '../neighborhoods/neighborhoods.service.js';
import { NoticeService } from '../notices/notices.service.js';
import { S3StorageService } from '../uploads/s3-storage.service.js';
import { WithdrawalController } from './withdrawal.controller.js';
import { WithdrawalRepository } from './withdrawal.repository.js';
import { WithdrawalService } from './withdrawal.service.js';

const USER_ID = 42;
const SUSPENDED_ID = 43;
const COOKIE_NAME = '__Host-gn_at';
const SALT = 'test-salt-test-salt-1234';
const PROFILE_KEY = `private/profile/${USER_ID}/11111111-1111-4111-8111-111111111111.webp`;
const PROFILE_PREFIX = `private/profile/${USER_ID}/`;

// ── 가짜들 ────────────────────────────────────────────────────────────────
// 호출 순서를 기록해서 정책 순서와 비교해요.
const calls: string[] = [];
const track = (name: string, value: unknown = undefined) =>
  vi.fn(async () => {
    calls.push(name);
    return value;
  });

const repository = {
  lockUser: vi.fn(),
  anonymize: vi.fn(),
  saveRejoinBlock: vi.fn(),
  removeNotifications: vi.fn(),
  removePushSubscriptions: vi.fn(),
};
const careService = { removeAllByUser: vi.fn() };
const spotService = { softDeleteAllByAuthor: vi.fn() };
const sosService = { reopenByAcceptor: vi.fn() };
const noticeService = { removeReadsByUser: vi.fn() };
const neighborhoodService = { removeAllByUser: vi.fn() };
const guardianService = { removeAllByUser: vi.fn() };
const s3Storage = { deleteObjects: vi.fn(), deleteByPrefix: vi.fn() };

const rawTransaction = vi.fn(async (callback: (tx: unknown) => Promise<unknown>) => callback({}));
const fakeDb = {
  transaction: rawTransaction,
  orm: {
    public: {
      User: {
        first: vi.fn(async ({ id }: { id: number }) => {
          if (id === USER_ID) return { id, role: 'BUTLER', status: 'ACTIVE' };
          if (id === SUSPENDED_ID) return { id, role: 'BUTLER', status: 'SUSPENDED' };
          return null;
        }),
      },
      MaintenanceSetting: { first: vi.fn(async () => null) },
    },
  },
};
enableAfterCommit(fakeDb);

@Global()
@Module({
  providers: [{ provide: PrismaService, useValue: { db: fakeDb } }],
  exports: [PrismaService],
})
class FakePrismaModule {}

@Module({
  controllers: [WithdrawalController],
  providers: [
    WithdrawalService,
    { provide: WithdrawalRepository, useValue: repository },
    { provide: CareService, useValue: careService },
    { provide: SpotService, useValue: spotService },
    { provide: SosService, useValue: sosService },
    { provide: NoticeService, useValue: noticeService },
    { provide: NeighborhoodService, useValue: neighborhoodService },
    { provide: GuardianApplicationService, useValue: guardianService },
    { provide: S3StorageService, useValue: s3Storage },
  ],
})
class TestWithdrawalModule {}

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
          WITHDRAWAL_HASH_SALT: SALT,
        }),
      ],
    }),
    FakePrismaModule,
    AuthModule,
    TestWithdrawalModule,
    RouterModule.register([{ path: 'api/v1', children: [TestWithdrawalModule] }]),
  ],
})
class TestRootModule {}

let app: INestApplication;
let baseUrl: string;
let cookie: string;
let suspendedCookie: string;

beforeAll(async () => {
  app = await NestFactory.create(TestRootModule, { logger: false });
  app.use(cookieParser());
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.listen(0);
  baseUrl = await app.getUrl();
  const tokens = app.get(TokenService);
  cookie = `${COOKIE_NAME}=${tokens.generateUserAccessToken(USER_ID)}`;
  suspendedCookie = `${COOKIE_NAME}=${tokens.generateUserAccessToken(SUSPENDED_ID)}`;
});

afterAll(async () => {
  await app.close();
});

beforeEach(() => {
  vi.clearAllMocks();
  calls.length = 0;
  repository.lockUser.mockResolvedValue({
    id: USER_ID,
    status: 'ACTIVE',
    provider: 'naver',
    socialId: 'social-1',
    profileImageUrl: PROFILE_KEY,
  });
  repository.anonymize.mockImplementation(track('anonymize', 1));
  repository.saveRejoinBlock.mockImplementation(track('rejoinBlock'));
  repository.removeNotifications.mockImplementation(track('notifications'));
  repository.removePushSubscriptions.mockImplementation(track('pushSubscriptions'));
  careService.removeAllByUser.mockImplementation(track('B care'));
  spotService.softDeleteAllByAuthor.mockImplementation(track('C spots'));
  sosService.reopenByAcceptor.mockImplementation(track('D reopen'));
  noticeService.removeReadsByUser.mockImplementation(track('E reads'));
  neighborhoodService.removeAllByUser.mockImplementation(track('C neighborhoods'));
  guardianService.removeAllByUser.mockImplementation(track('D applications'));
  s3Storage.deleteObjects.mockResolvedValue([]);
  s3Storage.deleteByPrefix.mockResolvedValue([]);
});

type Result = { status: number; setCookies: string[]; body: Record<string, unknown> | null };

async function withdraw(requestCookie: string | null = cookie): Promise<Result> {
  const headers: Record<string, string> = {};
  if (requestCookie) headers.cookie = requestCookie;
  const response = await fetch(`${baseUrl}/api/v1/users/me`, { method: 'DELETE', headers });
  const text = await response.text();
  return {
    status: response.status,
    setCookies: response.headers.getSetCookie(),
    body: text ? (JSON.parse(text) as Record<string, unknown>) : null,
  };
}

describe('로그인한 사용자만 쓸 수 있어요', () => {
  it('쿠키 없이 → 401', async () => {
    const result = await withdraw(null);
    expect(result.status).toBe(401);
    expect(rawTransaction).not.toHaveBeenCalled();
  });

  it('정지 사용자 → 403 USER_SUSPENDED (정책 06: 가드 M·A·S)', async () => {
    const result = await withdraw(suspendedCookie);
    expect(result.status).toBe(403);
    expect(result.body).toMatchObject({ code: 'USER_SUSPENDED' });
    expect(rawTransaction).not.toHaveBeenCalled();
  });
});

describe('탈퇴 성공', () => {
  it('204 본문 없음 + 쿠키 2개 삭제', async () => {
    const result = await withdraw();
    expect(result.status).toBe(204);
    expect(result.body).toBeNull();
    // 삭제된 쿠키 2개: 이름이 같고 만료됐어요(Max-Age=0 또는 과거 Expires).
    const names = result.setCookies.map((c) => c.split('=')[0]);
    expect(names).toContain('__Host-gn_at');
    expect(names).toContain('__Secure-gn_rt');
    expect(result.setCookies.every((c) => /Expires=Thu, 01 Jan 1970|Max-Age=0/i.test(c))).toBe(
      true,
    );
  });

  it('정책 01 §6.7 순서대로 처리해요 (익명화 먼저, 알림 삭제 마지막)', async () => {
    await withdraw();
    expect(calls).toEqual([
      'anonymize',
      'rejoinBlock',
      'B care',
      'C spots',
      'D reopen',
      'E reads',
      'C neighborhoods',
      'D applications',
      'notifications',
      'pushSubscriptions',
    ]);
  });

  it('모든 정리 함수에 같은 tx와 내 id를 넘겨요', async () => {
    await withdraw();
    const fns = [
      careService.removeAllByUser,
      spotService.softDeleteAllByAuthor,
      sosService.reopenByAcceptor,
      noticeService.removeReadsByUser,
      neighborhoodService.removeAllByUser,
      guardianService.removeAllByUser,
    ];
    const txs = new Set<unknown>();
    for (const fn of fns) {
      expect(fn).toHaveBeenCalledTimes(1);
      const [tx, userId] = fn.mock.calls[0] as unknown as [unknown, number];
      expect(userId).toBe(USER_ID);
      txs.add(tx);
    }
    expect(txs.size).toBe(1);
  });

  it('재가입 차단 해시와 14일 만료를 저장해요 (원래 소셜 ID는 저장하지 않아요)', async () => {
    const before = Date.now();
    await withdraw();
    const [, hash, expiresAt] = repository.saveRejoinBlock.mock.calls[0] as unknown as [
      unknown,
      string,
      Date,
    ];
    expect(hash).toBe(createRejoinBlockHash('naver', 'social-1', SALT));
    expect(hash).not.toContain('social-1');
    const days = (expiresAt.getTime() - before) / (24 * 60 * 60 * 1000);
    expect(days).toBeGreaterThan(13.99);
    expect(days).toBeLessThan(14.01);
  });

  it('소셜 정보가 비어 있으면 차단 기록을 만들지 않아요', async () => {
    repository.lockUser.mockResolvedValue({
      id: USER_ID,
      status: 'ACTIVE',
      provider: null,
      socialId: null,
      profileImageUrl: null,
    });
    const result = await withdraw();
    expect(result.status).toBe(204);
    expect(repository.saveRejoinBlock).not.toHaveBeenCalled();
  });
});

describe('프로필 사진은 커밋 뒤에만 S3에서 지워요', () => {
  it('현재 사진 1개와 내 프로필 폴더를 지워요', async () => {
    await withdraw();
    expect(s3Storage.deleteObjects).toHaveBeenCalledWith('private', [PROFILE_KEY]);
    expect(s3Storage.deleteByPrefix).toHaveBeenCalledWith('private', PROFILE_PREFIX);
  });

  it('사진이 없으면 폴더만 정리해요', async () => {
    repository.lockUser.mockResolvedValue({
      id: USER_ID,
      status: 'ACTIVE',
      provider: 'naver',
      socialId: 'social-1',
      profileImageUrl: null,
    });
    await withdraw();
    expect(s3Storage.deleteObjects).not.toHaveBeenCalled();
    expect(s3Storage.deleteByPrefix).toHaveBeenCalledWith('private', PROFILE_PREFIX);
  });

  it('내 폴더가 아닌 키는 지우지 않아요', async () => {
    repository.lockUser.mockResolvedValue({
      id: USER_ID,
      status: 'ACTIVE',
      provider: 'naver',
      socialId: 'social-1',
      profileImageUrl: 'private/profile/99/other.webp',
    });
    await withdraw();
    expect(s3Storage.deleteObjects).not.toHaveBeenCalled();
  });

  it('폴더 정리가 실패해도(권한 없음 등) 탈퇴는 성공 204', async () => {
    s3Storage.deleteByPrefix.mockRejectedValue(new Error('AccessDenied'));
    const result = await withdraw();
    expect(result.status).toBe(204);
    expect(s3Storage.deleteObjects).toHaveBeenCalledTimes(1);
  });

  it('사진 1개 삭제가 실패해도 폴더 정리는 이어서 해요', async () => {
    s3Storage.deleteObjects.mockRejectedValue(new Error('boom'));
    const result = await withdraw();
    expect(result.status).toBe(204);
    expect(s3Storage.deleteByPrefix).toHaveBeenCalledTimes(1);
  });

  it('중간에 실패해 롤백되면 S3를 건드리지 않고 쿠키도 지우지 않아요', async () => {
    guardianService.removeAllByUser.mockRejectedValue(new Error('db down'));
    const result = await withdraw();
    expect(result.status).toBe(500);
    expect(result.setCookies).toEqual([]);
    expect(s3Storage.deleteObjects).not.toHaveBeenCalled();
    expect(s3Storage.deleteByPrefix).not.toHaveBeenCalled();
    // 알림 삭제도 실행되지 않았어요(그 앞에서 멈춤).
    expect(repository.removeNotifications).not.toHaveBeenCalled();
  });
});

describe('커밋 자체가 실패하는 경우', () => {
  it('콜백이 끝난 뒤 커밋이 실패하면 S3를 건드리지 않고 쿠키도 지우지 않아요', async () => {
    // 콜백은 끝까지 실행되지만 마지막 커밋에서 오류가 나는 상황을 흉내 내요.
    rawTransaction.mockImplementationOnce(async (callback: (tx: unknown) => Promise<unknown>) => {
      await callback({});
      throw new Error('commit failed');
    });
    const result = await withdraw();
    expect(result.status).toBe(500);
    expect(result.setCookies).toEqual([]);
    expect(s3Storage.deleteObjects).not.toHaveBeenCalled();
    expect(s3Storage.deleteByPrefix).not.toHaveBeenCalled();
  });
});

describe('그 밖의 경우', () => {
  it('트랜잭션 안에서 이미 탈퇴한 계정이면 409 ALREADY_WITHDRAWN', async () => {
    repository.lockUser.mockResolvedValue({
      id: USER_ID,
      status: 'WITHDRAWN',
      provider: null,
      socialId: null,
      profileImageUrl: null,
    });
    const result = await withdraw();
    expect(result.status).toBe(409);
    expect(result.body).toMatchObject({ code: 'ALREADY_WITHDRAWN' });
    expect(repository.anonymize).not.toHaveBeenCalled();
    expect(result.setCookies).toEqual([]);
  });

  it('가드를 지난 뒤 정지됐다면 403 USER_SUSPENDED', async () => {
    repository.lockUser.mockResolvedValue({
      id: USER_ID,
      status: 'SUSPENDED',
      provider: 'naver',
      socialId: 'social-1',
      profileImageUrl: null,
    });
    const result = await withdraw();
    expect(result.status).toBe(403);
    expect(repository.anonymize).not.toHaveBeenCalled();
  });

  it('익명화가 0행이면(그새 상태가 바뀜) 409이고 나머지는 실행하지 않아요', async () => {
    repository.anonymize.mockResolvedValue(0);
    const result = await withdraw();
    expect(result.status).toBe(409);
    expect(careService.removeAllByUser).not.toHaveBeenCalled();
  });

  it('사용자 행이 없으면 404', async () => {
    repository.lockUser.mockResolvedValue(null);
    const result = await withdraw();
    expect(result.status).toBe(404);
  });
});
