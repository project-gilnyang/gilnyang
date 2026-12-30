// 담당 E · 공통 코드와 00 §5.2의 응답 처리를 우선하고 나머지는 A4 동작별 문구를 쓴다.
import { isAxiosError } from 'axios';
import { ERROR_DEFINITIONS, isErrorCode } from '@gilnyang/shared';
import type { ErrorResponseDto } from '@gilnyang/api/admin';

const fallback = {
  save: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
  delete: '삭제하지 못했어요. 잠시 후 다시 시도해 주세요.',
};

export function noticeErrorMessage(error: unknown, action: keyof typeof fallback): string {
  const response = isAxiosError<ErrorResponseDto>(error) ? error.response : undefined;
  const data = response?.data;
  if (isErrorCode(data?.code)) {
    const definition = ERROR_DEFINITIONS[data.code];
    if ('message' in definition) return definition.message;
  }
  if (response?.status === 400 && typeof data?.message === 'string' && data.message.trim()) {
    return data.message;
  }
  if (response?.status === 404) return '페이지를 찾을 수 없어요';
  return fallback[action];
}
