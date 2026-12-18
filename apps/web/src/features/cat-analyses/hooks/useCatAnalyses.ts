// ══════════════════════════════════════════════════════════════
// 👤 담당: B — AI 분석 진행 상태 폴링 (㉜-1)
// 📍 이 파일: apps/web/src/features/cat-analyses/hooks/useCatAnalyses.ts
// 🔨 상태: 분석이 끝날 때까지(PROCESSING이 아닐 때까지) 1.5초마다 조회한다.
//   💡 폴링 간격 1.5초는 정책의 제안 값이다(02 §6.3, 팀 확인 필요).
// 📚 근거 — 02 §6.3, 07(서버 상태는 TanStack Query).
// ══════════════════════════════════════════════════════════════
import { useQuery } from '@tanstack/react-query';

import { getCatAnalysis } from '../api';

export const ANALYSIS_POLL_INTERVAL_MS = 1500;

/** 분석 작업 하나의 상태. `analysisId`가 없으면 조회하지 않는다. */
export function useCatAnalysis(analysisId: string | null) {
  return useQuery({
    queryKey: ['cat-analyses', analysisId],
    queryFn: () => getCatAnalysis(analysisId as string),
    enabled: analysisId !== null,
    // 끝난 작업(성공 · 실패)은 다시 부르지 않는다.
    refetchInterval: (query) =>
      query.state.data && query.state.data.status !== 'PROCESSING'
        ? false
        : ANALYSIS_POLL_INTERVAL_MS,
    refetchOnWindowFocus: false,
    // 다른 화면에서 돌아왔을 때 옛 결과를 쓰지 않게 한다.
    gcTime: 0,
  });
}
