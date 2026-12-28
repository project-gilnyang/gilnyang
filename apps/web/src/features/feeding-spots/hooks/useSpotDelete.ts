'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 밥자리 삭제 훅
// 📍 이 파일: apps/web/src/features/feeding-spots/hooks/useSpotDelete.ts
// 🔨 상태: 구현(2026-12-28)
// 📚 근거 — 03 §6.8, Figma ⑥-1 ~ ⑥-4 (165:242 · 167:246 · 167:286)
// ══════════════════════════════════════════════════════════════
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';

import { useDeleteFeedingSpotsSpotId } from '@gilnyang/api/user';
import { enqueueSnackbar } from '@gilnyang/ui';

import { extractApiError, extractApiStatus } from '../api-error';

const DELETED_MESSAGE = '밥자리를 삭제했어요.';
const DELETE_FAILED_MESSAGE = '삭제하지 못했어요. 다시 시도해 주세요.';

/** onStale: 화면이 알던 상태가 낡았을 때(409 · 404) 모달을 닫아요. */
export function useSpotDelete({ onStale }: { onStale: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useDeleteFeedingSpotsSpotId({
    mutation: {
      onSuccess: () => {
        // 먼저 돌봄 탭으로 옮긴 뒤 다시 불러요(상세가 삭제 화면으로 바뀌어 보이지 않게).
        router.replace('/care-logs');
        enqueueSnackbar(DELETED_MESSAGE);
        void queryClient.invalidateQueries();
      },
      onError: (error) => {
        const status = extractApiStatus(error);
        const stale = status === 409 || status === 404;
        enqueueSnackbar((stale && extractApiError(error).message) || DELETE_FAILED_MESSAGE);
        if (!stale) return;
        onStale();
        void queryClient.invalidateQueries();
      },
    },
  });
}
