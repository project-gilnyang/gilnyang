// ══════════════════════════════════════════════════════════════
// 👤 담당: D — Orval 훅 조합 및 화면 로직
// 📍 이 파일: apps/web/src/features/guardian/hooks/useGuardian.ts
// 🔨 상태: 승급 A(코드 확인 · 코드 승급) · 승급 B(내 신청 조회 · 신청) 훅 구현(2026-12-24).
// 📚 정책 04 §6.14 · §6.15 · §6.16
//
// POST /api/v1/guardian/invite-codes/check | 가드 M, A, S | 코드 확인 (사용하지 않음, 발급자 표시용)
// POST /api/v1/guardian/promote-by-code | 가드 M, A, S | 초대 코드 즉시 승급 (E `consume` → A `promote` → C `setInitial`)
// GET /api/v1/guardian/applications/me | 가드 M, A | 내 심사 중 신청 (있으면 접수 완료 화면)
// POST /api/v1/guardian/applications | 가드 M, A, S | 승급 B 신청 (사진 1~5 · 소개 20~200 · 동네 1~2)
// 서버 상태 TanStack Query; Zustand 화면 상태만, persist 금지. 자동 생성 API 직접 수정 금지.
// ══════════════════════════════════════════════════════════════
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';

import {
  getGetGuardianApplicationsMeQueryKey,
  getGetMeQueryKey,
  useGetGuardianApplicationsMe,
  usePostGuardianApplications,
  usePostGuardianInviteCodesCheck,
  usePostGuardianPromoteByCode,
} from '@gilnyang/api/user';
import { ERROR_CODE, ERROR_DEFINITIONS, normalizeInviteCode } from '@gilnyang/shared';
import { enqueueSnackbar } from '@gilnyang/ui';

import { extractApiErrorCode, extractApiErrorMessage } from '../api-error';
import { selectedRegions, usePromotionStore } from '../promotion-store';

const CHECK_FAILED_MESSAGE = '코드를 확인하지 못했어요. 다시 시도해 주세요.';
const PROMOTE_FAILED_MESSAGE = '승급하지 못했어요. 다시 시도해 주세요.';
/** 서버가 동네를 다시 확인했는데 결과가 없을 때(400) 문구. 서버 문구가 없을 때만 써요. */
const REGION_INVALID_MESSAGE = '동네를 다시 선택해 주세요.';

/** 이미 수호집사면(409) 스낵바 후 홈으로 (2026-12-23 사용자 결정) */
function useLeaveAsAlreadyGuardian() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return () => {
    enqueueSnackbar(ERROR_DEFINITIONS.ALREADY_GUARDIAN.message);
    void queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
    router.replace('/');
  };
}

/**
 * Step 3 `인증하기` — 코드 확인(사용하지 않아요).
 * - 성공: 발급자 정보를 저장 → 초록 카드 · `수호집사 승급 완료하기` 켜짐
 * - INVALID_INVITE_CODE(400): 칸 아래 빨간 문구, 입력값은 그대로(㉙)
 * - ALREADY_GUARDIAN(409): 스낵바 후 홈
 * - 그 밖(네트워크 등): 일반 실패 스낵바
 */
export function useCheckInviteCode() {
  const codeInput = usePromotionStore((state) => state.codeInput);
  const setChecked = usePromotionStore((state) => state.setChecked);
  const setCodeError = usePromotionStore((state) => state.setCodeError);
  const leaveAsAlreadyGuardian = useLeaveAsAlreadyGuardian();

  const mutation = usePostGuardianInviteCodesCheck({
    mutation: {
      onSuccess: (result, { data }) => {
        setChecked({
          code: data.code,
          issuerType: result.issuerType,
          issuerNickname: result.issuerNickname,
        });
      },
      onError: (error) => {
        const code = extractApiErrorCode(error);
        if (code === ERROR_CODE.INVALID_INVITE_CODE) {
          setCodeError(ERROR_DEFINITIONS.INVALID_INVITE_CODE.message);
          return;
        }
        if (code === ERROR_CODE.ALREADY_GUARDIAN) {
          leaveAsAlreadyGuardian();
          return;
        }
        enqueueSnackbar(CHECK_FAILED_MESSAGE);
      },
    },
  });

  /** 정리된 코드. 형식이 맞지 않으면 null(버튼 꺼짐). */
  const normalized = normalizeInviteCode(codeInput);

  return {
    canCheck: normalized !== null,
    check: () => {
      if (!normalized || mutation.isPending) return;
      mutation.mutate({ data: { code: normalized } });
    },
    isPending: mutation.isPending,
  };
}

interface PromoteByCodeHandlers {
  /** 승급 성공 → 완료 화면 `㉛` */
  onPromoted: () => void;
  /** 서버가 동네를 다시 확인하지 못함(400) → 동네 단계로 */
  onRegionInvalid: () => void;
  /** 코드가 그 사이 사용 · 폐기됨(400) → 코드 단계로 */
  onCodeInvalid: () => void;
}

/**
 * 승급 A 완료 — `수호집사 승급 완료하기`.
 * 실패해도 입력값은 그대로 두고, 고칠 단계로 돌려보내요.
 * - INVALID_INVITE_CODE(400): 코드 단계 + 빨간 문구(확인 뒤 다른 사람이 먼저 썼을 수 있음)
 * - 그 밖의 400: 동네 확인 실패(`동네를 다시 선택해 주세요.`) → 동네 단계
 * - ALREADY_GUARDIAN(409): 스낵바 후 홈
 * - 503(카카오 장애 등) · 네트워크: 서버 문구 또는 일반 실패 스낵바, 그 자리에 머묾
 */
export function usePromoteByCode({
  onPromoted,
  onRegionInvalid,
  onCodeInvalid,
}: PromoteByCodeHandlers) {
  const queryClient = useQueryClient();
  const setCodeError = usePromotionStore((state) => state.setCodeError);
  const leaveAsAlreadyGuardian = useLeaveAsAlreadyGuardian();

  const mutation = usePostGuardianPromoteByCode({
    mutation: {
      onSuccess: () => {
        // 역할이 바뀌었으니 내 정보를 다시 읽어요(돌봄 탭 · 지도 등이 수호집사 화면으로).
        void queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        onPromoted();
      },
      onError: (error) => {
        const code = extractApiErrorCode(error);
        if (code === ERROR_CODE.INVALID_INVITE_CODE) {
          setCodeError(ERROR_DEFINITIONS.INVALID_INVITE_CODE.message);
          onCodeInvalid();
          return;
        }
        if (code === ERROR_CODE.ALREADY_GUARDIAN) {
          leaveAsAlreadyGuardian();
          return;
        }
        if (code === 'BAD_REQUEST' || code === 'VALIDATION_FAILED') {
          enqueueSnackbar(extractApiErrorMessage(error) ?? REGION_INVALID_MESSAGE);
          onRegionInvalid();
          return;
        }
        enqueueSnackbar(extractApiErrorMessage(error) ?? PROMOTE_FAILED_MESSAGE);
      },
    },
  });

  return {
    promote: () => {
      const { checked, slots } = usePromotionStore.getState();
      const regions = selectedRegions(slots);
      if (!checked || regions.length === 0 || mutation.isPending) return;
      mutation.mutate({ data: { code: checked.code, neighborhoods: regions } });
    },
    isPending: mutation.isPending,
  };
}

// ── 승급 B ──

const APPLY_FAILED_MESSAGE = '신청하지 못했어요. 다시 시도해 주세요.';

/** 내 심사 중 신청. 있으면 입력 폼 대신 접수 완료 화면을 보여 줘요(정책 04 §6.16). */
export function useMyApplication(enabled: boolean) {
  return useGetGuardianApplicationsMe({ query: { enabled, retry: false } });
}

interface ApplyHandlers {
  /** 서버가 동네를 다시 확인하지 못함(400) → 동네 단계로 */
  onRegionInvalid: () => void;
}

/**
 * 승급 B `승급 심사 신청하기`. 실패해도 입력값은 그대로 둬요.
 * - 400 동네 확인 실패(`동네를 다시 선택해 주세요.`): 스낵바 + 동네 단계
 * - 400 증빙 키 거절(`증빙 사진을 다시 올려 주세요.`) · 그 밖의 400: 서버 문구 스낵바, 그 자리
 * - APPLICATION_ALREADY_PENDING(409): 스낵바 + 내 신청을 다시 읽어 접수 완료 화면으로
 * - ALREADY_GUARDIAN(409): 스낵바 후 홈
 * - 503 · 네트워크: 서버 문구 또는 일반 실패 스낵바
 */
export function useApplyPromotion({ onRegionInvalid }: ApplyHandlers) {
  const queryClient = useQueryClient();
  const leaveAsAlreadyGuardian = useLeaveAsAlreadyGuardian();

  const mutation = usePostGuardianApplications({
    mutation: {
      // 201 → 내 신청 캐시를 채워요. 화면은 이 값을 보고 접수 완료 화면으로 바뀌어요.
      onSuccess: (application) => {
        queryClient.setQueryData(getGetGuardianApplicationsMeQueryKey(), { application });
      },
      onError: (error) => {
        const code = extractApiErrorCode(error);
        const message = extractApiErrorMessage(error);
        if (code === ERROR_CODE.APPLICATION_ALREADY_PENDING) {
          enqueueSnackbar(ERROR_DEFINITIONS.APPLICATION_ALREADY_PENDING.message);
          void queryClient.invalidateQueries({ queryKey: getGetGuardianApplicationsMeQueryKey() });
          return;
        }
        if (code === ERROR_CODE.ALREADY_GUARDIAN) {
          leaveAsAlreadyGuardian();
          return;
        }
        if (message === REGION_INVALID_MESSAGE) {
          enqueueSnackbar(message);
          onRegionInvalid();
          return;
        }
        enqueueSnackbar(message ?? APPLY_FAILED_MESSAGE);
      },
    },
  });

  return {
    apply: (data: { intro: string; imageKeys: string[] }) => {
      const regions = selectedRegions(usePromotionStore.getState().slots);
      if (regions.length === 0 || mutation.isPending) return;
      mutation.mutate({ data: { ...data, neighborhoods: regions } });
    },
    isPending: mutation.isPending,
  };
}
