// ══════════════════════════════════════════════════════════════
// 👤 담당: A — NestJS bootstrap, Swagger 및 전역 검증
// 📍 이 파일: apps/server/src/main.ts
// 🔨 상태: 기본 뼈대 작성(2026-12-15) — 앱 시작·종료만 있어요. 아래 TODO는 A 담당자가 이어서 구현해요.
// 🔗 협력 및 연결 — app.module.ts, common/lifecycle/graceful-shutdown.ts.
// 📚 근거 — 00 §5~7, 06 §1, 07 §4.9, 08 §2·§7.
// ══════════════════════════════════════════════════════════════
//
// 🧭 이 파일이 하는 일
//    서버 프로그램의 "시작 버튼"이에요. `node dist/main.js`를 실행하면 이 파일이 가장 먼저 실행돼요.
//    1. AppModule(루트 모듈)로 NestJS 앱을 만들어요.
//    2. 종료 처리(graceful shutdown)를 연결해요.
//    3. 4000번 포트에서 요청을 기다려요.
//
// 🌐 요청이 들어오는 길 (08 §2)
//    브라우저 → Cloudflare → nginx → web/admin(Next.js rewrites) → server:4000 (여기)
//    server는 외부 포트가 없어서 docker compose 안에서만 접근할 수 있어요.
//    그래서 CORS 설정이 필요 없어요 (06 §1.1).
//
// 📌 전역 설정을 추가할 때
//    "모든 요청에 적용되는 설정"만 여기에 넣어요. 기능별 설정은 각 모듈에 넣어요.
// ══════════════════════════════════════════════════════════════

// NestJS 데코레이터(@Module, @Controller 등)가 동작하려면 가장 먼저 import해야 해요.
import 'reflect-metadata';

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { AppModule, SWAGGER_MODULES } from './app.module.js';
import { setupGracefulShutdown } from './common/lifecycle/graceful-shutdown.js';
import cookieParser from 'cookie-parser';
import { TRUSTED_PROXY_HOPS } from './common/constants/auth-constant.js';
import { AllExceptionsFilter } from './common/filters/http-exception.filter.js';
import { createValidationPipe } from './common/pipes/validation.pipe.js';
import { setupSwaggerUi } from './common/swagger/swagger.js';
/**
 * 서버 포트. docker-compose.yml의 헬스 체크(`http://127.0.0.1:4000/health`)와
 * web·admin의 rewrites 목적지(`http://server:4000`)가 이 값을 기준으로 해요.
 * 바꾸면 세 곳을 함께 바꿔야 해요.
 */
const PORT = 4000;

/**
 * 0.0.0.0 = 컨테이너의 모든 네트워크에서 요청을 받아요.
 * localhost(127.0.0.1)로 두면 같은 compose의 web·admin 컨테이너가 접근하지 못해요.
 */
const HOST = '0.0.0.0';

const logger = new Logger('Bootstrap');

async function bootstrap(): Promise<void> {
  // ① 앱 만들기 — AppModule에 등록된 모듈·컨트롤러·서비스를 모두 연결해요.
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // ② 종료 처리 — 배포 때 처리 중인 요청을 끝내고 꺼지도록 해요.
  //    자세한 순서는 graceful-shutdown.ts 주석을 봐 주세요.
  setupGracefulShutdown(app);

  // ③ 전역 설정 자리 (A 담당자가 정책에 맞춰 추가해요)
  app.useGlobalPipes(createValidationPipe());
  // 공통 오류 응답 `{ code, message, ... }` — common/filters/http-exception.filter.ts (06 §1.3)
  app.useGlobalFilters(new AllExceptionsFilter());
  // 프록시 신뢰 — 서버에서 보이는 요청자는 항상 앞단(admin·nginx)이라 `X-Forwarded-For`의 맨 오른쪽 1개만 믿어요.
  // nginx가 Cloudflare가 알려 준 방문자 IP(`CF-Connecting-IP`)로 그 값을 적어 줘요(infra/nginx/cloudflare-real-ip.conf).
  // 이렇게 해야 요청 제한(Throttler)이 방문자별로 세요. 값의 이유는 auth-constant.ts의 TRUSTED_PROXY_HOPS 주석.
  app.set('trust proxy', TRUSTED_PROXY_HOPS);
  setupSwaggerUi(app, SWAGGER_MODULES); // 개발용 API 설명서(운영에서는 안 열림) — common/swagger/swagger.ts
  app.use(cookieParser());

  // ④ 요청 받기 시작
  await app.listen(PORT, HOST);
  logger.log(`서버가 ${HOST}:${PORT}에서 시작됐어요.`);
}

// 시작 중 오류(모듈 연결 실패, 포트 사용 중 등)가 나면 원인을 남기고 종료 코드 1로 끝내요.
// 종료 코드가 0이 아니면 Docker가 "실패"로 보고 배포 로그에서 확인할 수 있어요.
bootstrap().catch((error: unknown) => {
  logger.error('서버를 시작하지 못했어요.', error instanceof Error ? error.stack : String(error));
  process.exit(1);
});
