'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 밥자리 수정 훅
// 📍 이 파일: apps/web/src/features/feeding-spots/hooks/useSpotUpdate.ts
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — SpotEditPage.tsx, PATCH /feeding-spots/:spotId
// 📚 근거 — 03 §6.7
// ══════════════════════════════════════════════════════════════
import { useQueryClient } from '@tanstack/react-query';

import { usePatchFeedingSpotsSpotId } from '@gilnyang/api/user';
import { enqueueSnackbar } from '@gilnyang/ui';

import { extractApiError } from '../api-error';

const UPDATE_FAILED_MESSAGE = '밥자리를 수정하지 못했어요. 다시 시도해 주세요.';
/** 사용자가 고쳐야 하는 오류는 서버 문구를 그대로 보여 줘요. */
const SHOWN_CODES = ['SPOT_OUT_OF_RANGE', 'SPOT_ADDRESS_NOT_FOUND', 'SPOT_LOCATION_LOCKED'];

export function useSpotUpdate({ onSaved }: { onSaved: () => void }) {
  const queryClient = useQueryClient();

  return usePatchFeedingSpotsSpotId({
    mutation: {
      onSuccess: () => {
        void queryClient.invalidateQueries();
        onSaved();
      },
      onError: (error) => {
        const { code, message } = extractApiError(error);
        enqueueSnackbar(
          code && message && SHOWN_CODES.includes(code) ? message : UPDATE_FAILED_MESSAGE,
        );
        // 그사이 SOS가 생겼으면 다시 읽어서 위치 칸을 잠가요(㊹-1).
        if (code === 'SPOT_LOCATION_LOCKED') void queryClient.invalidateQueries();
      },
    },
  });
}
