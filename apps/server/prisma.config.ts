// ══════════════════════════════════════════════════════════════
// 👤 담당: A — Prisma 버전 확정 후 구성
// 📍 이 파일: apps/server/prisma.config.ts
// 🔨 상태: Prisma 8 설정 골격 — contract 작성·DB 연결·마이그레이션은 담당자 검증 필요.
// 🔗 협력 및 연결 — Dockerfile, jest.config.ts, package.json, tsconfig.json. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: Prisma 스키마 병합 (✅ 2026.12.04)
//
// Prisma 8(prisma 8.0.0-rc.42, @prisma/orm-postgres 8.0.0-rc.28) 설정이에요.
// - Prisma 8 표준 구조를 따라요(경로는 이 파일 위치 apps/server 기준).
//   · src/prisma/contract.prisma  데이터 계약 원본 (contract.json·contract.d.ts가 옆에 생성돼요)
//   · migrations/                  마이그레이션 (prisma migration plan이 migrations/app/에 만들어요)
// - PostgreSQL 15+(정책 08) 기준 capability를 요구해요.
// - DATABASE_URL을 이 파일에 직접 쓰지 않아요. 로컬은 .env.development, 컨테이너는 env_file로 주입돼요.
import { existsSync } from 'node:fs';
import postgis from '@prisma/orm-extension-postgis/control';
import { defineConfig as ormConfig, postgres15, postgresDriver } from '@prisma/orm-postgres/config';
import { definePrismaConfig } from 'prisma/config';

// 로컬 개발용 .env.development를 Node 내장 기능으로 읽어요(dotenv 미사용). 파일이 없으면(컨테이너 등) 건너뛰어요.
if (existsSync('.env.development')) {
  process.loadEnvFile('.env.development');
}

// 타입을 직접 적어요: ESM에서는 추론된 타입이 pnpm 내부 경로를 가리켜 TS2883 오류가 나요.
const config: ReturnType<typeof definePrismaConfig> = definePrismaConfig({
  orm: ormConfig({
    contract: {
      path: './src/prisma/contract.prisma',
      requiredCapabilities: [...postgres15, ...postgresDriver],
    },
    // PostGIS(정책 03의 3km 조회). 확장 설치 마이그레이션은 migrations/ 아래에 따로 생성돼요.
    extensions: [postgis],
    db: { connection: process.env['DATABASE_URL'] },
  }),
});

export default config;
