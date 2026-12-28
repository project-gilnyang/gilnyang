// 담당 E · A2 조회는 E, 심사 처리는 D, 증빙 사진 서명은 B
import { Module } from '@nestjs/common';
import { GuardianModule } from '../../guardian/guardian.module.js';
import { UploadsModule } from '../../uploads/uploads.module.js';
import { AdminGuardianApplicationsController } from './guardian-applications.controller.js';
import { AdminGuardianApplicationsRepository } from './guardian-applications.repository.js';
import { AdminGuardianApplicationsService } from './guardian-applications.service.js';

@Module({
  imports: [GuardianModule, UploadsModule],
  controllers: [AdminGuardianApplicationsController],
  providers: [AdminGuardianApplicationsRepository, AdminGuardianApplicationsService],
})
export class AdminGuardianApplicationsModule {}
