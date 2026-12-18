'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 도감 등록 화면 흐름 (㉜ ~ ㉝)
// 📍 이 파일: apps/web/src/app/cats/new/CatRegisterClient.tsx
// 🔨 상태: ㉜ ~ ㉜-4는 `features/cat-analyses`의 `CatAnalysisFlow`가 맡고, 성공하면 ㉝으로 넘어간다.
//   TODO(B): ㉝ 정보 입력(`features/cats`)은 다음 단계. 지금은 분석 결과 사진만 보여 주는 임시 화면이다.
//   features끼리는 import하지 않으므로(00 §6.5 X6) 두 기능을 이 페이지가 이어 붙인다.
//   화면 상태는 메모리에만 있어 새로고침하면 ㉜부터 다시 시작한다(02 §3.6).
// 📚 근거 — 02 §4.1 · §6.2 ~ §6.6.
// ══════════════════════════════════════════════════════════════
import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';

import { CatCardArt } from '@gilnyang/cat-card';
import { CatAnalysisFlow, type CatAnalysis } from '@/features/cat-analyses';

import * as styles from './page.css';

export function CatRegisterClient() {
  const router = useRouter();
  const [analysis, setAnalysis] = useState<CatAnalysis | null>(null);

  const handleClose = useCallback(() => {
    // 들어온 곳(안부 탭 등)으로 돌아간다. 바로 이 주소로 들어왔으면 안부 탭으로 간다.
    if (window.history.length > 1) router.back();
    else router.replace('/cats');
  }, [router]);

  if (!analysis) {
    return <CatAnalysisFlow onSucceeded={setAnalysis} onClose={handleClose} />;
  }

  // TODO(B): ㉝ 정보 입력으로 바꾼다.
  return (
    <div className={styles.placeholder}>
      <div className={styles.art}>
        <CatCardArt
          card={{
            name: analysis.suggested?.name ?? '',
            attribute: analysis.suggested?.attribute ?? 'SUN',
            cutoutImageUrl: analysis.cutoutImageUrl ?? '',
            artBgUrl: analysis.artBgUrl,
          }}
        />
      </div>
      <p className={styles.placeholderText}>
        분석이 끝났어요. 정보 입력 화면(㉝)은 다음 단계에서 이어 붙여요.
        <br />
        초안: {analysis.suggested?.name ?? '-'} · {analysis.suggested?.coatCode ?? '-'}
      </p>
    </div>
  );
}
