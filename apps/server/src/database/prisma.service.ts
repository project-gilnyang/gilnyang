// ══════════════════════════════════════════════════════════════
// 👤 담당: A — Prisma 연결 수명주기
// 📍 이 파일: apps/server/src/database/prisma.service.ts
// 🔨 상태: 구현(2026-12-17) — DB 클라이언트 생성, 시작 시 연결 확인 로그, 종료 시 연결 닫기.
//          SSM 터널로 공용 개발 DB 연결 확인. /health의 DB 확인은 아직 없음(health.service.ts TODO).
// 🔗 협력 및 연결 — prisma.module.ts, config/env.validation.ts(DATABASE_URL), common/transaction/transaction.types.ts(Tx).
// 📚 근거 — 00 §5~7(종료 순서), 07(Prisma 8), 08(SSM 포트포워딩 접속).
//
// 🧭 사용법: 다른 서비스에서 PrismaService를 주입받아 this.prisma.db.orm.public.<모델>로 조회.
//    트랜잭션은 this.prisma.db.transaction(async (tx) => ...). 연결은 첫 조회 때 이루어짐.
//    db.transaction은 커밋 뒤에 afterCommit(tx, fn)을 실행하도록 감싸져 있어요(common/transaction/after-commit.ts).

import postgres, { type PostgresClient } from '@prisma/orm-postgres/runtime';
import postgis from '@prisma/orm-extension-postgis/runtime';
import contractJson from '../prisma/contract.json' with { type: 'json' };
import type { Contract } from '../prisma/contract.js';
import { contractFromJson } from '@prisma/orm-postgres/static';
import { ConfigService } from '@nestjs/config';
import { Injectable, Logger, OnModuleInit, type OnApplicationShutdown } from '@nestjs/common';
import type { Env } from '../config/env.validation.js';
import { enableAfterCommit } from '../common/transaction/after-commit.js';

const contract = contractFromJson<Contract>(contractJson);

@Injectable()
export class PrismaService implements OnModuleInit, OnApplicationShutdown {
  readonly db: PostgresClient<Contract>;
  private readonly logger = new Logger(PrismaService.name);

  constructor(config: ConfigService<Env, true>) {
    this.db = postgres<Contract>({
      contract,
      url: config.get('DATABASE_URL', { infer: true }),
      extensions: [postgis],
    });
    // db.transaction을 같은 모양으로 감싸서, 커밋 직후 afterCommit(tx, fn) 목록을 실행하게 해요(호출하는 쪽은 그대로).
    enableAfterCommit(this.db);
  }

  onModuleInit() {
    // DB 연결이 늦어져도 서버 시작은 그대로 진행
    void this.checkConnection();
  }

  private async checkConnection() {
    try {
      await this.db.orm.public.User.first(); // 첫 조회 때 실제로 접속해요
      this.logger.log('DB 연결 성공');
    } catch (error) {
      this.logger.error('DB 연결 실패', error); // throw 안 함
    }
  }

  //DB 조회 중에 서버가 끊길 경우 DB 작업을 다 마친 후에 서버가 닫히게 해주는 기능
  async onApplicationShutdown() {
    await this.db.close();
    this.logger.log('DB 연결 종료');
  }
}
