'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` 콘텐츠: 숨김·해제 요청
// 📍 이 파일: apps/admin/src/features/contents/hooks/useContentModeration.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — components/ContentManageCard.tsx, utils/content-labels.ts
// ══════════════════════════════════════════════════════════════
//
// 요청이 끝나면 성공·실패와 관계없이 상세와 목록을 다시 불러와 화면이 실제 상태를 따라간다
// (409 `CONTENT_DELETED`·`STATE_CHANGED` 포함). 오류를 던지지 않는다. 성공 문구는 제안값이다.
import { useQueryClient } from '@tanstack/react-query';

import {
  getGetContentsTypeIdQueryKey,
  getGetContentsTypeQueryKey,
  usePostContentsTypeIdHide,
  usePostContentsTypeIdUnhide,
} from '@gilnyang/api/admin';
import { enqueueSnackbar } from '@gilnyang/ui';

import { moderationErrorMessage } from '../utils/content-labels';
import type { ContentType } from '../utils/content-params';

// 오프라인일 때 재연결까지 요청이 멈추지 않고 바로 실패하게 한다.
const mutationOptions = { mutation: { networkMode: 'always' } } as const;

export function useContentModeration(type: ContentType, id: number) {
  const client = useQueryClient();
  const hiding = usePostContentsTypeIdHide(mutationOptions);
  const unhiding = usePostContentsTypeIdUnhide(mutationOptions);

  async function run(action: 'hide' | 'unhide') {
    try {
      await (action === 'hide' ? hiding : unhiding).mutateAsync({ type, id });
      enqueueSnackbar(action === 'hide' ? '숨겼어요.' : '숨김을 풀었어요.');
    } catch (error) {
      enqueueSnackbar(moderationErrorMessage(error, action));
    }
    await Promise.all([
      client.invalidateQueries({ queryKey: getGetContentsTypeIdQueryKey(type, id), exact: true }),
      client.invalidateQueries({ queryKey: getGetContentsTypeQueryKey(type) }),
    ]);
  }

  return {
    hide: () => run('hide'),
    unhide: () => run('unhide'),
    pending: hiding.isPending || unhiding.isPending,
  };
}
