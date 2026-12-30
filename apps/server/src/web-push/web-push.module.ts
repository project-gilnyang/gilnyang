// ══════════════════════════════════════════════════════════════
// 👤 담당: A — NestJS DI 연결
// 📍 이 파일: apps/server/src/web-push/web-push.module.ts
// 🔨 상태: 구현(2026-12-30)
// 🔗 협력 및 연결 — web-push.controller.ts, web-push.repository.ts, web-push.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// Controller와 Provider 등록, 필요한 서비스만 export. 순환 의존성 검토.
// endpoint UPSERT; 로그아웃 시 해당 브라우저 구독 삭제.
// POST /api/v1/me/push-subscriptions | 가드 M, A, S | 웹 푸시 구독 (`endpoint` UPSERT)
// DELETE /api/v1/me/push-subscriptions | 가드 M, A | 구독 삭제
// PATCH /api/v1/me/push-setting | 가드 M, A, S | 알림 받기 켜기 · 끄기
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `afterCommit(tx, fn)` | 커밋 후 실행 등록 | — | 전원
// `NotificationService.notify(...)` | 알림함 저장 (+ 웹 푸시) | — | 전원
// `NotificationService.sendNoticePush(...)` | 공지 웹 푸시만 | — | E `A4`
// `UserService.promote(tx, userId, type)` | 수호집사로 · `promoted_at` · `promotion_type` | 없음 | D 승급 A · D `approve`
// `UserService.nextCatalogNo(tx, userId)` | 도감 번호 원자 +1 | 없음 | B
// `UserService.incrementInviteIssued(tx, userId)` | 초대 코드 평생 발급 수 +1 (`CHECK 0..3`) | 없음 | E 초대 코드 발급
// `UserService.suspend` / `unsuspend(tx, userId)` | 정지 · 해제 | 없음 | A `A3`

import { Module } from '@nestjs/common';
import { WebPushController } from './web-push.controller.js';
import { WebPushRepository } from './web-push.repository.js';
import { WebPushSender } from './web-push.sender.js';
import { WebPushService } from './web-push.service.js';

// 🧭 이 모듈이 하는 일: web-push 폴더의 부품을 NestJS에 등록해요. 참고: notifications.module.ts

@Module({
  controllers: [WebPushController],
  providers: [WebPushRepository, WebPushSender, WebPushService],
  exports: [WebPushService],
})
export class WebPushModule {}
