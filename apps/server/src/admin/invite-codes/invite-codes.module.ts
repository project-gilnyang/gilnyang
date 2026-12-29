// 담당 E · A7 운영자 초대 코드
import { Module } from '@nestjs/common';
import { InviteCodesModule } from '../../invite-codes/invite-codes.module.js';
import { AdminInviteCodesController } from './invite-codes.controller.js';
import { AdminInviteCodesService } from './invite-codes.service.js';
import { AdminInviteCodesRepository } from './invite-codes.repository.js';

@Module({
  imports: [InviteCodesModule],
  controllers: [AdminInviteCodesController],
  providers: [AdminInviteCodesRepository, AdminInviteCodesService],
})
export class AdminInviteCodesModule {}
