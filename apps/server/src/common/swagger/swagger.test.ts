// 👤 담당: A — Swagger 문서 생성 테스트 (common/swagger/swagger.ts)
// 가짜 컨트롤러 2개(사용자·어드민)로 "문서가 둘로 나뉘는지", "공통 오류 모양이 붙는지"를 확인해요.
// DB·토큰 같은 실제 의존성은 필요 없어요.

import 'reflect-metadata';

import { Controller, Get, Module, type INestApplication } from '@nestjs/common';
import { NestFactory, RouterModule } from '@nestjs/core';
import { ApiOkResponse } from '@nestjs/swagger';
import { afterEach, describe, expect, it } from 'vitest';

import { ADMIN_COOKIE_AUTH, buildSwaggerDocuments, USER_COOKIE_AUTH } from './swagger.js';

@Controller('cats')
class UserCatsController {
  @Get()
  @ApiOkResponse({ description: '성공' })
  list() {
    return [];
  }
}

@Controller('users')
class AdminUsersController {
  @Get()
  list() {
    return [];
  }
}

@Module({ controllers: [UserCatsController] })
class UserCatsModule {}

@Module({ controllers: [AdminUsersController] })
class AdminUsersModule {}

// 실제 app.module.ts처럼 주소 앞부분을 붙인 작은 루트 모듈이에요. (@nestjs/testing 없이 NestFactory로 만들어요.)
@Module({
  imports: [
    UserCatsModule,
    AdminUsersModule,
    RouterModule.register([
      { path: 'api/v1', children: [UserCatsModule] },
      { path: 'api/admin/v1', children: [AdminUsersModule] },
    ]),
  ],
})
class TestRootModule {}

let app: INestApplication | undefined;

// init()·listen()을 부르지 않아요. generate-openapi.ts와 같은 방식이에요.
async function createApp(): Promise<INestApplication> {
  app = await NestFactory.create(TestRootModule, { logger: false });
  return app;
}

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('buildSwaggerDocuments', () => {
  it('사용자·어드민 문서에 각자 모듈의 주소만 들어간다 (앞부분 포함)', async () => {
    const documents = buildSwaggerDocuments(await createApp(), {
      user: [UserCatsModule],
      admin: [AdminUsersModule],
    });

    expect(Object.keys(documents.user.paths)).toEqual(['/api/v1/cats']);
    expect(Object.keys(documents.admin.paths)).toEqual(['/api/admin/v1/users']);
  });

  it('모듈 목록이 비어 있으면 모든 API가 아니라 빈 문서가 나온다', async () => {
    const documents = buildSwaggerDocuments(await createApp(), {
      user: [UserCatsModule],
      admin: [],
    });

    expect(Object.keys(documents.admin.paths)).toEqual([]);
    expect(Object.keys(documents.user.paths)).toEqual(['/api/v1/cats']);
  });

  it('모든 엔드포인트에 공통 오류 응답(default)이 붙고, 직접 적은 응답은 그대로다', async () => {
    const documents = buildSwaggerDocuments(await createApp(), {
      user: [UserCatsModule],
      admin: [AdminUsersModule],
    });

    const userGet = documents.user.paths['/api/v1/cats']?.get;
    expect(userGet?.responses['200']).toMatchObject({ description: '성공' });
    expect(userGet?.responses['default']).toMatchObject({
      content: {
        'application/json': { schema: { $ref: '#/components/schemas/ErrorResponseDto' } },
      },
    });
    expect(documents.admin.paths['/api/admin/v1/users']?.get?.responses['default']).toBeDefined();
  });

  it('오류 응답 모양(점검 503 포함)이 components에 올라간다', async () => {
    const { user } = buildSwaggerDocuments(await createApp(), {
      user: [UserCatsModule],
      admin: [],
    });
    const schemas = user.components?.schemas ?? {};

    expect(schemas['ErrorResponseDto']).toMatchObject({ required: ['code', 'message'] });
    expect(schemas['MaintenanceErrorResponseDto']).toMatchObject({
      required: ['code', 'message', 'startAt', 'endAt'],
    });
  });

  it('쿠키 인증 방식이 문서마다 하나씩 등록된다', async () => {
    const documents = buildSwaggerDocuments(await createApp(), {
      user: [UserCatsModule],
      admin: [AdminUsersModule],
    });

    expect(documents.user.components?.securitySchemes).toEqual({
      [USER_COOKIE_AUTH]: { type: 'apiKey', in: 'cookie', name: '__Host-gn_at' },
    });
    expect(documents.admin.components?.securitySchemes).toEqual({
      [ADMIN_COOKIE_AUTH]: { type: 'apiKey', in: 'cookie', name: '__Host-gn_admin_at' },
    });
  });
});
