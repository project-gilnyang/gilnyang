// 👤 담당: A — 프로필 수정(PATCH /me/profile)을 "실제 서버처럼" 연결해서 시험 (DB·S3만 가짜)
// 확인하는 것: 요청 → 점검·로그인·정지 가드 → 검증 파이프 → UsersController → ProfileService → 오류 필터 응답이 정책 01 §6.4 대로 나오는지
//   - 로그인한 사용자만(쿠키 없음 401), 정지 사용자는 403
//   - 입력 검증: 둘 다 없음·형식 오류(길이·허용 글자·null·이모지)는 400 VALIDATION_FAILED, 금칙어·중복은 400 NICKNAME_UNAVAILABLE
//   - 사진 키: 내 폴더(private/profile/{내 id}/{uuid}.webp)가 아니면 400
//   - 사진을 바꾸거나 지우면 커밋 뒤에 예전 파일 1개만 S3에서 지우고, 롤백이면 지우지 않는다
//   - 응답은 GET /me와 같은 모양
// 쿠키 이름은 운영과 같게 접두사를 켜서(__Host-) 시험해요.

import 'reflect-metadata';

import { Global, Module, type INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory, RouterModule } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthModule } from '../auth/auth.module.js';
import { TokenService } from '../auth/token.service.js';
import { AllExceptionsFilter } from '../common/filters/http-exception.filter.js';
import { createValidationPipe } from '../common/pipes/validation.pipe.js';
import { enableAfterCommit } from '../common/transaction/after-commit.js';
import { PrismaService } from '../database/prisma.service.js';
import { ImageUrlService } from '../uploads/image-url.service.js';
import { S3StorageService } from '../uploads/s3-storage.service.js';
import { ProfileService } from './profile.service.js';
import { UsersController } from './users.controller.js';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

const USER_ID = 42;
const SUSPENDED_ID = 43;
const COOKIE_NAME = '__Host-gn_at';

const OLD_KEY = `private/profile/${USER_ID}/11111111-1111-4111-8111-111111111111.webp`;
const NEW_KEY = `private/profile/${USER_ID}/22222222-2222-4222-8222-222222222222.webp`;

// ── 가짜들 ────────────────────────────────────────────────────────────────
const repository = {
  findById: vi.fn(),
  findLatestApplication: vi.fn(),
  lockProfile: vi.fn(),
  updateProfile: vi.fn(),
};
const s3Storage = { deleteObjects: vi.fn() };
const imageUrls = { sign: vi.fn(async (key: string) => `https://signed.example/${key}`) };

// 실제 PrismaService처럼 db.transaction을 afterCommit이 동작하도록 감싸요(롤백이면 콜백을 버려요).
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

// 실제 UsersModule 대신, 같은 컨트롤러·서비스에 가짜 repository·S3를 끼운 모듈이에요.
@Module({
  controllers: [UsersController],
  providers: [
    UsersService,
    ProfileService,
    { provide: UsersRepository, useValue: repository },
    { provide: ImageUrlService, useValue: imageUrls },
    { provide: S3StorageService, useValue: s3Storage },
  ],
})
class TestUsersModule {}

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
    TestUsersModule,
    RouterModule.register([{ path: 'api/v1', children: [TestUsersModule] }]),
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
  repository.findById.mockResolvedValue({
    id: USER_ID,
    nickname: '졸린고등어',
    profileImageUrl: OLD_KEY,
    provider: 'naver',
    role: 'BUTLER',
    status: 'ACTIVE',
    pushEnabled: true,
  });
  repository.findLatestApplication.mockResolvedValue(null);
  repository.lockProfile.mockResolvedValue({
    id: USER_ID,
    status: 'ACTIVE',
    profileImageUrl: OLD_KEY,
  });
  repository.updateProfile.mockResolvedValue(1);
  s3Storage.deleteObjects.mockResolvedValue([]);
});

type Result = { status: number; body: Record<string, unknown> | null };

async function patch(body: unknown, requestCookie: string | null = cookie): Promise<Result> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (requestCookie) headers.cookie = requestCookie;
  const response = await fetch(`${baseUrl}/api/v1/me/profile`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: text ? (JSON.parse(text) as Record<string, unknown>) : null,
  };
}

// DB가 닉네임 UNIQUE 위반을 알릴 때의 오류 모양(oauth-login.service.ts와 같은 형태)
const uniqueViolation = (constraint: string) =>
  Object.assign(new Error('duplicate key'), { sqlState: '23505', constraint });

describe('로그인한 사용자만 쓸 수 있어요', () => {
  it('쿠키 없이 → 401', async () => {
    const result = await patch({ nickname: '새닉네임' }, null);
    expect(result.status).toBe(401);
    expect(rawTransaction).not.toHaveBeenCalled();
  });

  it('정지 사용자 → 403 USER_SUSPENDED', async () => {
    const result = await patch({ nickname: '새닉네임' }, suspendedCookie);
    expect(result.status).toBe(403);
    expect(result.body).toMatchObject({ code: 'USER_SUSPENDED' });
    expect(rawTransaction).not.toHaveBeenCalled();
  });
});

describe('입력 검증 (DB에 가기 전에 막아요)', () => {
  it('보낼 것이 하나도 없으면 400', async () => {
    const result = await patch({});
    expect(result.status).toBe(400);
    expect(rawTransaction).not.toHaveBeenCalled();
  });

  it.each([
    ['1자', { nickname: '냥' }],
    ['11자', { nickname: '가나다라마바사아자차카' }],
    ['공백 포함', { nickname: '고양이 집사' }],
    ['특수문자', { nickname: '냥!냥' }],
    ['이모지', { nickname: '냥🐱' }],
    ['null', { nickname: null }],
    ['숫자 타입', { nickname: 1234 }],
    ['규칙에 없는 필드', { nickname: '새닉네임', role: 'GUARDIAN_BUTLER' }],
  ])('닉네임 %s → 400 VALIDATION_FAILED', async (_name, body) => {
    const result = await patch(body);
    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    expect(rawTransaction).not.toHaveBeenCalled();
  });

  it.each([
    ['남의 폴더', `private/profile/${USER_ID + 1}/22222222-2222-4222-8222-222222222222.webp`],
    ['다른 용도 폴더', `private/spot/${USER_ID}/22222222-2222-4222-8222-222222222222.webp`],
    ['폴더 탈출', `private/profile/${USER_ID}/../1/abc.webp`],
    ['하위 폴더', `private/profile/${USER_ID}/a/b.webp`],
    ['확장자 다름', `private/profile/${USER_ID}/abc.png`],
    ['주소 모양', `https://signed.example/private/profile/${USER_ID}/abc.webp`],
    ['빈 문자열', ''],
  ])('사진 키가 %s → 400', async (_name, profileImageKey) => {
    const result = await patch({ profileImageKey });
    expect(result.status).toBe(400);
    expect(rawTransaction).not.toHaveBeenCalled();
    expect(s3Storage.deleteObjects).not.toHaveBeenCalled();
  });
});

describe('닉네임 금칙어·중복', () => {
  it.each(['운영자', '관리자_1', 'ADMIN', '길냥'])(
    '금칙어 %s → 400 NICKNAME_UNAVAILABLE, 저장하지 않아요',
    async (nickname) => {
      const result = await patch({ nickname });
      expect(result.status).toBe(400);
      expect(result.body).toMatchObject({
        code: 'NICKNAME_UNAVAILABLE',
        message: '이미 사용 중이거나 쓸 수 없는 닉네임이에요.',
      });
      expect(rawTransaction).not.toHaveBeenCalled();
    },
  );

  it('이미 쓰는 닉네임(UNIQUE 위반) → 400 NICKNAME_UNAVAILABLE', async () => {
    repository.updateProfile.mockRejectedValue(uniqueViolation('uq_users_nickname_a1b2c3'));
    const result = await patch({ nickname: '남이쓰는닉네임' });
    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({ code: 'NICKNAME_UNAVAILABLE' });
  });

  it('다른 UNIQUE 위반은 닉네임 오류로 바꾸지 않고 500으로 둬요', async () => {
    repository.updateProfile.mockRejectedValue(uniqueViolation('uq_users_social_a1b2c3'));
    const result = await patch({ nickname: '새닉네임' });
    expect(result.status).toBe(500);
  });

  it('닉네임이 겹쳐 롤백되면 사진도 바뀌지 않고, 예전 파일도 지우지 않아요', async () => {
    repository.updateProfile.mockRejectedValue(uniqueViolation('uq_users_nickname_a1b2c3'));
    const result = await patch({ nickname: '남이쓰는닉네임', profileImageKey: NEW_KEY });
    expect(result.status).toBe(400);
    expect(s3Storage.deleteObjects).not.toHaveBeenCalled();
  });
});

describe('GET /me는 응답을 캐시하지 않아요 (뒤로 가기에서 옛 값이 보이던 문제, 2026-12-30)', () => {
  it('Cache-Control: private, no-store 헤더를 줘요', async () => {
    const response = await fetch(`${baseUrl}/api/v1/me`, { headers: { cookie } });

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
  });
});

describe('저장 성공', () => {
  it('닉네임만 바꾸면 닉네임만 UPDATE하고 S3는 건드리지 않아요, 응답은 GET /me와 같은 모양', async () => {
    const result = await patch({ nickname: '새닉네임' });
    expect(result.status).toBe(200);
    expect(repository.updateProfile).toHaveBeenCalledWith(expect.anything(), USER_ID, {
      nickname: '새닉네임',
    });
    expect(s3Storage.deleteObjects).not.toHaveBeenCalled();
    expect(result.body).toEqual({
      id: USER_ID,
      nickname: '졸린고등어',
      profileImageUrl: `https://signed.example/${OLD_KEY}`,
      provider: 'naver',
      role: 'BUTLER',
      status: 'ACTIVE',
      latestApplication: null,
      pushEnabled: true,
    });
  });

  it('사진만 바꾸면 사진 키만 UPDATE하고, 커밋 뒤에 예전 파일 1개를 지워요', async () => {
    const result = await patch({ profileImageKey: NEW_KEY });
    expect(result.status).toBe(200);
    expect(repository.updateProfile).toHaveBeenCalledWith(expect.anything(), USER_ID, {
      profileImageUrl: NEW_KEY,
    });
    expect(s3Storage.deleteObjects).toHaveBeenCalledTimes(1);
    expect(s3Storage.deleteObjects).toHaveBeenCalledWith('private', [OLD_KEY]);
  });

  it('닉네임과 사진을 함께 바꿀 수 있어요', async () => {
    const result = await patch({ nickname: '새닉네임', profileImageKey: NEW_KEY });
    expect(result.status).toBe(200);
    expect(repository.updateProfile).toHaveBeenCalledWith(expect.anything(), USER_ID, {
      nickname: '새닉네임',
      profileImageUrl: NEW_KEY,
    });
    expect(s3Storage.deleteObjects).toHaveBeenCalledWith('private', [OLD_KEY]);
  });

  it('사진을 null로 보내면 사진을 지워 기본 이미지로 돌리고 예전 파일도 지워요', async () => {
    const result = await patch({ profileImageKey: null });
    expect(result.status).toBe(200);
    expect(repository.updateProfile).toHaveBeenCalledWith(expect.anything(), USER_ID, {
      profileImageUrl: null,
    });
    expect(s3Storage.deleteObjects).toHaveBeenCalledWith('private', [OLD_KEY]);
  });

  it('같은 사진 키를 다시 보내면 파일을 지우지 않아요', async () => {
    const result = await patch({ profileImageKey: OLD_KEY });
    expect(result.status).toBe(200);
    expect(s3Storage.deleteObjects).not.toHaveBeenCalled();
  });

  it('예전 사진이 없으면 지울 것도 없어요', async () => {
    repository.lockProfile.mockResolvedValue({
      id: USER_ID,
      status: 'ACTIVE',
      profileImageUrl: null,
    });
    const result = await patch({ profileImageKey: NEW_KEY });
    expect(result.status).toBe(200);
    expect(s3Storage.deleteObjects).not.toHaveBeenCalled();
  });

  it('예전 파일을 못 지워도(S3 실패) 저장은 그대로 성공이에요', async () => {
    s3Storage.deleteObjects.mockResolvedValue([OLD_KEY]);
    const failed = await patch({ profileImageKey: NEW_KEY });
    expect(failed.status).toBe(200);

    s3Storage.deleteObjects.mockRejectedValue(new Error('S3 down'));
    const thrown = await patch({ profileImageKey: NEW_KEY });
    expect(thrown.status).toBe(200);
  });

  it('내 폴더 모양이 아닌 예전 키는(옛 데이터 등) 지우지 않아요', async () => {
    repository.lockProfile.mockResolvedValue({
      id: USER_ID,
      status: 'ACTIVE',
      profileImageUrl: 'private/profile/999/other.webp',
    });
    const result = await patch({ profileImageKey: NEW_KEY });
    expect(result.status).toBe(200);
    expect(s3Storage.deleteObjects).not.toHaveBeenCalled();
  });
});

describe('그 밖의 경우', () => {
  it('저장하려는 순간 탈퇴한 계정이면 404', async () => {
    repository.lockProfile.mockResolvedValue({
      id: USER_ID,
      status: 'WITHDRAWN',
      profileImageUrl: null,
    });
    const result = await patch({ nickname: '새닉네임' });
    expect(result.status).toBe(404);
    expect(repository.updateProfile).not.toHaveBeenCalled();
  });

  it('트랜잭션 안에서 행을 잠근 뒤에 UPDATE해요(순서)', async () => {
    await patch({ nickname: '새닉네임' });
    const lockOrder = repository.lockProfile.mock.invocationCallOrder[0] ?? 0;
    const updateOrder = repository.updateProfile.mock.invocationCallOrder[0] ?? 0;
    expect(lockOrder).toBeGreaterThan(0);
    expect(lockOrder).toBeLessThan(updateOrder);
  });
});
