// ══════════════════════════════════════════════════════════════
// 👤 담당: A — TanStack Query 설정
// 📍 이 파일: apps/web/src/providers/QueryProvider.tsx
// 🔨 상태: 기본값만 작성(2026-12-16, D 담당 요청 — 공통 설정 누락분). 세부 조정은 A가 해요.
//    mutation `networkMode: 'always'` 추가(2026-12-28 팀 결정, A 동의로 D가 수정, 정책 미개정).
// 🔗 협력 및 연결 — AppProviders.tsx.
// 📚 근거 — 07 기술(TanStack Query 기본값 표).
// ══════════════════════════════════════════════════════════════
'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useState, type ReactNode } from 'react';

const MAX_QUERY_RETRIES = 3; // TanStack Query 기본 재시도 횟수와 같아요.

/** 4xx(요청이 잘못됨·권한 없음 등)는 다시 보내도 결과가 같아서 재시도하지 않아요 (07). */
function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (isAxiosError(error)) {
    const status = error.response?.status;
    if (status !== undefined && status >= 400 && status < 500) return false;
  }
  return failureCount < MAX_QUERY_RETRIES;
}

function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: true, // 탭 복귀 때 갱신 (실시간 없음, 07)
        retry: shouldRetryQuery,
      },
      mutations: {
        retry: false, // 중복 처리 방지 (07)
        // 기본값('online')은 오프라인이면 요청을 실패시키지 않고 멈춰 둬서, 실패 안내 · 되돌리기(onError)가 불리지 않아요.
        // 바로 실패시켜 각 화면의 실패 안내가 뜨게 해요(2026-12-28 팀 결정). 조회(queries)는 기본값 그대로예요.
        networkMode: 'always',
      },
    },
  });
}

export function QueryProvider({ children }: { children: ReactNode }) {
  // useState로 한 번만 만들어요. 컴포넌트 밖 전역 변수로 두면 서버 렌더링 때 사용자끼리 캐시가 섞일 수 있어요.
  const [queryClient] = useState(createQueryClient);
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
