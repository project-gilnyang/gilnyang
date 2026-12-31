// ══════════════════════════════════════════════════════════════
// 👤 담당: D — Orval 훅 조합 및 화면 로직
// 📍 이 파일: apps/web/src/features/feeding-sos/hooks/useFeedingSos.ts
// 🔨 상태: SOS 작성 · 상세 · 마감 · 수락 · 포기 · 완료 · 완료 취소 훅 구현(2026-12-22).
//    SOS_ENDED는 다시 읽지 않고 보던 화면을 마감 모양(㉑-1)으로 바꿔요(2026-12-28 사용자 결정).
//    작성 화면 대상 밥자리 카드용 C 밥자리 상세 조회(2026-12-30).
//    SOS를 요청할 수 없는 밥자리(삭제 · 숨김 · 진행 중 SOS · 남의 것)면 상세로 돌려보내기(2026-12-31 사용자 결정, 정책 미개정).
// 📚 정책 04 §6.6 · Figma SOS 정책 메모 252:373
//
// POST /api/v1/feeding-spots/:spotId/sos | 가드 M, A, G, S | SOS 작성 (밥자리당 활성 1개 · 오늘~다음 주 일요일 · 지난 시간대 `400` · 3km 이웃 알림)
// GET /api/v1/feeding-spots/:spotId (C) | 가드 M, A, G, S | 작성 화면 대상 밥자리 카드 (사진 · 별칭 · 상세 주소)
// GET /api/v1/feeding-sos/:sosId | 가드 M, A, G, S | 상세 (`canView` + 수락자 예외, `㊱` · `㊱-1` · `㉟`)
// POST /api/v1/feeding-sos/:sosId/close | 가드 M, A, G, S | 요청자 마감 (`expectedStatus` → `409`)
// POST /api/v1/feeding-sos/:sosId/accept | 가드 M, A, G, S | 수락 (원자 UPDATE, 남이 먼저면 `409` → `㉑`)
// POST /api/v1/feeding-sos/:sosId/give-up | 가드 M, A, G, S | 포기 → `OPEN` (자정 전)
// POST /api/v1/feeding-sos/:sosId/complete | 가드 M, A, G, S | 완료 → 이웃 급식 기록 + C `changeFeedCount` (자정 전)
// POST /api/v1/feeding-sos/:sosId/cancel-complete | 가드 M, A, G, S | 완료 취소 (자정 전 · 새 SOS 있으면 `⑳-2`)
// 서버 상태 TanStack Query; Zustand 화면 상태만, persist 금지. 자동 생성 API 직접 수정 금지.
// ══════════════════════════════════════════════════════════════
import { useCallback, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';

import {
  getGetFeedingSosSosIdQueryKey,
  useGetFeedingSosSosId,
  useGetFeedingSpotsSpotId,
  usePostFeedingSosSosIdAccept,
  usePostFeedingSosSosIdCancelComplete,
  usePostFeedingSosSosIdClose,
  usePostFeedingSosSosIdComplete,
  usePostFeedingSosSosIdGiveUp,
  usePostFeedingSpotsSpotIdSos,
  type PostFeedingSpotsSpotIdSosDto,
  type SosDetailResponseDto,
} from '@gilnyang/api/user';
import { ERROR_CODE, ERROR_DEFINITIONS } from '@gilnyang/shared';
import { enqueueSnackbar } from '@gilnyang/ui';

import { extractApiErrorCode, extractApiStatus } from '../api-error';

const CREATE_FAILED_MESSAGE = 'SOS 요청을 보내지 못했어요. 다시 시도해 주세요.';
/** Figma · 정책에 없는 문구(2026-12-31 사용자 결정, 정책 미개정) */
const SOS_UNAVAILABLE_MESSAGE = '지금은 SOS를 요청할 수 없는 밥자리예요.';

interface CreateSosHandlers {
  /** 201 성공 → ⑮ 발송 완료 화면 */
  onCreated: (sos: SosDetailResponseDto) => void;
  /** 400 SOS_DATE_OUT_OF_RANGE: 폼을 연 채 자정이 지남 → 오늘을 다시 계산하고 날짜를 다시 고르게 해요 */
  onDateOutOfRange: () => void;
  /** 404 내 밥자리 아님 · 삭제 / 403 숨김 → 밥자리 상세로 돌려보내요(useSosUnavailableRedirect) */
  onUnavailable: () => void;
}

/**
 * SOS 작성 (⑪~⑮). 오류는 모두 스낵바로 알리고 입력은 그대로 둬요.
 * - TIME_SLOT_PASSED: '이미 지난 시간대예요.' (Figma 메모)
 * - SOS_DATE_OUT_OF_RANGE: 정해진 문구 + onDateOutOfRange
 * - SOS_ALREADY_ACTIVE: '이미 진행 중인 SOS가 있어요.'
 * - 404 내 밥자리 아님 · 삭제 / 403 숨김: onUnavailable(상세로 돌려보내고 스낵바, 2026-12-31)
 * - 그 밖(네트워크 등): 일반 실패 문구
 */
export function useCreateSos(
  spotId: number,
  { onCreated, onDateOutOfRange, onUnavailable }: CreateSosHandlers,
) {
  const mutation = usePostFeedingSpotsSpotIdSos({
    mutation: {
      onSuccess: (sos) => onCreated(sos),
      onError: (error) => {
        const code = extractApiErrorCode(error);
        if (code === ERROR_CODE.TIME_SLOT_PASSED) {
          enqueueSnackbar(ERROR_DEFINITIONS.TIME_SLOT_PASSED.message);
          return;
        }
        if (code === ERROR_CODE.SOS_DATE_OUT_OF_RANGE) {
          enqueueSnackbar(ERROR_DEFINITIONS.SOS_DATE_OUT_OF_RANGE.message);
          onDateOutOfRange();
          return;
        }
        if (code === ERROR_CODE.SOS_ALREADY_ACTIVE) {
          enqueueSnackbar(ERROR_DEFINITIONS.SOS_ALREADY_ACTIVE.message);
          return;
        }
        // 정지(403 USER_SUSPENDED)는 전역 인터셉터가 /suspended로 보내요.
        if (code === ERROR_CODE.USER_SUSPENDED) return;
        const status = extractApiStatus(error);
        if (status === 404 || status === 403) {
          onUnavailable();
          return;
        }
        enqueueSnackbar(CREATE_FAILED_MESSAGE);
      },
    },
  });

  return {
    submit: (data: PostFeedingSpotsSpotIdSosDto) => {
      // 보내는 중에 다시 누르면 무시해요(서버도 밥자리 잠금으로 1개만 만들어요).
      if (mutation.isPending) return;
      mutation.mutate({ spotId, data });
    },
    isPending: mutation.isPending,
  };
}

// ── 상세 · 동작 (⑦-1 · ⑧-2 · ⑯ · ⑰ · ⑱ · ⑲ · ⑳ · ㉑) ──

const ACTION_FAILED_MESSAGE = '요청을 처리하지 못했어요. 다시 시도해 주세요.';

/** SOS 상세. 404(볼 수 없음)는 화면에서 ㉟로 보내요. */
export function useSosDetail(sosId: number) {
  return useGetFeedingSosSosId(sosId);
}

/**
 * 작성 화면(⑪) 대상 밥자리 카드 — C 밥자리 상세를 읽어요.
 * C 상세 화면과 같은 캐시 키라 밥자리 상세에서 들어오면 바로 그려져요.
 * 404면 화면이 ㉟로 바뀌고, 그 밖의 실패는 카드만 회색 자리로 두고 폼은 그대로 써요
 * (전송은 이 조회와 상관없음, 2026-12-30 사용자 결정, 정책 미개정).
 */
export function useSosTargetSpot(spotId: number) {
  return useGetFeedingSpotsSpotId(spotId, { query: { retry: false } });
}

/**
 * SOS를 요청할 수 없는 밥자리면 스낵바를 띄우고 밥자리 상세로 바꿔 보내요(2026-12-31 사용자 결정, 정책 미개정).
 * 정책 04 §6.6은 작성 화면에 상세의 요청 버튼으로만 들어온다고 보지만, 주소 직접 입력 · 뒤로 가기로도 들어올 수 있어요.
 * 상세가 지금 상태(㉞ 삭제 · 진행 중 SOS · 숨김)를 보여 줘요. 여러 번 불려도 한 번만 이동해요.
 */
export function useSosUnavailableRedirect(spotId: number) {
  const router = useRouter();
  const redirected = useRef(false);
  return useCallback(() => {
    if (redirected.current) return;
    redirected.current = true;
    enqueueSnackbar(SOS_UNAVAILABLE_MESSAGE);
    router.replace(`/feeding-spots/${spotId}`);
  }, [router, spotId]);
}

/** 열려 있는 확인 모달 (한 번에 하나만) */
export type SosConfirmModal = 'close' | 'giveUp' | 'cancelComplete' | null;

interface SosActionHandlers {
  /** 마감 성공 → 밥자리 상세 ⑥으로 (정책 04 §6.7) */
  onClosed: (spotId: number) => void;
}

/**
 * 상세 화면의 동작 5개. 성공하면 서버가 돌려준 최신 상세로 화면을 바로 바꾸고,
 * 실패하면 정해진 문구로 알린 뒤 최신 상태를 다시 읽어요(Figma 메모 252:373 · 정책 04 §6.7 ~ §6.9).
 */
export function useSosActions(sos: SosDetailResponseDto, { onClosed }: SosActionHandlers) {
  const queryClient = useQueryClient();
  const queryKey = getGetFeedingSosSosIdQueryKey(sos.id);
  const [modal, setModal] = useState<SosConfirmModal>(null);
  /** ㉑ 안내 모달: 다른 수호집사가 먼저 수락함 */
  const [alreadyAccepted, setAlreadyAccepted] = useState(false);
  /**
   * ㉑-1: 동작 중 SOS_ENDED(작성자 마감 · 만료 · 자정 지남)를 받았어요.
   * 다시 읽으면 이웃은 404(㉟, 정책 04 §6.11)라 보던 화면이 갑자기 사라져서,
   * 다시 읽지 않고 보던 화면을 마감 모양으로 바꿔요(정책 04 §6.8, 2026-12-28 사용자 결정).
   * 새로고침 · 다시 들어오기 · 탭 복귀 때 다시 읽으면 그때는 §6.11대로예요.
   */
  const [ended, setEnded] = useState(false);

  const showLatest = (latest: SosDetailResponseDto) => queryClient.setQueryData(queryKey, latest);
  const refetch = () => queryClient.invalidateQueries({ queryKey });

  /** 공통 실패 처리: 모달을 닫고, 정해진 문구가 있으면 그 문구로 알리고, 최신 상태를 다시 읽어요. */
  const handleError = (error: unknown) => {
    setModal(null);
    const code = extractApiErrorCode(error);
    if (code === ERROR_CODE.SOS_ENDED) {
      enqueueSnackbar(ERROR_DEFINITIONS.SOS_ENDED.message);
      setEnded(true);
      return;
    }
    const known =
      code === ERROR_CODE.STATE_CHANGED ||
      code === ERROR_CODE.SOS_ENDED ||
      code === ERROR_CODE.SOS_SPOT_DELETED ||
      code === ERROR_CODE.SOS_NOT_TARGET_DATE ||
      code === ERROR_CODE.NEW_SOS_EXISTS;
    enqueueSnackbar(known ? ERROR_DEFINITIONS[code].message : ACTION_FAILED_MESSAGE);
    void refetch();
  };

  const close = usePostFeedingSosSosIdClose({
    mutation: {
      onSuccess: (latest) => {
        setModal(null);
        showLatest(latest);
        enqueueSnackbar('요청을 마감했어요.');
        onClosed(latest.spot.id);
      },
      onError: handleError,
    },
  });

  const accept = usePostFeedingSosSosIdAccept({
    mutation: {
      onSuccess: showLatest,
      onError: (error) => {
        // 409 ALREADY_ACCEPTED: 남이 먼저 수락 → 최신 상태(⑱ 모양)로 바꾸고 ㉑ 안내
        if (extractApiErrorCode(error) === ERROR_CODE.ALREADY_ACCEPTED) {
          setAlreadyAccepted(true);
          void refetch();
          return;
        }
        handleError(error);
      },
    },
  });

  const giveUp = usePostFeedingSosSosIdGiveUp({
    mutation: {
      onSuccess: (latest) => {
        setModal(null);
        showLatest(latest);
        enqueueSnackbar('인계를 포기했어요.');
      },
      onError: handleError,
    },
  });

  const complete = usePostFeedingSosSosIdComplete({
    mutation: {
      onSuccess: (latest) => {
        showLatest(latest);
        enqueueSnackbar('알림을 발송했어요.');
      },
      onError: handleError,
    },
  });

  const cancelComplete = usePostFeedingSosSosIdCancelComplete({
    mutation: {
      onSuccess: (latest) => {
        setModal(null);
        showLatest(latest);
        enqueueSnackbar('급식 완료를 취소했어요.');
      },
      onError: handleError,
    },
  });

  const isPending =
    close.isPending ||
    accept.isPending ||
    giveUp.isPending ||
    complete.isPending ||
    cancelComplete.isPending;

  return {
    modal,
    setModal,
    alreadyAccepted,
    dismissAlreadyAccepted: () => setAlreadyAccepted(false),
    ended,
    isPending,
    // 화면이 알던 상태를 함께 보내요. 서버 상태와 다르면 409 STATE_CHANGED (정책 04 §6.7)
    close: () => {
      if (sos.status !== 'OPEN' && sos.status !== 'ACCEPTED') return;
      close.mutate({ sosId: sos.id, data: { expectedStatus: sos.status } });
    },
    accept: () => accept.mutate({ sosId: sos.id }),
    giveUp: () => giveUp.mutate({ sosId: sos.id }),
    complete: () => complete.mutate({ sosId: sos.id }),
    cancelComplete: () => cancelComplete.mutate({ sosId: sos.id }),
    closePending: close.isPending,
    acceptPending: accept.isPending,
    giveUpPending: giveUp.isPending,
    completePending: complete.isPending,
    cancelCompletePending: cancelComplete.isPending,
  };
}
