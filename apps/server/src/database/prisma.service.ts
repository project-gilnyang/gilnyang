// ══════════════════════════════════════════════════════════════
// 👤 담당: A — Prisma 연결 수명주기
// 📍 이 파일: apps/server/src/database/prisma.service.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — prisma.module.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: Prisma 스키마 병합 (✅ 2026.12.04)
//
// 00 §5~7, 06 §1 기준. 미구현 상태에서 요청 허용하지 말 것.

import postgres, { type PostgresClient } from '@prisma/orm-postgres/runtime';
import postgis from '@prisma/orm-extension-postgis/runtime';
import contractJson from '../prisma/contract.json' with { type: 'json' };
import type { Contract } from '../prisma/contract.js';
import { contractFromJson } from '@prisma/orm-postgres/static';
import { ConfigService } from '@nestjs/config';
import { Injectable, Logger, OnModuleInit, type OnApplicationShutdown } from '@nestjs/common';
import type { Env } from '../config/env.validation.js';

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
  }
}
