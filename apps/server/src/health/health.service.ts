// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 비즈니스 정책
// 📍 이 파일: apps/server/src/health/health.service.ts
// 🔨 상태: 기본 뼈대 작성(2026-12-15, 사용자 요청) — 종료 중 여부만 확인해요. DB 확인은 TODO예요.
// 🔗 협력 및 연결 — health.controller.ts, health.module.ts, common/lifecycle/graceful-shutdown.ts.
// 📚 근거 — 08 §2, docker-compose.yml `server.healthcheck`.
// ══════════════════════════════════════════════════════════════
//
// 🧭 서비스가 하는 일
//    "서버 상태가 괜찮은가?"를 판단해요. 컨트롤러는 이 결과를 그대로 돌려줘요.
//
// 📌 @Injectable()이 붙은 클래스는 NestJS가 하나만 만들어 필요한 곳에 넣어 줘요.
//    직접 `new HealthService()`로 만들지 않아요.
// ══════════════════════════════════════════════════════════════

import { Injectable, ServiceUnavailableException } from '@nestjs/common';

import { isShuttingDown } from '../common/lifecycle/graceful-shutdown.js';

/** 헬스 체크 응답 모양 */
export interface HealthStatus {
  status: 'ok';
}

@Injectable()
export class HealthService {
  check(): HealthStatus {
    // 종료 중이면 503을 돌려줘서 "곧 꺼질 서버"라고 알려요.
    // ServiceUnavailableException을 던지면 NestJS가 HTTP 503 응답으로 바꿔 줘요.
    if (isShuttingDown()) {
      throw new ServiceUnavailableException({ status: 'shutting_down' });
    }

    // TODO(A): PrismaService로 `SELECT 1`을 실행해 DB 연결도 확인해요.
    //          ⚠️ DB가 잠깐 느려도 Docker가 server를 unhealthy로 보지 않도록,
    //             짧은 제한 시간과 실패 처리 방식을 팀과 정해요.
    return { status: 'ok' };
  }
}
