// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 알림을 웹 푸시 내용으로 바꾸는 순수 함수
// 📍 이 파일: apps/server/src/notifications/notification-push-payload.ts
// 🔨 상태: 구현(2026-12-30, 브랜치 feat/web-push-send). DB·네트워크를 쓰지 않는 함수만 둬요.
// 🔗 협력 및 연결 — notifications.service.ts, web-push/web-push.types.ts, apps/web/src/features/notifications/constants.ts(TARGET_HREF와 같은 경로)
// 📚 근거 — 정책 01 §6.5(알림 종류별 이동), apps/web/public/sw.js(푸시 내용 계약)
// ══════════════════════════════════════════════════════════════

import type { PushPayload } from '../web-push/web-push.types.js';
import type { NotifyInput } from './notification.types.js';

/**
 * 공지 푸시 제목(사용자 결정, 정책에 문구 없음·정책 미개정). 본문에는 공지 제목을 넣어요.
 * 공지 제목을 제목 칸에 바로 쓰지 않는 이유: 알림 센터에서 "무슨 알림인지"가 먼저 보이게 하려는 거예요.
 */
export const NOTICE_PUSH_TITLE = '📢 새 공지가 올라왔어요';

/**
 * 알림을 눌렀을 때 갈 경로예요. 웹 `features/notifications/constants.ts`의 `TARGET_HREF`와 같은 값이어야 해요.
 * id가 필요한 종류인데 id가 없으면 null이에요(sw.js가 홈으로 보내요).
 */
export function pushUrlForTarget(
  targetType: NotifyInput['targetType'],
  targetId: NotifyInput['targetId'],
): string | null {
  switch (targetType) {
    case 'SOS':
      return targetId === null ? null : `/feeding-sos/${targetId}`;
    case 'SPOT':
      return targetId === null ? null : `/feeding-spots/${targetId}`;
    case 'CAT':
      return targetId === null ? null : `/cats/${targetId}`;
    case 'MY_HOME':
      return '/me';
    case 'INVITE_CODES':
      return '/me/invite-codes';
    default:
      return null;
  }
}

/** 활동 알림(`notify` 입력)을 푸시 내용으로 바꿔요. 알림함에 저장한 내용과 같은 제목·대상 이름을 써요. */
export function buildActivityPushPayload(input: NotifyInput): PushPayload {
  const payload: PushPayload = {
    title: input.title,
    tag: input.targetId === null ? input.type : `${input.type}-${input.targetId}`,
  };
  if (input.targetName) payload.body = input.targetName;
  const url = pushUrlForTarget(input.targetType, input.targetId);
  if (url) payload.url = url;
  return payload;
}

/** 공지 푸시 내용이에요. 눌러서 공지 상세(`/notices/:id`)로 가요. */
export function buildNoticePushPayload(input: { noticeId: number; title: string }): PushPayload {
  return {
    title: NOTICE_PUSH_TITLE,
    body: input.title,
    url: `/notices/${input.noticeId}`,
    tag: `notice-${input.noticeId}`,
  };
}
