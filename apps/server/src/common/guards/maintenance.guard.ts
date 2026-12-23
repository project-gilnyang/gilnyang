// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 503 점검; 예외 경로 유지
// 📍 이 파일: apps/server/src/common/guards/maintenance.guard.ts
// 🔨 상태: 구현(2026-12-20) — `maintenance_settings`를 읽어 점검 중이면 503. `GET /maintenance`는 2026-12-22에 만들었고(maintenance/), 점검 설정 API(A5)는 아직 없어요.
// 🔗 협력 및 연결 — database/prisma.service.ts, common/filters/http-exception.filter.ts(추가 필드를 그대로 내보냄).
// 📚 근거 — 01 §3.2(maintenanceGuard·점검 가드 예외), §7(`GET /maintenance`), ERD maintenance_settings(행 1개, id = 1).
// ══════════════════════════════════════════════════════════════
//
// 🧭 이 파일이 하는 일 (약어 M)
//    서비스 점검 중이면 사용자 API를 503으로 막아요. 프론트의 인터셉터가 503 MAINTENANCE를 받으면 점검 화면(㊽-1)을 띄워요.
//
//      점검 설정 없음·`is_active = false`  → 통과
//      `is_active = true`                  → 503 { code: 'MAINTENANCE', startAt, endAt, message }
//
//    ⚠️ 점검 중에도 통과해야 하는 요청(정책 01 §3.2)
//      - `GET /api/v1/maintenance`   점검 여부 조회. 막으면 프론트가 "점검이 끝났는지" 알 수 없어요.
//      - `/api/admin/v1/*` 전체       점검을 켜고 끄는 운영자가 막히면 안 돼요.
//    이 예외는 요청 주소로 판단해요(어느 컨트롤러에 붙었든 같게 동작).
//
//    시각은 한국 시간(KST, `+09:00`)으로 내보내요. 비어 있으면 `null`이에요. `message`가 비어 있으면
//    공통 필터가 상태(503)별 기본 문구를 넣어요.
//    성능: 요청마다 DB 1행을 읽어요. 지금은 단순함을 택했고, 부담이 되면 짧게 캐시해요(미검증).
//
// 📌 사용법: 사용자 API의 맨 앞에 붙여요 — `@UseGuards(MaintenanceGuard, AuthGuard, ...)`.

import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Request } from 'express';
import { ERROR_CODE, toKst } from '@gilnyang/shared';
import { PrismaService } from '../../database/prisma.service.js';

//어드민이 작동하는 서버 점검 중에도 통과 시킬 엔드포인트 상수
const MAINTENANCE_PATH = '/api/v1/maintenance';
const ADMIN_API_PREFIX = '/api/admin/v1';

/** 점검 중에도 통과시킬 요청인지 확인해요. 끝의 `/`는 무시해요. */
function isExempt(request: Request): boolean {
  const path = request.path.replace(/\/+$/, '');
  if (request.method === 'GET' && path === MAINTENANCE_PATH) {
    return true;
  }
  return path === ADMIN_API_PREFIX || path.startsWith(`${ADMIN_API_PREFIX}/`);
}

@Injectable()
export class MaintenanceGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    if (isExempt(request)) {
      return true;
    }

    // 점검 설정은 항상 id = 1인 행 하나예요.
    const setting = await this.prisma.db.orm.public.MaintenanceSetting.first({ id: 1 });
    if (!setting?.isActive) {
      return true;
    }

    throw new ServiceUnavailableException({
      code: ERROR_CODE.MAINTENANCE,
      startAt: setting.startAt ? toKst(setting.startAt).format() : null,
      endAt: setting.endAt ? toKst(setting.endAt).format() : null,
      message: setting.message,
    });
  }
}
