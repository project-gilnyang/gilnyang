// 👤 담당: C — 어드민 콘텐츠 관리(`A6`) 4개 API를 "실제 서버처럼" 연결해서 시험 (DB·다른 담당 서비스만 가짜)
// 확인: 운영자 쿠키 필요, `:type`·`:id` 검사, 목록·상세 모양(KST · 서명 URL · 상태), 숨김 순서와 409, 커밋 뒤 알림.
// repository의 실제 DB 쿼리는 test/c-admin-contents.itest.test.ts에서 확인해요.

import 'reflect-metadata';

import { Global, Module, type INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory, RouterModule } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthModule } from '../../auth/auth.module.js';
import { TokenService } from '../../auth/token.service.js';
import { CatsService } from '../../cats/cats.service.js';
import { AllExceptionsFilter } from '../../common/filters/http-exception.filter.js';
import { createValidationPipe } from '../../common/pipes/validation.pipe.js';
import { enableAfterCommit } from '../../common/transaction/after-commit.js';
import { PrismaService } from '../../database/prisma.service.js';
import { SosService } from '../../feeding-sos/feeding-sos.service.js';
import { SpotService } from '../../feeding-spots/feeding-spots.service.js';
import { NotificationService } from '../../notifications/notifications.service.js';
import { ImageUrlService } from '../../uploads/image-url.service.js';
import { AdminContentsController } from './contents.controller.js';
import { AdminContentsRepository } from './contents.repository.js';
import { AdminContentsService } from './contents.service.js';

const ADMIN_ID = 7;
const ADMIN_COOKIE_NAME = '__Host-gn_admin_at';

const repository = {
  listCats: vi.fn(),
  listSpots: vi.fn(),
  findCat: vi.fn(),
  findSpot: vi.fn(),
  lockContent: vi.fn(),
  isAuthorSuspended: vi.fn(),
};
/** 부른 순서를 남겨요(커밋 뒤 알림인지 확인). */
const calls: string[] = [];
const catsService = { setHidden: vi.fn() };
const spotService = { setHidden: vi.fn() };
const sosService = { closeActiveBySpot: vi.fn() };
const notifications = { notify: vi.fn() };
const imageUrl = { sign: vi.fn(async (key: string) => `https://signed/${key}`) };

const fakeDb = {
  transaction: async (callback: (tx: unknown) => Promise<unknown>) => {
    const result = await callback({});
    calls.push('commit');
    return result;
  },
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
};
enableAfterCommit(fakeDb);

@Global()
@Module({
  providers: [{ provide: PrismaService, useValue: { db: fakeDb } }],
  exports: [PrismaService],
})
class FakePrismaModule {}

@Module({
  controllers: [AdminContentsController],
  providers: [
    AdminContentsService,
    { provide: AdminContentsRepository, useValue: repository },
    { provide: CatsService, useValue: catsService },
    { provide: SpotService, useValue: spotService },
    { provide: SosService, useValue: sosService },
    { provide: NotificationService, useValue: notifications },
    { provide: ImageUrlService, useValue: imageUrl },
  ],
})
class TestAdminContentsModule {}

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
    TestAdminContentsModule,
    RouterModule.register([{ path: 'api/admin/v1', children: [TestAdminContentsModule] }]),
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
  const token = await app.get(TokenService).generateAdminAccessToken(ADMIN_ID);
  adminCookie = `${ADMIN_COOKIE_NAME}=${token}`;
});

afterAll(async () => {
  await app.close();
});

const CREATED = new Date('2026-12-01T15:30:00Z');
const author = { nickname: '연남집사', role: 'BUTLER', status: 'ACTIVE', suspendedAt: null };
const spotRow = {
  id: 5,
  authorId: 2,
  alias: '담벼락',
  memo: null,
  lat: 37.5,
  lng: 127,
  regionName: '성동구 성수동',
  address: '서울 성동구 1-1',
  totalFeedCount: 3,
  isHiddenByAdmin: false,
  hiddenAt: null,
  deletedAt: null,
  createdAt: CREATED,
  author,
  hiddenByAdmin: null,
  images: [{ imageUrl: 'private/spot/2/a.webp' }],
  sosRequests: [{ status: 'OPEN', targetDate: new Date('2026-12-03T00:00:00Z') }],
};
const target = { authorId: 2, name: '담벼락', isHiddenByAdmin: false, deletedAt: null };

beforeEach(() => {
  vi.clearAllMocks();
  calls.length = 0;
  repository.listCats.mockResolvedValue({ items: [], totalCount: 0 });
  repository.listSpots.mockResolvedValue({ items: [], totalCount: 0 });
  repository.findCat.mockResolvedValue(null);
  repository.findSpot.mockResolvedValue(null);
  repository.lockContent.mockResolvedValue(target);
  repository.isAuthorSuspended.mockResolvedValue(false);
  catsService.setHidden.mockImplementation(async () => void calls.push('cat.setHidden'));
  spotService.setHidden.mockImplementation(async () => void calls.push('spot.setHidden'));
  sosService.closeActiveBySpot.mockImplementation(async () => void calls.push('sos.close'));
  notifications.notify.mockImplementation(async () => void calls.push('notify'));
});

async function send(method: 'GET' | 'POST', path: string, cookie: string | null = adminCookie) {
  const response = await fetch(`${baseUrl}/api/admin/v1/contents${path}`, {
    method,
    headers: cookie ? { cookie } : {},
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

describe('A6 콘텐츠 API', () => {
  it.each([
    ['GET', '/cats'],
    ['GET', '/cats/1'],
    ['POST', '/cats/1/hide'],
    ['POST', '/cats/1/unhide'],
  ] as const)('%s %s는 운영자 쿠키가 없으면 401이다', async (method, path) => {
    expect((await send(method, path, null)).status).toBe(401);
    expect(repository.lockContent).not.toHaveBeenCalled();
  });

  it.each(['/users', '/cats/abc', '/cats/0', '/feeding-spots/2147483648'])(
    '%s는 404다',
    async (path) => {
      expect((await send('GET', path)).status).toBe(404);
    },
  );

  it.each(['status=NOPE', 'page=0', 'userId=abc', `q=${'a'.repeat(41)}`])(
    '잘못된 목록 쿼리(%s)는 400이다',
    async (query) => {
      expect((await send('GET', `/cats?${query}`)).status).toBe(400);
    },
  );

  it('목록 필터를 넘기고 q는 앞뒤 공백을 지운다', async () => {
    await send('GET', '/feeding-spots?status=HIDDEN&q=%20%EC%97%B0%EB%82%A8%20&userId=2&page=3');
    expect(repository.listSpots).toHaveBeenCalledWith({
      status: 'HIDDEN',
      q: '연남',
      userId: 2,
      page: 3,
    });
  });

  it('냥이 카드에는 삭제됨이 없어 DELETED는 빈 목록이다', async () => {
    const { body } = await send('GET', '/cats?status=DELETED');
    expect(body).toEqual({ items: [], totalCount: 0 });
    expect(repository.listCats).not.toHaveBeenCalled();
  });

  it('밥자리 목록은 KST 시각 · 서명 URL · SOS 상태를 주고 탈퇴자 닉네임은 null이다', async () => {
    repository.listSpots.mockResolvedValue({
      totalCount: 1,
      items: [{ ...spotRow, author: { nickname: 'x', status: 'WITHDRAWN' } }],
    });

    const { body } = await send('GET', '/feeding-spots');

    expect(body.items[0]).toEqual({
      id: 5,
      name: '담벼락',
      thumbnailUrl: 'https://signed/private/spot/2/a.webp',
      authorId: 2,
      authorNickname: null,
      regionName: '성동구 성수동',
      createdAt: '2026-12-02T00:30:00+09:00',
      status: 'VISIBLE',
      careCount: null,
      openSosStatus: 'OPEN',
    });
  });

  it.each([
    [{ deletedAt: CREATED, isHiddenByAdmin: true }, 'SUSPENDED', 'DELETED'],
    [{ isHiddenByAdmin: true }, 'SUSPENDED', 'SUSPENDED_HIDDEN'],
    [{ isHiddenByAdmin: true }, 'ACTIVE', 'HIDDEN'],
    [{}, 'ACTIVE', 'VISIBLE'],
  ])('상세 상태 우선순위 %#', async (override, authorStatus, expected) => {
    repository.findSpot.mockResolvedValue({
      ...spotRow,
      ...override,
      author: { ...author, status: authorStatus },
    });
    expect((await send('GET', '/feeding-spots/5')).body.status).toBe(expected);
  });

  it('밥자리 상세는 상세 주소 · 좌표 · 사진 · SOS 대상일을 준다', async () => {
    repository.findSpot.mockResolvedValue(spotRow);

    const { body } = await send('GET', '/feeding-spots/5');

    expect(body.cat).toBeNull();
    expect(body.spot).toMatchObject({
      address: '서울 성동구 1-1',
      lat: 37.5,
      lng: 127,
      imageUrls: ['https://signed/private/spot/2/a.webp'],
      openSos: { status: 'OPEN', targetDate: '2026-12-03' },
    });
  });

  it('없는 콘텐츠 상세는 404다', async () => {
    expect((await send('GET', '/cats/9')).status).toBe(404);
  });

  it('밥자리 숨김은 숨김 → SOS 마감 → 커밋 → 알림 순서다', async () => {
    const { status } = await send('POST', '/feeding-spots/5/hide');

    expect(status).toBe(204);
    expect(calls).toEqual(['spot.setHidden', 'sos.close', 'commit', 'notify']);
    expect(spotService.setHidden).toHaveBeenCalledWith(expect.anything(), 5, true, ADMIN_ID);
    expect(sosService.closeActiveBySpot).toHaveBeenCalledWith(expect.anything(), 5, 'ADMIN_ACTION');
    expect(notifications.notify).toHaveBeenCalledWith({
      userId: 2,
      type: 'CONTENT_HIDDEN',
      title: '🚫 운영자가 밥자리를 숨겼어요',
      targetName: '담벼락',
      targetType: 'SPOT',
      targetId: 5,
    });
  });

  it('냥이 카드 해제는 SOS를 건드리지 않고 해제 알림을 보낸다', async () => {
    repository.lockContent.mockResolvedValue({ ...target, name: '치즈', isHiddenByAdmin: true });

    const { status } = await send('POST', '/cats/3/unhide');

    expect(status).toBe(204);
    expect(calls).toEqual(['cat.setHidden', 'commit', 'notify']);
    expect(notifications.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'CONTENT_UNHIDDEN',
        title: '🔄 운영자가 냥이 카드 숨김을 풀었어요',
        targetType: 'CAT',
        targetId: 3,
      }),
    );
  });

  it.each([
    ['삭제됨', { ...target, deletedAt: CREATED }, false, 'hide', 'CONTENT_DELETED'],
    ['작성자 정지(숨김)', target, true, 'hide', 'STATE_CHANGED'],
    ['작성자 정지(해제)', { ...target, isHiddenByAdmin: true }, true, 'unhide', 'STATE_CHANGED'],
    ['이미 숨김', { ...target, isHiddenByAdmin: true }, false, 'hide', 'STATE_CHANGED'],
    ['이미 노출', target, false, 'unhide', 'STATE_CHANGED'],
  ])('%s이면 409이고 아무것도 하지 않는다', async (_name, row, suspended, action, code) => {
    repository.lockContent.mockResolvedValue(row);
    repository.isAuthorSuspended.mockResolvedValue(suspended);

    const result = await send('POST', `/feeding-spots/5/${action}`);

    expect(result.status).toBe(409);
    expect(result.body.code).toBe(code);
    expect(calls).toEqual([]);
  });

  it('없는 콘텐츠 숨김은 404다', async () => {
    repository.lockContent.mockResolvedValue(null);
    expect((await send('POST', '/cats/9/hide')).status).toBe(404);
  });

  it('SOS 마감이 실패하면 알림을 보내지 않는다', async () => {
    sosService.closeActiveBySpot.mockRejectedValue(new Error('boom'));

    expect((await send('POST', '/feeding-spots/5/hide')).status).toBe(500);
    expect(notifications.notify).not.toHaveBeenCalled();
  });
});
