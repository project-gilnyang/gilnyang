// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A3` 사용자 관리: 정지·해제 실패 문구
// 📍 이 파일: apps/admin/src/features/users/utils/user-error.ts
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — hooks/useUserSuspension.ts, 공지의 notice-error.ts와 같은 방식
// 📚 근거 — 01 §7.2(`A3`): 탈퇴한 계정 정지는 409 `ALREADY_WITHDRAWN`, 없는 사용자는 404
// ══════════════════════════════════════════════════════════════
import { isAxiosError } from 'axios';

import type { ErrorResponseDto } from '@gilnyang/api/admin';
import { ERROR_DEFINITIONS, isErrorCode } from '@gilnyang/shared';

export type UserAction = 'suspend' | 'unsuspend';

// 시안에 없는 문구라 제안값이에요(정책 미개정).
const FALLBACK: Record<UserAction, string> = {
  suspend: '정지하지 못했어요. 잠시 후 다시 시도해 주세요.',
  unsuspend: '정지를 해제하지 못했어요. 잠시 후 다시 시도해 주세요.',
};

/** 공통 오류 코드의 문구를 먼저 쓰고, 그 밖에는 동작별 기본 문구를 써요. */
export function userActionErrorMessage(error: unknown, action: UserAction): string {
  const response = isAxiosError<ErrorResponseDto>(error) ? error.response : undefined;
  const code = response?.data?.code;
  if (isErrorCode(code)) {
    const definition = ERROR_DEFINITIONS[code];
    if ('message' in definition) return definition.message;
  }
  if (response?.status === 404) return '사용자를 찾을 수 없어요.';
  return FALLBACK[action];
}
