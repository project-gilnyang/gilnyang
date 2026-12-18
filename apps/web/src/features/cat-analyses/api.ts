// ══════════════════════════════════════════════════════════════
// 👤 담당: B — AI 분석 API 호출 (도감 등록 ㉜ · ㉜-1)
// 📍 이 파일: apps/web/src/features/cat-analyses/api.ts
// 🔨 상태: A의 axios 인스턴스(packages/api)가 아직 없어 web의 axios로 직접 부른다.
//   TODO(A): 공용 인스턴스가 생기면 그것으로 바꾼다(그전까지 401 갱신 · 503 · 정지 공통 처리 없음).
//   타입은 서버 DTO(apps/server/src/cat-analyses/dto)와 같게 손으로 맞췄다. orval 생성 후 그 타입으로 바꾼다.
// 📚 근거 — 02 §6.2 · §6.3 · §8, 06 API.
//   POST /api/v1/cat-analyses | 사진 1장(`file`) + 현장인증 여부 → { analysisId } (20MB 초과 413)
//   GET /api/v1/cat-analyses/:analysisId | 진행 상태 · 결과 (폴링)
//   POST /api/v1/cat-analyses/:analysisId/cancel | `취소하고 돌아가기`
// ══════════════════════════════════════════════════════════════
import axios from 'axios';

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
 * `takenMonth`(촬영 월)는 아직 보내지 않는다. TODO(B): EXIF에서 촬영 월을 읽게 되면 함께 보낸다(02 §6.2).
 * 보내지 않으면 서버가 사진에서 본 계절 → 등록한 월 순서로 계절을 정한다.
 */
export async function startCatAnalysis(file: File, isFieldVerified: boolean): Promise<string> {
  const form = new FormData();
  form.append('file', file);
  form.append('isFieldVerified', String(isFieldVerified));

  const { data } = await axios.post<{ analysisId: string }>('/api/v1/cat-analyses', form, {
    withCredentials: true,
  });
  return data.analysisId;
}

export async function getCatAnalysis(analysisId: string): Promise<CatAnalysis> {
  const { data } = await axios.get<CatAnalysis>(`/api/v1/cat-analyses/${analysisId}`, {
    withCredentials: true,
  });
  return data;
}

export async function cancelCatAnalysis(analysisId: string): Promise<void> {
  await axios.post(`/api/v1/cat-analyses/${analysisId}/cancel`, null, { withCredentials: true });
}
