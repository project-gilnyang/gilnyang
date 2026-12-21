// ══════════════════════════════════════════════════════════════
// 👤 담당: A — Swagger 문서 만들기(사용자·어드민 분리)
// 📍 이 파일: apps/server/src/common/swagger/swagger.ts
// 🔨 상태: 구현(2026-12-20) — 문서 생성과 개발용 화면 연결. JSON 파일 저장은 openapi/generate-openapi.ts가 해요.
// 🔗 협력 및 연결 — main.ts(화면 연결), openapi/generate-openapi.ts(JSON 파일), app.module.ts(SWAGGER_MODULES),
//    error-response.dto.ts, packages/api(orval, 다음 작업).
// 📚 근거 — 06 §0(Swagger가 필드의 최종 기준), 07 §5(백엔드 전제 #2·#4), 08 §8.2 #7(API 계약 검사).
// ══════════════════════════════════════════════════════════════
//
// 🧭 이 파일이 하는 일
//    각 컨트롤러·DTO(@ApiProperty)를 읽어서 API 설명서(OpenAPI 문서)를 "두 개" 만들어요.
//
//      | 문서   | 포함하는 모듈                        | 주소(개발)        |
//      | ------ | ------------------------------------ | ----------------- |
//      | user   | USER_API_MODULES (+ 개발용 로그인)   | /docs/user        |
//      | admin  | ADMIN_API_MODULES (+ 개발용 로그인)  | /docs/admin       |
//
//    왜 둘로 나누나요? 사용자 앱(web)과 어드민 앱(admin)은 서로 다른 API만 쓰고, orval도 앱별로 코드를 만들어요(07 §5 #4).
//    한 문서에 섞으면 web이 어드민 API 코드까지 갖게 돼요.
//
// 🔒 운영 노출 금지
//    Swagger 화면(`/docs/*`)은 NODE_ENV가 production이 아닐 때만 열어요(main.ts). 주소가 `/api`로 시작하지 않아
//    web·admin의 rewrites(`/api/v1/*`)로도 외부에 닿지 않아요.
//    JSON 파일 만들기(generate-openapi.ts)는 화면과 무관하게 항상 같은 결과를 만들어요.
//
// 📌 새 API를 만들 때 (각 담당)
//    - DTO에 @ApiProperty, 컨트롤러에 @ApiTags 등을 달아요.
//    - 모듈을 app.module.ts 목록에 넣으면 문서에 자동으로 들어가요.
//    - 로그인이 필요한 엔드포인트: `@ApiCookieAuth(USER_COOKIE_AUTH)` 또는 `@ApiCookieAuth(ADMIN_COOKIE_AUTH)`를 달아요.

import { Module, type INestApplication, type Type } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule, type OpenAPIObject } from '@nestjs/swagger';

import type { Env } from '../../config/env.validation.js';
import { ErrorResponseDto, MaintenanceErrorResponseDto } from './error-response.dto.js';

/** `@ApiCookieAuth(...)`에 넘기는 이름. 문서의 "인증 방식" 목록 키예요. */
export const USER_COOKIE_AUTH = 'user-cookie';
export const ADMIN_COOKIE_AUTH = 'admin-cookie';

/** 문서에 적는 쿠키 이름은 운영 기준(접두사 포함)이에요. 로컬에서 접두사를 끄면 `__Host-`가 빠져요(01 §6.3). */
const USER_COOKIE_NAME = '__Host-gn_at';
const ADMIN_COOKIE_NAME = '__Host-gn_admin_at';

export type SwaggerModules = { user: Type[]; admin: Type[] };
export type SwaggerDocuments = { user: OpenAPIObject; admin: OpenAPIObject };

/**
 * 아직 API가 하나도 없는 문서(예: 어드민 목록이 비어 있을 때)용 빈 모듈이에요.
 * Swagger의 `include`에 빈 배열을 주면 "필터 없음"으로 읽혀서 모든 API가 들어가 버려요.
 * 그래서 목록이 비면 컨트롤러가 없는 이 모듈 하나만 넘겨요.
 */
@Module({})
class NoRoutesModule {}

const HTTP_METHODS = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'] as const;

/**
 * 모든 엔드포인트에 `default` 응답(= 위에 적히지 않은 모든 오류)으로 공통 오류 모양을 붙여요.
 * 엔드포인트마다 400·401·403 응답을 일일이 적지 않아도 프론트가 오류 본문 타입을 알 수 있어요(07 §5 #2).
 */
function addDefaultErrorResponse(document: OpenAPIObject): void {
  for (const pathItem of Object.values(document.paths)) {
    for (const method of HTTP_METHODS) {
      const operation = pathItem[method];
      if (!operation) continue;
      operation.responses['default'] ??= {
        description:
          '오류. 본문은 항상 `{ code, message }`예요. (점검 중 503은 `MaintenanceErrorResponseDto`)',
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/ErrorResponseDto' } },
        },
      };
    }
  }
}

function buildOne(
  app: INestApplication,
  options: {
    title: string;
    description: string;
    modules: Type[];
    cookie: { name: string; securityName: string };
  },
): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle(options.title)
    .setDescription(options.description)
    .setVersion('1.0')
    // 쿠키 인증 방식을 문서에 등록해요. 어느 엔드포인트가 쓰는지는 각 컨트롤러의 @ApiCookieAuth가 정해요.
    .addCookieAuth(
      options.cookie.name,
      { type: 'apiKey', in: 'cookie', name: options.cookie.name },
      options.cookie.securityName,
    )
    .build();

  const document = SwaggerModule.createDocument(app, config, {
    include: options.modules.length > 0 ? options.modules : [NoRoutesModule], // 이 모듈의 컨트롤러만 넣어요.
    extraModels: [ErrorResponseDto, MaintenanceErrorResponseDto], // 컨트롤러가 직접 쓰지 않아도 components에 올려요.
  });
  addDefaultErrorResponse(document);
  return document;
}

/** 사용자·어드민 문서를 만들어요. 앱을 `init()`하거나 `listen()`하지 않아도 돼요(모듈 구조만 읽어요). */
export function buildSwaggerDocuments(
  app: INestApplication,
  modules: SwaggerModules,
): SwaggerDocuments {
  return {
    user: buildOne(app, {
      title: '길냥 사용자 API',
      description: '사용자 앱(web) API. 주소 앞부분은 `/api/v1`이에요.',
      modules: modules.user,
      cookie: { name: USER_COOKIE_NAME, securityName: USER_COOKIE_AUTH },
    }),
    admin: buildOne(app, {
      title: '길냥 어드민 API',
      description: '어드민 앱(admin) API. 주소 앞부분은 `/api/admin/v1`이에요.',
      modules: modules.admin,
      cookie: { name: ADMIN_COOKIE_NAME, securityName: ADMIN_COOKIE_AUTH },
    }),
  };
}

/**
 * 개발용 설명서 화면(/docs/user, /docs/admin)을 열어요. main.ts에서 한 줄로 불러요.
 * NODE_ENV가 production이면 아무것도 하지 않아요. NODE_ENV는 개발에서 .env.development에만 있어서
 * process.env 대신 ConfigService로 읽어요.
 */
export function setupSwaggerUi(app: INestApplication, modules: SwaggerModules): void {
  const nodeEnv = app.get<ConfigService<Env, true>>(ConfigService).get('NODE_ENV', { infer: true });
  if (nodeEnv === 'production') return;

  const documents = buildSwaggerDocuments(app, modules);
  SwaggerModule.setup('docs/user', app, documents.user);
  SwaggerModule.setup('docs/admin', app, documents.admin);
}
