// ══════════════════════════════════════════════════════════════
// 👤 담당: B — AI 분석 API 호출 (도감 등록 ㉜ · ㉜-1)
// 📍 이 파일: apps/web/src/features/cat-analyses/api.ts
// 🔨 상태: Orval 생성 함수(`postCatAnalyses`·`getCatAnalysesAnalysisId`·`postCatAnalysesAnalysisIdCancel`) 사용.
// 📚 근거 — 02 §6.2 · §6.3 · §8, 06 API.
//   POST /api/v1/cat-analyses | 사진 1장(`file`) + 현장인증 여부 + 촬영 월(있을 때만) → { analysisId } (20MB 초과 413)
//   GET /api/v1/cat-analyses/:analysisId | 진행 상태 · 결과 (폴링)
//   POST /api/v1/cat-analyses/:analysisId/cancel | `취소하고 돌아가기`
// ══════════════════════════════════════════════════════════════
import {
  getCatAnalysesAnalysisId,
  postCatAnalyses,
  postCatAnalysesAnalysisIdCancel,
} from '@gilnyang/api/user';
import type { CatAttribute, EarCutStatus } from '@gilnyang/cat-card';

export type AnalysisStatus = 'PROCESSING' | 'SUCCEEDED' | 'FAILED_RECOGNITION' | 'FAILED_ERROR';

/** 진행 단계. 서버 메모리 값이라 진행 중이 아니면 null (02 §6.3) */
export type AnalysisStage = 'CHECKING' | 'CUTOUT' | 'COAT' | 'NAMING';

export interface SuggestedCatInfo {
  name: string | null;
  coatCode: string | null;
  attribute: CatAttribute | null;
  earCut: EarCutStatus | null;
  note: string | null;
}

export interface CatAnalysis {
  analysisId: string;
  status: AnalysisStatus;
  stage: AnalysisStage | null;
  cutoutImageUrl: string | null;
  artBgUrl: string | null;
  bodyBgUrl: string | null;
  suggested: SuggestedCatInfo | null;
  expiresAt: string;
}

/**
 * 분석을 시작하고 작업 id를 돌려준다.
 * `takenMonth`(촬영 월)는 읽었을 때만 보낸다(02 §6.2).
 * 서버는 사진에서 본 계절 → 촬영 월 → 등록한 월 순서로 AI 배경의 계절을 정한다(02 §6.4).
 */
export async function startCatAnalysis(
  file: File,
  isFieldVerified: boolean,
  takenMonth?: number,
): Promise<string> {
  const { analysisId } = await postCatAnalyses({ file, isFieldVerified, takenMonth });
  return analysisId;
}

export async function getCatAnalysis(analysisId: string): Promise<CatAnalysis> {
  const data = await getCatAnalysesAnalysisId(analysisId);
  return data as CatAnalysis;
}

export async function cancelCatAnalysis(analysisId: string): Promise<void> {
  await postCatAnalysesAnalysisIdCancel(analysisId);
}
