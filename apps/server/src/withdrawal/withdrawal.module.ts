// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 회원 탈퇴 전용 module
// 📍 이 파일: apps/server/src/withdrawal/withdrawal.module.ts
// 🔨 상태: 구현(2026-12-29)
// 📚 근거 — 00 §6.5(탈퇴 전용 module), 01 §6.7
//
// B·C·D·E의 module이 내보낸 서비스를 가져다 써요. 다른 module은 이 module을 import하지 않아요(순환 방지).
// ══════════════════════════════════════════════════════════════

import { Module } from '@nestjs/common';
import { CatsModule } from '../cats/cats.module.js';
import { FeedingSosModule } from '../feeding-sos/feeding-sos.module.js';
import { FeedingSpotsModule } from '../feeding-spots/feeding-spots.module.js';
import { GuardianModule } from '../guardian/guardian.module.js';
import { NeighborhoodsModule } from '../neighborhoods/neighborhoods.module.js';
import { NoticesModule } from '../notices/notices.module.js';
import { UploadsModule } from '../uploads/uploads.module.js';
import { WithdrawalController } from './withdrawal.controller.js';
import { WithdrawalRepository } from './withdrawal.repository.js';
import { WithdrawalService } from './withdrawal.service.js';

@Module({
  imports: [
    CatsModule,
    FeedingSpotsModule,
    FeedingSosModule,
    NoticesModule,
    NeighborhoodsModule,
    GuardianModule,
    UploadsModule,
  ],
  controllers: [WithdrawalController],
  providers: [WithdrawalService, WithdrawalRepository],
})
export class WithdrawalModule {}
