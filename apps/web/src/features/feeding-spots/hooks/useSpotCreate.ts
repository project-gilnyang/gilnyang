'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 밥자리 등록 훅
// 📍 이 파일: apps/web/src/features/feeding-spots/hooks/useSpotCreate.ts
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — SpotCreatePage.tsx, POST /feeding-spots, GET /me/neighborhoods
// 📚 근거 — 03 §6.5 · §6.6
// ══════════════════════════════════════════════════════════════
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';

import { useGetMeNeighborhoods, usePostFeedingSpots } from '@gilnyang/api/user';
import { enqueueSnackbar } from '@gilnyang/ui';

import { extractApiError } from '../api-error';

const CREATE_FAILED_MESSAGE = '밥자리를 등록하지 못했어요. 다시 시도해 주세요.';
/** 사용자가 고쳐야 하는 오류는 서버 문구를 그대로 보여 줘요. */
const SHOWN_CODES = ['SPOT_OUT_OF_RANGE', 'SPOT_ADDRESS_NOT_FOUND'];

/** 위치 선택의 3km 원에 쓸 내 활동 동네 중심들 */
export function useActivityCenters(enabled: boolean) {
  const query = useGetMeNeighborhoods({ query: { enabled } });
  return {
    centers: query.data?.neighborhoods.map(({ lat, lng }) => ({ lat, lng })),
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useSpotCreate() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return usePostFeedingSpots({
    mutation: {
      onSuccess: ({ id }) => {
        // 돌봄 탭 카드 · 지도 핀에 새 밥자리가 보이도록 다시 불러요.
        void queryClient.invalidateQueries();
        // 등록 화면으로 뒤로 돌아오지 않도록 바꿔치기해요 → 상세 ⑥
        router.replace(`/feeding-spots/${id}`);
      },
      onError: (error) => {
        const { code, message } = extractApiError(error);
        enqueueSnackbar(
          code && message && SHOWN_CODES.includes(code) ? message : CREATE_FAILED_MESSAGE,
        );
      },
    },
  });
}
