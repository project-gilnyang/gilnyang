// 담당 E · MY14·MY15 수호집사 초대 코드
import { isAxiosError } from 'axios';
import { ERROR_CODE, ERROR_DEFINITIONS } from '@gilnyang/shared';
import type { ErrorResponseDto } from '@gilnyang/api/user';

export function inviteError(error: unknown) {
  const response = isAxiosError<ErrorResponseDto>(error) ? error.response : undefined;
  const code = response?.data?.code;
  if (response?.status === 403 && code === 'FORBIDDEN') return { kind: 'forbidden' } as const;
  if (response?.status === 400 && code === ERROR_CODE.INVITE_LIMIT_REACHED)
    return { kind: 'limit', message: ERROR_DEFINITIONS.INVITE_LIMIT_REACHED.message } as const;
  if (
    response?.status === 401 ||
    (response?.status === 403 && code === 'USER_SUSPENDED') ||
    (response?.status === 503 && code === 'MAINTENANCE')
  )
    return { kind: 'global' } as const;
  return { kind: 'failure', message: '발급하지 못했어요. 잠시 후 다시 시도해 주세요.' } as const;
}
