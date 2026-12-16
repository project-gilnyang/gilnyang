// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 비즈니스 정책 (AI 분석 파이프라인 · 폴링 · 취소)
// 📍 이 파일: apps/server/src/cat-analyses/cat-analyses.service.ts
// 🔨 상태: Level 2 스텁 — 비동기 파이프라인(60초 상한, 1인 1작업) 구현 필요.
// 🔗 협력 및 연결 — cat-analyses.controller.ts, cat-analyses.repository.ts, cat-analysis-pipeline.adapters.ts, uploads/.
// 📚 근거 — 02 §6.2·§6.3·§6.4·§6.5, 06 §2.1.
// ══════════════════════════════════════════════════════════════

import { Injectable, NotImplementedException } from '@nestjs/common';

import { S3StorageService } from '../uploads/s3-storage.service.js';
import type { UploadedImageFile } from '../uploads/uploads.service.js';
import {
  BriaBackgroundClient,
  CutoutNormalizer,
  GeminiImageClient,
  GeminiVisionClient,
} from './cat-analysis-pipeline.adapters.js';
import { CatAnalysesRepository } from './cat-analyses.repository.js';
import type { GetCatAnalysisResponseDto } from './dto/get-cat-analyses-analysisid.dto.js';
import type { PostCatAnalysisCancelResponseDto } from './dto/post-cat-analyses-analysisid-cancel.dto.js';
import type {
  PostCatAnalysesDto,
  PostCatAnalysesResponseDto,
} from './dto/post-cat-analyses.dto.js';

@Injectable()
export class CatAnalysesService {
  constructor(
    private readonly repository: CatAnalysesRepository,
    private readonly s3Storage: S3StorageService,
    private readonly visionClient: GeminiVisionClient,
    private readonly briaClient: BriaBackgroundClient,
    private readonly cutoutNormalizer: CutoutNormalizer,
    private readonly imageClient: GeminiImageClient,
  ) {}

  async startAnalysis(
    userId: number,
    file: UploadedImageFile | undefined,
    dto: PostCatAnalysesDto,
  ): Promise<PostCatAnalysesResponseDto> {
    void [userId, file, dto];
    throw new NotImplementedException('CatAnalysesService.startAnalysis is not implemented yet');
  }

  async getAnalysis(userId: number, analysisId: string): Promise<GetCatAnalysisResponseDto> {
    void [userId, analysisId];
    throw new NotImplementedException('CatAnalysesService.getAnalysis is not implemented yet');
  }

  async cancelAnalysis(
    userId: number,
    analysisId: string,
  ): Promise<PostCatAnalysisCancelResponseDto> {
    void [userId, analysisId];
    throw new NotImplementedException('CatAnalysesService.cancelAnalysis is not implemented yet');
  }
}
