// ══════════════════════════════════════════════════════════════
// 👤 담당: A — NestJS DI 연결 (어드민 사용자 관리 `A3`)
// 📍 이 파일: apps/server/src/admin/users/users.module.ts
// 🔨 상태: 구현(2026-12-26)
// 🔗 협력 및 연결 — users.controller.ts, users.service.ts, users.repository.ts,
//    users/users.module.ts(`UsersService.suspend`·`unsuspend`), feeding-sos/feeding-sos.module.ts(`SosService`)
// 📚 근거 — 01 §7.2(`A3`), 00 §6.5
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일: 컨트롤러·서비스·repository를 묶고, 정지에 쓰는 다른 모듈의 서비스를 가져와요.
//   - `UsersModule`(A): 정지·해제 함수
//   - `FeedingSosModule`(D): 요청 SOS 마감·수락 SOS 재오픈 함수
//   `PrismaService`는 전역 모듈이라 따로 가져오지 않아요.
import { Module } from '@nestjs/common';
import { FeedingSosModule } from '../../feeding-sos/feeding-sos.module.js';
import { UsersModule } from '../../users/users.module.js';
import { AdminUsersController } from './users.controller.js';
import { AdminUsersRepository } from './users.repository.js';
import { AdminUsersService } from './users.service.js';

@Module({
  imports: [UsersModule, FeedingSosModule],
  controllers: [AdminUsersController],
  providers: [AdminUsersService, AdminUsersRepository],
})
export class AdminUsersModule {}
