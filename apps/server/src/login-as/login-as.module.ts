import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DevController } from './login-as.controller.js';
import { DevService } from './login-as.service.js';
// TODO: DevController, DevService를 import하고 @Module에 등록하세요.
//   imports: [AuthModule]  (TokenService·CookieService를 쓰려면 필요해요)
@Module({
  imports: [AuthModule],
  controllers: [DevController],
  providers: [DevService],
})
export class DevModule {}
