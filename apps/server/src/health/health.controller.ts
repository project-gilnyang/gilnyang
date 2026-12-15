// ══════════════════════════════════════════════════════════════
// 👤 담당: A — HTTP 진입점
// 📍 이 파일: apps/server/src/health/health.controller.ts
// 🔨 상태: 기본 뼈대 작성(2026-12-15, 사용자 요청) — 배포 확인용 응답을 정식 모듈로 옮겼어요.
// 🔗 협력 및 연결 — health.module.ts, health.service.ts.
// 📚 근거 — 08 §2, docker-compose.yml `server.healthcheck`, infra/scripts/health-check.sh.
// ══════════════════════════════════════════════════════════════
//
// 🧭 헬스 체크가 뭐예요?
//    "서버가 살아 있나요?"에 답하는 주소예요. 사람이 아니라 Docker와 배포 스크립트가 불러요.
//    - 200 { status: 'ok' }            → 정상
//    - 503 { status: 'shutting_down' } → 종료 중 (graceful shutdown)
//
// 📍 주소가 왜 /health예요? (/api/v1/health가 아님)
//    Docker가 컨테이너 안에서 `http://127.0.0.1:4000/health`로 직접 불러요.
//    사용자 API 앞부분(/api/v1)에 넣지 않았기 때문에 web rewrites로 외부에 노출되지 않아요.
//    ⚠️ 주소를 바꾸면 docker-compose.yml과 infra/scripts/health-check.sh도 함께 바꿔야 해요.
//
// 📌 컨트롤러 규칙 (다른 도메인도 같아요)
//    컨트롤러는 요청을 받아 서비스에 넘기고 결과를 돌려주기만 해요.
//    판단·DB 접근은 서비스(또는 repository)에서 해요.
// ══════════════════════════════════════════════════════════════

import { Controller, Get } from '@nestjs/common';

import { HealthService, type HealthStatus } from './health.service.js';

// @Controller('health') → 이 클래스의 주소는 /health로 시작해요.
@Controller('health')
export class HealthController {
  // 생성자 매개변수에 타입을 적으면 NestJS가 HealthService를 자동으로 넣어 줘요 (의존성 주입).
  constructor(private readonly healthService: HealthService) {}

  // @Get() → GET /health
  @Get()
  check(): HealthStatus {
    return this.healthService.check();
  }
}
