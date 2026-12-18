import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DevController } from './login-as.controller.js';
import { DevService } from './login-as.service.js';

@Module({
  imports: [AuthModule],
  controllers: [DevController],
  providers: [DevService],
})
export class DevModule {}
