// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 루트 모듈, ScheduleModule 등록
// 📍 이 파일: apps/server/src/app.module.ts
// 🔨 상태: 기본 뼈대 작성(2026-12-15) — 주소 앞부분 구조와 헬스 체크만 연결했어요.
//          도메인 모듈은 각 담당자가 구현한 뒤 아래 목록에 추가해요.
//          업로드 정리 Cron 모듈(주소 없음) 등록(2026-12-31, D).
// 🔗 협력 및 연결 — main.ts, health/health.module.ts, 각 도메인 *.module.ts.
// 📚 근거 — 00 §5~7, 06 §1.1·§1.6, 08 §7.
// ══════════════════════════════════════════════════════════════
//
// 🧭 루트 모듈이 뭐예요?
//    NestJS 앱의 "목차"예요. 여기에 import된 모듈만 앱에 포함돼요.
//    모듈을 만들어도 여기에 추가하지 않으면 그 API 주소는 404가 나요.
//
// 🌐 주소 앞부분은 여기서 한 번에 붙여요 (06 §1.1)
//    | 목록                | 붙는 앞부분        | 예시                                 |
//    | ------------------- | ------------------ | ------------------------------------ |
//    | USER_API_MODULES    | /api/v1            | @Controller('cats') → /api/v1/cats   |
//    | ADMIN_API_MODULES   | /api/admin/v1      | @Controller('users') → /api/admin/v1/users |
//    | HealthModule (단독) | 없음               | /health (Docker 헬스 체크 전용)      |
//
//    👉 컨트롤러에는 06 문서 표의 주소를 그대로 써요. `/api/v1`을 직접 쓰지 않아요.
//       예) 06 §2.2 `GET /cats/:catId` → @Controller('cats') + @Get(':catId')
//
// ⚠️ 주의
//    - 같은 앞부분에서 `/cats/mine`처럼 고정 주소는 `/cats/:catId`보다 먼저 등록해요 (06 §1.6).
//    - 사용자 API는 점검 중 503, 어드민 API는 점검 제외예요. 가드는 각 컨트롤러에 붙여요 (06 §1.2).
// ══════════════════════════════════════════════════════════════

import { Module, type Type } from '@nestjs/common';
import { RouterModule } from '@nestjs/core';

import { HealthModule } from './health/health.module.js';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { CatAnalysesModule } from './cat-analyses/cat-analyses.module.js';
import { CatsModule } from './cats/cats.module.js';
import { envSchema } from './config/env.validation.js';
import { PrismaModule } from './database/prisma.module.js';
import { UploadsModule } from './uploads/uploads.module.js';
import { AuthModule } from './auth/auth.module.js';
import { DevModule } from './login-as/login-as.module.js';
import { AdminAuthModule } from './admin/auth/auth.module.js';
import { AdminDevModule } from './admin/login-as/login-as.module.js';
import { CareLogsModule } from './care-logs/care-logs.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { UsersModule } from './users/users.module.js';
import { WithdrawalModule } from './withdrawal/withdrawal.module.js';
import { MapModule } from './map/map.module.js';
import { FeedingSpotsModule } from './feeding-spots/feeding-spots.module.js';
import { NeighborhoodsModule } from './neighborhoods/neighborhoods.module.js';
import { FeedingSosModule } from './feeding-sos/feeding-sos.module.js';
import { GuardianModule } from './guardian/guardian.module.js';
import { MaintenanceModule } from './maintenance/maintenance.module.js';
import { InviteCodesModule } from './invite-codes/invite-codes.module.js';
import { NoticesModule } from './notices/notices.module.js';
import { AdminMaintenanceModule } from './admin/maintenance/maintenance.module.js';
import { AdminAccessLogModule } from './admin/admin-access-log/admin-access-log.module.js';
import { AdminUsersModule } from './admin/users/users.module.js';
import { AdminContentsModule } from './admin/contents/contents.module.js';
import { AdminInviteCodesModule } from './admin/invite-codes/invite-codes.module.js';
import { AdminGuardianApplicationsModule } from './admin/guardian-applications/guardian-applications.module.js';
import { AdminNoticesModule } from './admin/notices/notices.module.js';
import { WebPushModule } from './web-push/web-push.module.js';
import { StorageCleanupModule } from './storage-cleanup/storage-cleanup.module.js';

/**
 * 사용자 앱 API 모듈 (`gilnyang.com/api/v1/*`, 06 §2).
 * 모듈을 구현하면 주석을 풀어 추가해요. 담당자는 06 §0 표를 따라요.
 */
const USER_API_MODULES: Type[] = [
  // ── A: 인증 · 회원 · 알림 · 웹 푸시 · 점검
  WebPushModule,
  UsersModule,
  AuthModule,
  NotificationsModule,
  MaintenanceModule,
  // 탈퇴는 B·C·D·E module을 가져다 써서 A 목록의 맨 끝에 둬요(다른 module은 이 module을 import하지 않아요)
  WithdrawalModule,
  // ── B: 공용 업로드 · 도감 · AI · 고양이 상세 · 안부
  UploadsModule,
  CatAnalysesModule,
  CatsModule,
  // ── C: 지도 · 밥자리 · 동네
  MapModule,
  FeedingSpotsModule,
  NeighborhoodsModule,
  // ── D: 급식 SOS · 돌봄 일지 · 승급
  CareLogsModule,
  FeedingSosModule,
  GuardianModule,
  // ── E: 공지 · 초대 코드
  NoticesModule,
  InviteCodesModule,
];

/**
 * 어드민 API 모듈 (`admin.gilnyang.com/api/admin/v1/*`, 06 §3).
 * 파일 위치는 apps/server/src/admin/<기능>/ 이에요.
 * 사용자 API와 클래스 이름이 겹치면 import할 때 별칭을 붙여요.
 *   예) import { UsersModule as AdminUsersModule } from './admin/users/users.module.js';
 */
const ADMIN_API_MODULES: Type[] = [
  // ── A: 어드민 로그인(A1) · 회원 관리(A3) · 점검 설정(A5)
  AdminAuthModule,
  AdminMaintenanceModule,
  AdminUsersModule,
  // ── C: 콘텐츠 관리(A6)
  AdminContentsModule,
  // ── D·E: 승급 신청(A2 — 화면 E, 승인/반려 D)
  AdminGuardianApplicationsModule,
  // ── E: 공지(A4) · 초대 코드(A7)
  AdminNoticesModule,
  AdminInviteCodesModule,
];

// 개발용 로그인 모듈은 운영(NODE_ENV=production)이 아닐 때만 등록, 운영에서는 라우트 생성 X (01 §6.1).
// 운영의 NODE_ENV는 Dockerfile·compose가 프로세스 환경변수로 넣으므로 이 시점에 읽을 수 있음.
// 개발의 NODE_ENV는 .env.development에 있어 ConfigModule이 나중에 읽으므로, 값이 없으면 개발로 취급.
const DEV_USER_MODULES: Type[] = process.env.NODE_ENV === 'production' ? [] : [DevModule];
const DEV_ADMIN_MODULES: Type[] = process.env.NODE_ENV === 'production' ? [] : [AdminDevModule];

// Swagger 문서에 넣을 모듈 묶음(common/swagger/swagger.ts). 위 목록에 모듈을 추가하면 자동 반영돼요.
export const SWAGGER_MODULES = {
  user: [...USER_API_MODULES, ...DEV_USER_MODULES],
  admin: [...ADMIN_API_MODULES, ...DEV_ADMIN_MODULES],
};

@Module({
  imports: [
    // ── 앱 전체 공통 모듈 (주소 없음)
    // 요청 제한(`@nestjs/throttler`)은 앱 전체가 아니라 어드민 로그인 모듈에만 있어요(admin/auth/auth.module.ts, 01 §7).
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env.development', //환경변수 파일의 경로 입력
      validationSchema: envSchema, //환경변수 검사 규칙
    }),
    PrismaModule,

    // Cron ①~④ 실행 준비 (00 §7). 각 담당자는 @Cron을 쓰는 서비스만 만들면 돼요.
    // 모든 @Cron에 timeZone: 'Asia/Seoul'을 넣어요. server 컨테이너는 1개로 유지해요 (08 §7, 중복 실행 방지).
    ScheduleModule.forRoot(),

    // ── 헬스 체크 (/health, 앞부분 없음)
    HealthModule,

    // ── API 모듈: imports에도 넣어야 앱에 포함되고, RouterModule이 주소 앞부분을 붙여요.
    ...USER_API_MODULES,
    ...DEV_USER_MODULES, // 개발용: 운영에서는 빈 배열
    ...ADMIN_API_MODULES,
    ...DEV_ADMIN_MODULES, // 개발용: 운영에서는 빈 배열
    // ── 업로드 정리 Cron (주소 없음, 운영에서만 실행 — storage-cleanup.scheduler.ts)
    //    API 모듈 뒤에 둬요. 앞에 두면 Swagger 경로 순서가 바뀌어 생성물이 불필요하게 달라져요.
    StorageCleanupModule,
    // ── 어드민 접속기록 (주소 없음, 어드민 API 요청마다 CloudWatch에 기록 — admin-access-log, D21)
    //    컨트롤러가 없어 RouterModule에는 넣지 않고, 모듈 안에서 /api/admin/v1/* 에 미들웨어를 연결해요.
    AdminAccessLogModule,
    RouterModule.register([
      { path: 'api/v1', children: [...USER_API_MODULES, ...DEV_USER_MODULES] },
      { path: 'api/admin/v1', children: [...ADMIN_API_MODULES, ...DEV_ADMIN_MODULES] },
    ]),
  ],
})
export class AppModule {}
