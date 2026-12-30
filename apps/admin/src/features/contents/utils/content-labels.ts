// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` 콘텐츠: 화면 문구와 날짜 표시
// 📍 이 파일: apps/admin/src/features/contents/utils/content-labels.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — components/*, hooks/useContentModeration.ts
// ══════════════════════════════════════════════════════════════
//
// 날짜는 한국 시간으로 보여 준다. 오류 문구 중 시안에 없는 것은 제안값이다(정책 미개정).
import { isAxiosError } from 'axios';

import type { ErrorResponseDto, GetContentsTypeStatus } from '@gilnyang/api/admin';
import { ERROR_DEFINITIONS, isErrorCode, toKst } from '@gilnyang/shared';

import type { ContentType } from './content-params';

export const TYPE_LABELS: Record<ContentType, string> = {
  cats: '냥이 카드',
  'feeding-spots': '밥자리',
};

export const STATUS_LABELS: Record<GetContentsTypeStatus, string> = {
  VISIBLE: '노출',
  HIDDEN: '숨김',
  SUSPENDED_HIDDEN: '정지로 숨김',
  DELETED: '삭제됨',
};

export const SOS_LABELS = { OPEN: '대기', ACCEPTED: '수락됨' } as const;
export const ROLE_LABELS = { BUTLER: '집사', GUARDIAN_BUTLER: '수호집사' } as const;
export const EAR_CUT_TEXT: Record<string, string> = {
  YES: '있음 · TNR 완료',
  NONE: '없음',
  UNKNOWN: '모름',
};

export const formatDate = (value: string) => toKst(value).format('YYYY.MM.DD');
export const formatDateTime = (value: string) => toKst(value).format('YYYY.MM.DD HH:mm');
/** `YYYY-MM-DD` → `MM.DD` (급식 대상일은 날짜만 있어 시간대 변환을 하지 않는다) */
export const formatTargetDate = (value: string) => value.slice(5, 10).replace('-', '.');

export function moderationErrorMessage(error: unknown, action: 'hide' | 'unhide'): string {
  const response = isAxiosError<ErrorResponseDto>(error) ? error.response : undefined;
  const code = response?.data?.code;
  if (isErrorCode(code)) {
    const definition = ERROR_DEFINITIONS[code];
    if ('message' in definition) return definition.message;
  }
  if (response?.status === 404) return '콘텐츠를 찾을 수 없어요.';
  return action === 'hide'
    ? '숨기지 못했어요. 잠시 후 다시 시도해 주세요.'
    : '숨김을 풀지 못했어요. 잠시 후 다시 시도해 주세요.';
}
