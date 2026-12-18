'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 도감 등록 화면 흐름 (㉜ ~ ㉝)
// 📍 이 파일: apps/web/src/app/cats/new/CatRegisterClient.tsx
// 🔨 상태: ㉜ ~ ㉜-4는 `features/cat-analyses`의 `CatAnalysisFlow`, ㉝은 `features/cats`의 `CatRegisterForm`이 맡는다.
//   TODO(B): ㊺ 발급 오버레이는 다음 단계에서 연결한다. 그전까지 등록 성공 시 `/cats`로 이동한다.
//   features끼리는 import하지 않으므로(00 §6.5 X6) 두 기능을 이 페이지가 이어 붙인다.
//   화면 상태는 메모리에만 있어 새로고침하면 ㉜부터 다시 시작한다(02 §3.6).
// 📚 근거 — 02 §4.1 · §6.2 ~ §6.6.
// ══════════════════════════════════════════════════════════════
import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';

import { CatAnalysisFlow, type CatAnalysis } from '@/features/cat-analyses';
import { CatRegisterForm } from '@/features/cats';

export function CatRegisterClient() {
  const router = useRouter();
  const [analysis, setAnalysis] = useState<CatAnalysis | null>(null);

  const handleClose = useCallback(() => {
    // 들어온 곳(안부 탭 등)으로 돌아간다. 바로 이 주소로 들어왔으면 안부 탭으로 간다.
    if (window.history.length > 1) router.back();
    else router.replace('/cats');
  }, [router]);

  const handleResetToSelect = useCallback(() => {
    setAnalysis(null);
  }, []);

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
      onSuccess={() => router.replace('/cats')}
    />
  );
}
