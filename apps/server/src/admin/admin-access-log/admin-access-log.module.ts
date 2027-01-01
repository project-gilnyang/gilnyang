// 어드민 접속기록 모듈 (D21): 어드민 API(/api/admin/v1/*) 전체에 접속기록 미들웨어를 연결
//
// 이 모듈은 컨트롤러(주소)가 없으므로 RouterModule의 ADMIN_API_MODULES에 넣지 않고,
// app.module.ts의 imports에만 등록 (StorageCleanupModule과 같은 방식).

import { Module, RequestMethod, type MiddlewareConsumer, type NestModule } from '@nestjs/common';

import { AdminAccessLogMiddleware } from './admin-access-log.middleware.js';
import { AdminAccessLogSender } from './admin-access-log.sender.js';
import { AdminAccessLogService } from './admin-access-log.service.js';

@Module({
  // service(모으기), sender(전송)는 이 모듈 안에서만 사용. 미들웨어는 Nest가 이 모듈 안에서 만들어 service를 주입함.
  providers: [AdminAccessLogService, AdminAccessLogSender],
})
export class AdminAccessLogModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(AdminAccessLogMiddleware)
      // 어드민 API 전체. RouterModule이 붙이는 앞부분(app.module.ts의 'api/admin/v1')과 같아야 함.
      // '{/*path}'는 /api/admin/v1 자체와 그 아래 모든 주소(없는 주소 포함)를 뜻함. (Express 5 문법)
      // 사용자 API(/api/v1/*)는 포함하지 않음.
      .forRoutes({ path: '/api/admin/v1{/*path}', method: RequestMethod.ALL });
  }
}
