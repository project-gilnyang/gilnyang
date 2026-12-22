// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 오류 화면 ㊽
// 📍 이 파일: apps/web/src/app/error.tsx
// 🔨 상태: 구현(2026-12-22). 렌더링 · 서버 데이터 불러오기 실패를 받는 루트 오류 경계.
// 🔗 협력 및 연결 — @gilnyang/ui ErrorState · AppLayout, layout.tsx(AppProviders), not-found.tsx
// 📚 근거 — 00 §4.3 · 05 §3.3(`😿 불러오지 못했어요` + `다시 시도` ㊽).
//
// - 다시 시도는 Next의 retry를 쓴다(16.3부터 정식, 설치된 16.5.1의 ErrorInfo 타입에 있음).
//   retry는 router.refresh()로 서버 데이터를 다시 가져온 뒤 다시 그린다. reset은 다시 그리기만 해서
//   서버 컴포넌트의 불러오기 실패가 그대로 남는다.
// - useTransition으로 retry가 끝날 때까지 버튼을 loading으로 두고, 그동안 누르면 무시한다(중복 요청 방지).
// - AppLayout은 not-found.tsx와 같은 이유로 여기서 감싼다(루트 경계라 (app) 레이아웃이 빠짐, 겹치지 않음).
//   Provider는 루트 layout.tsx가 감싸고 있다. 루트 layout 자체의 오류는 이 경계가 받지 못한다(global-error, 이번 범위 밖).
'use client';

import { useTransition } from 'react';

import { AppLayout, ErrorState } from '@gilnyang/ui';

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const [isRetrying, startTransition] = useTransition();

  return (
    <AppLayout>
      <ErrorState
        retrying={isRetrying}
        onRetry={() => {
          if (isRetrying) return;
          startTransition(() => {
            retry();
          });
        }}
      />
    </AppLayout>
  );
}
