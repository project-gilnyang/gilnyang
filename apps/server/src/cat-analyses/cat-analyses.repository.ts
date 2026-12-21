// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 데이터 접근 계층 (`cat_analyses`)
// 📍 이 파일: apps/server/src/cat-analyses/cat-analyses.repository.ts
// 🔨 상태: PrismaService 연동 완료 — 실 DB 통합 테스트는 별도 검증 필요.
// 🔗 협력 및 연결 — cat-analyses.service.ts, cat-analyses.scheduler.ts, database/prisma.service.ts.
// 📚 근거 — 02 §6.3·§10, ERD cat_analyses.
// ══════════════════════════════════════════════════════════════

import { Injectable } from '@nestjs/common';

import { PrismaService } from '../database/prisma.service.js';
import type { AnalysisStatus } from './dto/get-cat-analyses-analysisid.dto.js';

export interface CatAnalysisRecord {
  id: string;
  userId: number;
  status: AnalysisStatus;
  sourceImageUrl: string;
  imageHash: string;
  isFieldVerified: boolean;
  cutoutImageUrl: string | null;
  artBgUrl: string | null;
  bodyBgUrl: string | null;
  suggestedName: string | null;
  suggestedCoatCode: string | null;
  suggestedAttribute: string | null;
  suggestedEarCut: string | null;
  suggestedNote: string | null;
  usedAt: Date | null;
  expiresAt: Date;
}

@Injectable()
export class CatAnalysesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createPending(data: {
    userId: number;
    sourceImageUrl: string;
    imageHash: string;
    isFieldVerified: boolean;
    expiresAt: Date;
  }): Promise<CatAnalysisRecord> {
    return this.prisma.db.orm.public.CatAnalysis.create({
      userId: data.userId,
      status: 'PROCESSING',
      sourceImageUrl: data.sourceImageUrl,
      imageHash: data.imageHash,
      isFieldVerified: data.isFieldVerified,
      expiresAt: data.expiresAt,
    });
  }

  async findByIdAndUser(analysisId: string, userId: number): Promise<CatAnalysisRecord | null> {
    return this.prisma.db.orm.public.CatAnalysis.where({ id: analysisId, userId }).first();
  }

  async expireActiveByUser(userId: number, now: Date): Promise<void> {
    await this.prisma.db.orm.public.CatAnalysis.where({ userId, status: 'PROCESSING' })
      .where((c) => c.usedAt.isNull())
      .updateAndCount({ expiresAt: now });
  }

  async markCancelled(analysisId: string, userId: number, now: Date): Promise<boolean> {
    const updatedCount = await this.prisma.db.orm.public.CatAnalysis.where({
      id: analysisId,
      userId,
    })
      .where((c) => c.usedAt.isNull())
      .updateAndCount({ expiresAt: now });
    return updatedCount > 0;
  }

  // 참고: stage는 현재 ERD cat_analyses 컬럼에 없으므로 인메모리 상태로 관리한다.

  async markResult(
    analysisId: string,
    data: Partial<CatAnalysisRecord> & { status: AnalysisStatus },
  ): Promise<void> {
    await this.prisma.db.orm.public.CatAnalysis.where({ id: analysisId }).update(data);
  }

  /** 아직 PROCESSING인 행만 FAILED_ERROR로 바꾼다. 이미 끝난 결과는 덮어쓰지 않는다. */
  async failIfProcessing(analysisId: string, userId: number): Promise<void> {
    await this.prisma.db.orm.public.CatAnalysis.where({
      id: analysisId,
      userId,
      status: 'PROCESSING',
    }).updateAndCount({ status: 'FAILED_ERROR' });
  }

  async findExpiredUnused(now: Date): Promise<CatAnalysisRecord[]> {
    return this.prisma.db.orm.public.CatAnalysis.where((c) => c.usedAt.isNull())
      .where((c) => c.expiresAt.lte(now))
      .all();
  }

  /**
   * Cron ④ 이중 확인 (02 §10): 주어진 이미지 URL 중 cats가 쓰고 있는 것만 돌려줘요.
   * used_at이 비어 있어도 카드가 같은 이미지를 쓰고 있으면 지우면 안 돼요.
   */
  async findReferencedImageUrls(urls: string[]): Promise<Set<string>> {
    const referenced = new Set<string>();
    if (urls.length === 0) {
      return referenced;
    }
    const [byCutout, byArt, byBody] = await Promise.all([
      this.prisma.db.orm.public.Cat.where((c) => c.cutoutImageUrl.in(urls))
        .select('cutoutImageUrl')
        .all(),
      this.prisma.db.orm.public.Cat.where((c) => c.artBgUrl.in(urls))
        .select('artBgUrl')
        .all(),
      this.prisma.db.orm.public.Cat.where((c) => c.bodyBgUrl.in(urls))
        .select('bodyBgUrl')
        .all(),
    ]);
    for (const row of byCutout) referenced.add(row.cutoutImageUrl);
    for (const row of byArt) if (row.artBgUrl) referenced.add(row.artBgUrl);
    for (const row of byBody) if (row.bodyBgUrl) referenced.add(row.bodyBgUrl);
    return referenced;
  }

  async deleteByIds(ids: string[]): Promise<void> {
    if (ids.length === 0) {
      return;
    }
    await this.prisma.db.orm.public.CatAnalysis.where((c) => c.id.in(ids)).deleteAndCount();
  }
}
