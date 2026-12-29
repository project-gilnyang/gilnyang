// ══════════════════════════════════════════════════════════════
// 👤 담당: E — NestJS DI 연결
// 📍 이 파일: apps/server/src/invite-codes/invite-codes.module.ts
// 🔨 상태: MY14·MY15 API 등록, D·A7에서 쓰는 InviteCodeService는 그대로 내보낸다.
// 🔗 협력 및 연결 — invite-codes.service.ts, invite-codes.repository.ts, notifications/notifications.module.ts
// 📚 근거 — 05 §6.8, 00 §6.5(계약 함수 표 — D 승급 A가 consume 호출).
//
// 쓰는 쪽(D GuardianModule)은 imports: [InviteCodesModule] 후 InviteCodeService를 주입받아요.
// 수호집사 평생 3개; A incrementInviteIssued 호출; 원자 consume; 발급자 알림 커밋 후.
// GET /api/v1/me/invite-codes | 가드 M, A, G, S | 내 코드 + 발급 수 (사용자 비공개)
// POST /api/v1/me/invite-codes | 가드 M, A, G, S | 발급 (평생 3개, A `incrementInviteIssued`)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `InviteCodeService.consume(tx, code, userId)` | 코드 원자 사용 | **함수 안**: 발급자 `INVITE_USED` (수호집사 코드만) | D 승급 A
import { Module } from '@nestjs/common';

import { NotificationsModule } from '../notifications/notifications.module.js';
import { UsersModule } from '../users/users.module.js';
import { InviteCodesController } from './invite-codes.controller.js';
import { MyInviteCodesService } from './my-invite-codes.service.js';
import { InviteCodesRepository } from './invite-codes.repository.js';
import { InviteCodeService } from './invite-codes.service.js';

@Module({
  imports: [NotificationsModule, UsersModule],
  controllers: [InviteCodesController],
  providers: [InviteCodeService, InviteCodesRepository, MyInviteCodesService],
  exports: [InviteCodeService],
})
export class InviteCodesModule {}
