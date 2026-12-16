// ══════════════════════════════════════════════════════════════
// 👤 담당: A — NestJS DI 연결
// 📍 이 파일: apps/server/src/health/health.module.ts
// 🔨 상태: 기본 뼈대 작성(2026-12-15, 사용자 요청) — DB 확인은 아직 없어요.
// 🔗 협력 및 연결 — health.controller.ts, health.service.ts, app.module.ts.
// 📚 근거 — 08 §2(헬스 체크), docker-compose.yml `server.healthcheck`.
// ══════════════════════════════════════════════════════════════
//
// 🧭 모듈이 하는 일
//    "이 기능에는 어떤 컨트롤러와 서비스가 있다"고 NestJS에 알려 줘요.
//    - controllers: HTTP 요청을 받는 클래스
//    - providers:   컨트롤러가 주입받아 쓰는 클래스(서비스 등)
//    - exports:     다른 모듈에서도 쓰게 할 provider (헬스 체크는 없음)
//
// 📌 다른 도메인 모듈도 같은 모양으로 만들면 돼요.
// ══════════════════════════════════════════════════════════════

import { Module } from '@nestjs/common';

import { HealthController } from './health.controller.js';
import { HealthService } from './health.service.js';

@Module({
  // TODO(A): DB 확인을 추가할 때 PrismaModule을 imports에 넣어요.
  controllers: [HealthController],
  providers: [HealthService],
})
export class HealthModule {}
