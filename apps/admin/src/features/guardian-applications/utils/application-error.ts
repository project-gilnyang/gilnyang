import { isAxiosError } from 'axios';
import { ERROR_DEFINITIONS, isErrorCode } from '@gilnyang/shared';
import type { ErrorResponseDto } from '@gilnyang/api/admin';

const failureMessage = {
  approve: '승인하지 못했어요. 잠시 후 다시 시도해 주세요.',
  reject: '반려하지 못했어요. 잠시 후 다시 시도해 주세요.',
};
export type ReviewAction = keyof typeof failureMessage;
export type ReviewFailure =
  { kind: 'unauthorized' | 'notFound' } | { kind: 'conflict' | 'error'; message: string };

export function reviewFailure(error: unknown, action: ReviewAction): ReviewFailure {
  const response = isAxiosError<ErrorResponseDto>(error) ? error.response : undefined;
  const data = response?.data;
  const status = response?.status;
  if (status === 401) return { kind: 'unauthorized' };
  if (status === 404) return { kind: 'notFound' };
  const message =
    typeof data?.message === 'string' && data.message.trim() ? data.message : undefined;
  if (status === 409) {
    const conflict = ERROR_DEFINITIONS.APPLICATION_STATE_CHANGED.message;
    return {
      kind: 'conflict',
      message: data?.code === 'APPLICATION_STATE_CHANGED' ? conflict : (message ?? conflict),
    };
  }
  if (isErrorCode(data?.code)) {
    const definition = ERROR_DEFINITIONS[data.code];
    if ('message' in definition) return { kind: 'error', message: definition.message };
  }
  return { kind: 'error', message: status === 400 && message ? message : failureMessage[action] };
}
