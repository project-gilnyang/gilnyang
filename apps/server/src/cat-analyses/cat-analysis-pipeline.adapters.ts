// ══════════════════════════════════════════════════════════════
// 👤 담당: B — AI 파이프라인 어댑터 및 누끼 후처리 인터페이스
// 📍 이 파일: apps/server/src/cat-analyses/cat-analysis-pipeline.adapters.ts
// 🔨 상태: Level 2 스텁 — Gemini Vision/Image, Bria, sharp normalizeCutout 구현 필요.
// 🔗 협력 및 연결 — cat-analyses.service.ts.
// 📚 근거 — 02 §6.3·§6.4·§6.5.
// ══════════════════════════════════════════════════════════════

import { Injectable, NotImplementedException } from '@nestjs/common';

export interface VisionRecognitionResult {
  catCount: number;
  isBlurry: boolean;
  hasHuman: boolean;
  suggestedName: string | null;
  suggestedCoatCode: string | null;
  suggestedEarCut: 'YES' | 'NONE' | 'UNKNOWN';
  suggestedNote: string | null;
  season: 'SPRING' | 'SUMMER' | 'AUTUMN' | 'WINTER' | null;
  placeType: string | null;
}

export interface BackgroundGenerationInput {
  season: 'SPRING' | 'SUMMER' | 'AUTUMN' | 'WINTER';
  placeType: string | null;
  coatCode: string | null;
  style: 'SCENE' | 'ABSTRACT';
}

export interface GeneratedBackgroundBuffers {
  artBgJpg: Buffer;
  bodyBgJpg: Buffer;
}

/** ① Gemini Vision 1회 호출 (12초 타임아웃 + 1회 재시도) */
@Injectable()
export class GeminiVisionClient {
  async analyzeCat(imageJpg: Buffer): Promise<VisionRecognitionResult> {
    void imageJpg;
    throw new NotImplementedException('GeminiVisionClient.analyzeCat is not implemented yet');
  }
}

/** ② Bria 기본 배경 제거 (프롬프트 지정 없음) */
@Injectable()
export class BriaBackgroundClient {
  async removeBackground(imageJpg: Buffer): Promise<Buffer> {
    void imageJpg;
    throw new NotImplementedException(
      'BriaBackgroundClient.removeBackground is not implemented yet',
    );
  }
}

/** ③ sharp 기반 누끼 정리 · 자르기 · 흰 스티커 테두리(2%) · 1026px WebP */
@Injectable()
export class CutoutNormalizer {
  async normalizeCutout(transparentPng: Buffer): Promise<Buffer> {
    void transparentPng;
    throw new NotImplementedException('CutoutNormalizer.normalizeCutout is not implemented yet');
  }
}

/** ④ Gemini 이미지 생성(1K · 4:3, 20초 제한) + sharp 본문용 배경 파생 */
@Injectable()
export class GeminiImageClient {
  async generateBackgrounds(
    input: BackgroundGenerationInput,
  ): Promise<GeneratedBackgroundBuffers | null> {
    void input;
    throw new NotImplementedException(
      'GeminiImageClient.generateBackgrounds is not implemented yet',
    );
  }
}
