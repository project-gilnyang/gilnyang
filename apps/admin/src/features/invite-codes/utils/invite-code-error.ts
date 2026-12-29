// 담당 E · A7 운영자 초대 코드
import { isAxiosError } from 'axios';
import { ERROR_DEFINITIONS, isErrorCode } from '@gilnyang/shared';
import type { ErrorResponseDto } from '@gilnyang/api/admin';

const fallback = {
  issue: '발급하지 못했어요. 잠시 후 다시 시도해 주세요.',
  revoke: '폐기하지 못했어요. 잠시 후 다시 시도해 주세요.',
};
export function inviteFailure(error: unknown, action: keyof typeof fallback) {
  const response = isAxiosError<ErrorResponseDto>(error) ? error.response : undefined;
  const status = response?.status;
  const data = response?.data;
  if (status === 401) return { kind: 'unauthorized' } as const;
  if (action === 'revoke' && status === 404)
    return { kind: 'refresh', message: '요청한 내용을 찾을 수 없어요.' } as const;
  if (action === 'revoke' && status === 409 && data?.code === 'INVITE_CODE_ALREADY_USED')
    return {
      kind: 'refresh',
      message: ERROR_DEFINITIONS.INVITE_CODE_ALREADY_USED.message,
    } as const;
  if (isErrorCode(data?.code)) {
    const definition = ERROR_DEFINITIONS[data.code];
    if ('message' in definition) return { kind: 'error', message: definition.message } as const;
  }
  const message =
    status === 400 && typeof data?.message === 'string' && data.message.trim()
      ? data.message
      : fallback[action];
  return { kind: 'error', message } as const;
}
