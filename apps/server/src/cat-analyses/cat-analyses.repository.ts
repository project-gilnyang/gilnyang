// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 데이터 접근 계층 (`cat_analyses`)
// 📍 이 파일: apps/server/src/cat-analyses/cat-analyses.repository.ts
// 🔨 상태: Level 2 스텁 — A PrismaService 구현 후 실제 쿼리 연결 필요.
// 🔗 협력 및 연결 — cat-analyses.service.ts, cat-analyses.scheduler.ts.
// 📚 근거 — 02 §6.3·§10, ERD cat_analyses.
// ══════════════════════════════════════════════════════════════

import { Injectable, NotImplementedException } from '@nestjs/common';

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
  // TODO(A): constructor(private readonly prisma: PrismaService) {}

  async createPending(data: {
    userId: number;
    sourceImageUrl: string;
    imageHash: string;
    isFieldVerified: boolean;
    expiresAt: Date;
  }): Promise<CatAnalysisRecord> {
    void data;
    throw new NotImplementedException('CatAnalysesRepository.createPending is not implemented yet');
  }

  async findByIdAndUser(analysisId: string, userId: number): Promise<CatAnalysisRecord | null> {
    void [analysisId, userId];
    throw new NotImplementedException(
      'CatAnalysesRepository.findByIdAndUser is not implemented yet',
    );
  }

  async expireActiveByUser(userId: number, now: Date): Promise<void> {
    void [userId, now];
    throw new NotImplementedException(
      'CatAnalysesRepository.expireActiveByUser is not implemented yet',
    );
  }

  async markCancelled(analysisId: string, userId: number, now: Date): Promise<boolean> {
    void [analysisId, userId, now];
    throw new NotImplementedException('CatAnalysesRepository.markCancelled is not implemented yet');
  }

  // 참고: stage는 현재 ERD cat_analyses 컬럼에 없으므로 인메모리 상태로 관리한다.

  async markResult(
    analysisId: string,
    data: Partial<CatAnalysisRecord> & { status: AnalysisStatus },
  ): Promise<void> {
    void [analysisId, data];
    throw new NotImplementedException('CatAnalysesRepository.markResult is not implemented yet');
  }

  async findExpiredUnused(now: Date): Promise<CatAnalysisRecord[]> {
    void now;
    throw new NotImplementedException(
      'CatAnalysesRepository.findExpiredUnused is not implemented yet',
    );
  }

  async deleteByIds(ids: string[]): Promise<void> {
    void ids;
    throw new NotImplementedException('CatAnalysesRepository.deleteByIds is not implemented yet');
  }
}
