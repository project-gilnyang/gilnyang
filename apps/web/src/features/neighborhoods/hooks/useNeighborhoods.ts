'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 활동 동네 조회 · 저장 훅
// 📍 이 파일: apps/web/src/features/neighborhoods/hooks/useNeighborhoods.ts
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — NeighborhoodsPage.tsx · NeighborhoodEditPage.tsx, GET · POST · PATCH /me/neighborhoods
// 📚 근거 — 03 §6.11. 남은 일수(D-3) 표시는 2026-12-28 사용자 결정(정책 미개정).
// ══════════════════════════════════════════════════════════════
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import {
  getGetMeNeighborhoodsQueryKey,
  useGetMe,
  useGetMeNeighborhoods,
  usePatchMeNeighborhoodsSlot,
  usePostMeNeighborhoods,
  type MeNeighborhoodsResponseDto,
} from '@gilnyang/api/user';
import { enqueueSnackbar } from '@gilnyang/ui';

export const NEIGHBORHOODS_PATH = '/me/neighborhoods';

const DAY_MS = 24 * 60 * 60 * 1000;
const SAVE_FAILED_MESSAGE = '동네를 저장하지 못했어요. 다시 시도해 주세요.';
/** 사용자가 알아야 하는 오류는 서버 문구를 그대로 보여 줘요. */
const SHOWN_CODES = ['NEIGHBORHOOD_LOCKED', 'NEIGHBORHOOD_DUPLICATE', 'NEIGHBORHOOD_NOT_ADDABLE'];
/** 화면이 알던 상태가 틀린 경우. 목록으로 돌아가 다시 읽어요. */
const STALE_CODES = ['NEIGHBORHOOD_LOCKED', 'NEIGHBORHOOD_NOT_ADDABLE'];

/** 다시 바꿀 수 있을 때까지 남은 일수. 하루가 안 남아도 1, 지났으면 0. */
export function daysUntilUnlock(lockedUntil: string, now = Date.now()): number {
  return Math.max(0, Math.ceil((new Date(lockedUntil).getTime() - now) / DAY_MS));
}

export function lockedMessage(days: number): string {
  return `동네는 14일에 한 번만 바꿀 수 있어요. ${days}일 뒤에 바꿀 수 있어요.`;
}

/** 수호집사의 활동 동네. 집사는 승급 안내가 있는 돌봄 탭으로 보내요. */
export function useMyNeighborhoods() {
  const router = useRouter();
  const me = useGetMe({ query: { staleTime: 60_000 } });
  const isButler = me.data !== undefined && me.data.role !== 'GUARDIAN_BUTLER';
  const query = useGetMeNeighborhoods({
    query: { enabled: me.data?.role === 'GUARDIAN_BUTLER' },
  });

  useEffect(() => {
    if (isButler) router.replace('/care-logs');
  }, [isButler, router]);

  return {
    neighborhoods: query.data?.neighborhoods,
    isError: me.isError || query.isError,
    isRetrying: me.isFetching || query.isFetching,
    retry: () => void (me.isError ? me.refetch() : query.refetch()),
  };
}

/** 동네를 추가하거나 바꿔요. 성공하면 목록으로 돌아가요. */
export function useSaveNeighborhood(onSettledError: () => void) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.replace(NEIGHBORHOODS_PATH);
  };

  const handlers = (successMessage: string) => ({
    onSuccess: (data: MeNeighborhoodsResponseDto) => {
      queryClient.setQueryData(getGetMeNeighborhoodsQueryKey(), data);
      // 3km 범위가 바뀌어서 밥자리 핀 · 돌봄 화면도 다시 불러요.
      void queryClient.invalidateQueries();
      enqueueSnackbar(successMessage);
      goBack();
    },
    onError: (error: unknown) => {
      const body = isAxiosError<{ code?: string; message?: string }>(error)
        ? error.response?.data
        : undefined;
      const code = body?.code;
      enqueueSnackbar(
        code && body?.message && SHOWN_CODES.includes(code) ? body.message : SAVE_FAILED_MESSAGE,
      );
      onSettledError();
      if (code && STALE_CODES.includes(code)) {
        void queryClient.invalidateQueries({ queryKey: getGetMeNeighborhoodsQueryKey() });
        goBack();
      }
    },
  });

  const add = usePostMeNeighborhoods({ mutation: handlers('활동 동네를 추가했어요.') });
  const change = usePatchMeNeighborhoodsSlot({ mutation: handlers('활동 동네를 바꿨어요.') });

  return {
    add: add.mutate,
    change: change.mutate,
    isSaving: add.isPending || change.isPending || add.isSuccess || change.isSuccess,
    goBack,
  };
}
