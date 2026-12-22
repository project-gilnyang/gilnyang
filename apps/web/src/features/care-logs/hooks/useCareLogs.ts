'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 돌봄 탭 서버 데이터 훅 (Orval 훅 조합)
// 📍 이 파일: apps/web/src/features/care-logs/hooks/useCareLogs.ts
// 🔨 상태: 구현(2026-12-22) — 달력 · 그날 목록 조회, 급식 기록 · 해제(낙관적 업데이트 + 되돌리기), 메모 저장.
// 📚 정책 04 §6.1~§6.5 · 07(쿼리 키 무효화, 낙관적 업데이트 ㊲-9) · Figma 정책 메모 252:363
//
// GET  /api/v1/care-logs/calendar                  달력 범위 + 주황 점 날짜
// GET  /api/v1/care-logs?date=                     그날 밥자리 · 급식 상태 · 메모 · hasEverCreatedSpot
// POST /api/v1/feeding-spots/:spotId/care-log      오늘 급식 기록 (targetDate ≠ 오늘이면 400 DATE_CHANGED)
// DELETE /api/v1/feeding-spots/:spotId/care-log    오늘 급식 해제 (SOS_NEIGHBOR는 불가)
// PUT  /api/v1/feeding-spots/:spotId/care-memo     오늘 메모 저장 · 수정 · 0자 삭제
// ══════════════════════════════════════════════════════════════
import { useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  deleteFeedingSpotsSpotIdCareLog,
  getGetCareLogsCalendarQueryKey,
  getGetCareLogsQueryKey,
  postFeedingSpotsSpotIdCareLog,
  putFeedingSpotsSpotIdCareMemo,
  useGetCareLogs,
  useGetCareLogsCalendar,
  type GetCareLogsCalendarResponseDto,
  type GetCareLogsResponseDto,
} from '@gilnyang/api/user';
import { ERROR_CODE, ERROR_DEFINITIONS, nowKst } from '@gilnyang/shared';
import { enqueueSnackbar } from '@gilnyang/ui';

import { extractApiErrorCode } from '../api-error';

/** 급식 기록 · 해제 실패 문구 (㊲-9, 두 동작 공통) */
const FEED_FAILED_MESSAGE = '급식 기록을 하지 못했어요. 다시 시도해 주세요.';
/** 메모 저장 실패 문구 */
const MEMO_FAILED_MESSAGE = '메모를 저장하지 못했어요. 다시 시도해 주세요.';

/** 달력 범위와 주황 점. 화면 진입 · 탭 복귀 때 다시 불러요(전역 기본값). */
export function useCareCalendar() {
  return useGetCareLogsCalendar({ query: { retry: false } });
}

/** 그날 밥자리 목록. 날짜를 바꾸면 그 날짜 키로 따로 불러와요. */
export function useDayCareLogs(date: string) {
  return useGetCareLogs({ date }, { query: { retry: false } });
}

/**
 * 오늘 급식 기록 · 해제 (낙관적 업데이트).
 * - 누르면 바로 버튼을 바꾸고, 실패하면 되돌리고 스낵바 (㊲-9).
 * - 요청이 끝나기 전 같은 밥자리를 또 누르면 무시해요(전용 로딩 모양은 없어요, Figma 메모).
 * - 자정이 지나 서버가 400 DATE_CHANGED를 주면 스낵바 후 onDateChanged로 새 오늘로 옮겨요.
 */
export function useFeedToggle(today: string, onDateChanged: () => void) {
  const queryClient = useQueryClient();
  const dayKey = getGetCareLogsQueryKey({ date: today });
  const calendarKey = getGetCareLogsCalendarQueryKey();
  // 요청 중인 밥자리 id. 화면을 다시 그리지 않아도 되니 상태 대신 ref에 둬요.
  const pendingSpotIdsRef = useRef(new Set<number>());

  const mutation = useMutation({
    mutationFn: ({ spotId, fed }: { spotId: number; fed: boolean }) =>
      fed
        ? postFeedingSpotsSpotIdCareLog(spotId, { targetDate: today })
        : deleteFeedingSpotsSpotIdCareLog(spotId, { targetDate: today }),

    onMutate: async ({ spotId, fed }) => {
      // 이미 가는 중인 조회가 낙관적 값을 덮어쓰지 않게 멈춰요.
      await queryClient.cancelQueries({ queryKey: dayKey });
      await queryClient.cancelQueries({ queryKey: calendarKey });
      const previousDay = queryClient.getQueryData<GetCareLogsResponseDto>(dayKey);
      const previousCalendar =
        queryClient.getQueryData<GetCareLogsCalendarResponseDto>(calendarKey);

      if (previousDay) {
        const spots = previousDay.spots.map((spot) =>
          spot.spotId === spotId
            ? {
                ...spot,
                careLog: fed ? { type: 'OWNER' as const, fedAt: nowKst().format() } : null,
              }
            : spot,
        );
        queryClient.setQueryData<GetCareLogsResponseDto>(dayKey, { ...previousDay, spots });

        // 주황 점: 그날 기록이 하나라도 있으면 찍고, 다 없어지면 빼요.
        if (previousCalendar) {
          const anyFed = spots.some((spot) => spot.careLog !== null);
          const others = previousCalendar.fedDates.filter((d) => d !== today);
          queryClient.setQueryData<GetCareLogsCalendarResponseDto>(calendarKey, {
            ...previousCalendar,
            fedDates: anyFed ? [...others, today].sort() : others,
          });
        }
      }
      return { previousDay, previousCalendar };
    },

    onError: (error, _variables, context) => {
      if (context?.previousDay) queryClient.setQueryData(dayKey, context.previousDay);
      if (context?.previousCalendar)
        queryClient.setQueryData(calendarKey, context.previousCalendar);

      if (extractApiErrorCode(error) === ERROR_CODE.DATE_CHANGED) {
        enqueueSnackbar(ERROR_DEFINITIONS.DATE_CHANGED.message);
        onDateChanged();
        return;
      }
      enqueueSnackbar(FEED_FAILED_MESSAGE);
    },

    onSettled: (_data, _error, { spotId }) => {
      pendingSpotIdsRef.current.delete(spotId);
      // 서버 기준으로 다시 맞춰요(이웃 기록이 먼저 들어간 경우 등).
      void queryClient.invalidateQueries({ queryKey: dayKey });
      void queryClient.invalidateQueries({ queryKey: calendarKey });
    },
  });

  /** fed: true면 기록, false면 해제 */
  function toggle(spotId: number, fed: boolean) {
    if (pendingSpotIdsRef.current.has(spotId)) return;
    pendingSpotIdsRef.current.add(spotId);
    mutation.mutate({ spotId, fed });
  }

  return { toggle };
}

/**
 * 오늘 메모 저장 (0자면 서버가 지워요).
 * - 성공: 스낵바 없이 시트를 닫아요(onSaved).
 * - 실패: 시트 · 입력은 그대로 두고 스낵바. DATE_CHANGED면 스낵바 후 새 오늘로.
 */
export function useSaveMemo(today: string, onDateChanged: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ spotId, content }: { spotId: number; content: string }) =>
      putFeedingSpotsSpotIdCareMemo(spotId, { targetDate: today, content }),

    onSuccess: ({ memo }, { spotId }) => {
      // 응답으로 그날 목록의 메모만 바로 바꿔요(다시 불러오기 전에도 미리보기가 맞게).
      queryClient.setQueryData<GetCareLogsResponseDto>(
        getGetCareLogsQueryKey({ date: today }),
        (previous) =>
          previous && {
            ...previous,
            spots: previous.spots.map((spot) =>
              spot.spotId === spotId ? { ...spot, memo } : spot,
            ),
          },
      );
    },

    onError: (error) => {
      if (extractApiErrorCode(error) === ERROR_CODE.DATE_CHANGED) {
        enqueueSnackbar(ERROR_DEFINITIONS.DATE_CHANGED.message);
        onDateChanged();
        return;
      }
      enqueueSnackbar(MEMO_FAILED_MESSAGE);
    },

    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: getGetCareLogsQueryKey({ date: today }) });
    },
  });
}
