import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { AdminDevController } from './login-as.controller.js';
import { AdminDevService } from './login-as.service.js';

@Module({
  imports: [AuthModule],
  controllers: [AdminDevController],
  providers: [AdminDevService],
})
export class AdminDevModule {}
