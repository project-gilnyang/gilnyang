'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 도감 등록 화면 흐름 (㉜ ~ ㉝ ~ ㊺)
// 📍 이 파일: apps/web/src/app/(app)/cats/new/CatRegisterClient.tsx
// 🔨 상태: ㉜ ~ ㉜-4(`CatAnalysisFlow`) → ㉝(`CatRegisterForm`) → ㊺(`CatCardRevealOverlay`) → `/cats`.
//   features끼리는 import하지 않으므로(00 §6.5 X6) 이 페이지가 이어 붙인다.
//   화면 상태는 메모리에만 있어 새로고침하면 ㉜부터 다시 시작한다(02 §3.6).
// 📚 근거 — 02 §4.1 · §6.2 ~ §6.8.
// ══════════════════════════════════════════════════════════════
import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';

import { getGetCatsMineQueryKey, useGetMe } from '@gilnyang/api/user';

import { CatAnalysisFlow, type CatAnalysis } from '@/features/cat-analyses';
import { CatRegisterForm, setPendingRevealCat, type CreatedCat } from '@/features/cats';

export function CatRegisterClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [analysis, setAnalysis] = useState<CatAnalysis | null>(null);
  // ㊺ 카드의 `Found by 닉네임`. 카드가 나올 때 바로 보이도록 등록 화면에 들어올 때 미리 받는다.
  const { data: me } = useGetMe();

  const handleClose = useCallback(() => {
    // 들어온 곳(안부 탭 등)으로 돌아간다. 바로 이 주소로 들어왔으면 안부 탭으로 간다.
    if (window.history.length > 1) router.back();
    else router.replace('/cats');
  }, [router]);

  const handleResetToSelect = useCallback(() => {
    setAnalysis(null);
  }, []);

  const handleCreated = useCallback(
    (cat: CreatedCat) => {
      void queryClient.invalidateQueries({ queryKey: getGetCatsMineQueryKey() });
      setPendingRevealCat({ cat, authorNickname: me?.nickname });
      router.replace('/cats');
    },
    [me?.nickname, queryClient, router],
  );

  if (!analysis) {
    return <CatAnalysisFlow onSucceeded={setAnalysis} onClose={handleClose} />;
  }

  return (
    <CatRegisterForm
      analysis={{
        analysisId: analysis.analysisId,
        cutoutImageUrl: analysis.cutoutImageUrl ?? '',
        artBgUrl: analysis.artBgUrl,
        suggested: analysis.suggested,
      }}
      onBack={handleResetToSelect}
      onExpired={handleResetToSelect}
      onSuccess={handleCreated}
    />
  );
}
