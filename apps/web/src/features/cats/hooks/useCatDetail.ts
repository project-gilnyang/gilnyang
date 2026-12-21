'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 고양이 상세 조회 · 안부 챙기기(낙관적 업데이트) · 삭제 훅
// 📍 이 파일: apps/web/src/features/cats/hooks/useCatDetail.ts
// 🔨 상태: 구현 — Orval 훅 + TanStack Query 낙관적 업데이트 + 공용 enqueueSnackbar.
// 📚 근거 — 02 §6.11 · §6.12 · §6.13.
// ══════════════════════════════════════════════════════════════
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import {
  deleteCatsCatIdCare,
  getGetCatsCaredQueryKey,
  getGetCatsCatIdQueryKey,
  postCatsCatIdCare,
  useDeleteCatsCatId,
  useGetCatsCatId,
  type GetCatsCatIdResponseDto,
} from '@gilnyang/api/user';
import { enqueueSnackbar } from '@gilnyang/ui';

export function useCatDetail(catId: number, initialData?: GetCatsCatIdResponseDto) {
  return useGetCatsCatId(catId, {
    query: {
      initialData,
      retry: false,
      refetchOnMount: 'always',
    },
  });
}

export interface UseCareToggleOptions {
  catId: number;
  isCared: boolean;
  onUnauthenticated?: () => void;
  /** 상세 화면 외(예: 지도 카드)에서 로컬 상태 동기화가 필요할 때 사용 */
  onSuccessChange?: (nextCared: boolean, careCount?: number) => void;
}

export function useCareToggle({
  catId,
  isCared,
  onUnauthenticated,
  onSuccessChange,
}: UseCareToggleOptions) {
  const queryClient = useQueryClient();
  const detailQueryKey = getGetCatsCatIdQueryKey(catId);

  const mutation = useMutation({
    mutationFn: async (nextCared: boolean) => {
      if (nextCared) {
        return postCatsCatIdCare(catId);
      }
      return deleteCatsCatIdCare(catId);
    },
    onMutate: async (nextCared) => {
      await queryClient.cancelQueries({ queryKey: detailQueryKey });
      const previous = queryClient.getQueryData<GetCatsCatIdResponseDto>(detailQueryKey);

      if (previous) {
        queryClient.setQueryData<GetCatsCatIdResponseDto>(detailQueryKey, {
          ...previous,
          isCared: nextCared,
          careCount: Math.max(0, previous.careCount + (nextCared ? 1 : -1)),
        });
      }

      return { previous };
    },
    onSuccess: (data, nextCared) => {
      if (nextCared) {
        enqueueSnackbar('안부 챙기는 고양이에 추가했어요');
      }
      onSuccessChange?.(nextCared, data?.careCount);
    },
    onError: (error, _nextCared, context) => {
      if (context?.previous) {
        queryClient.setQueryData(detailQueryKey, context.previous);
      }
      if (isAxiosError(error) && error.response?.status === 401) {
        onUnauthenticated?.();
        return;
      }
      enqueueSnackbar('안부 챙기기를 하지 못했어요. 다시 시도해 주세요.');
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: detailQueryKey });
      void queryClient.invalidateQueries({ queryKey: getGetCatsCaredQueryKey() });
    },
  });

  const toggle = () => {
    if (mutation.isPending) return;
    mutation.mutate(!isCared);
  };

  return {
    toggle,
    isPending: mutation.isPending,
  };
}

export function useDeleteCat() {
  const queryClient = useQueryClient();

  return useDeleteCatsCatId({
    mutation: {
      onSuccess: (_data, { catId }) => {
        queryClient.removeQueries({ queryKey: getGetCatsCatIdQueryKey(catId) });
        void queryClient.invalidateQueries({ queryKey: getGetCatsCaredQueryKey() });
      },
    },
  });
}
