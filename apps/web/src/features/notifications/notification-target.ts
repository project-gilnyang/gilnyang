// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 알림을 눌렀을 때 어디로 갈지(순수 함수)
// 📍 이 파일: apps/web/src/features/notifications/notification-target.ts
// 🔨 상태: 구현(2026-12-30). 화면·API를 모르는 함수만 둬요.
// 🔗 협력 및 연결 — hooks/useNotifications.ts
// 📚 근거 — 정책 01 §6.5(알림 종류별 이동, "알림을 눌렀는데 대상이 이미 끝났다면" 표)
// ══════════════════════════════════════════════════════════════
import type {
  NotificationItemDto,
  NotificationItemDtoType,
  SosDetailResponseDto,
} from '@gilnyang/api/user';

import { TARGET_HREF } from './constants';

/** 알림이 가리키는 곳의 주소예요. 대상이 없는 알림이면 null(눌러도 읽음 처리만 해요). */
export function notificationHref(
  targetType: NotificationItemDto['targetType'],
  targetId: NotificationItemDto['targetId'],
): string | null {
  switch (targetType) {
    case 'SOS':
      return targetId === null ? null : TARGET_HREF.sos(targetId);
    case 'SPOT':
      return targetId === null ? null : TARGET_HREF.spot(targetId);
    case 'CAT':
      return targetId === null ? null : TARGET_HREF.cat(targetId);
    case 'MY_HOME':
      return TARGET_HREF.myHome;
    case 'INVITE_CODES':
      return TARGET_HREF.inviteCodes;
    default:
      return null;
  }
}

/**
 * 눌렀을 때 SOS가 이미 끝났는지 먼저 확인해야 하는 알림이에요.
 * `SOS_EXPIRED`는 SOS가 아니라 내 밥자리 상세로 가서 확인하지 않아요.
 */
const SOS_CHECK_TYPES: ReadonlySet<NotificationItemDtoType> = new Set([
  'SOS_CREATED',
  'SOS_ACCEPTED',
  'SOS_REOPENED',
  'SOS_TIME_PASSED',
  'SOS_COMPLETED',
  'SOS_CORRECTED',
  'SOS_CLOSED',
]);

/** 이 알림은 이동 전에 SOS 상세를 조회해 끝났는지 봐야 하나요? 봐야 하면 SOS id를 돌려줘요. */
export function sosIdToCheck(item: Pick<NotificationItemDto, 'type' | 'targetType' | 'targetId'>) {
  if (item.targetType !== 'SOS' || item.targetId === null) return null;
  return SOS_CHECK_TYPES.has(item.type) ? item.targetId : null;
}

/**
 * 눌렀을 때 이동하지 않고 알림함에 남아 `이미 마감된 요청이에요.`(`MY9-2`)를 보여 줄지 정해요.
 * 정책 01 §6.5 "알림을 눌렀는데 대상이 이미 끝났다면":
 *  - 시작·수락·다시 열림·시간 지남: SOS가 마감·만료됐으면 알림함에 남아요(밥자리가 지워져 마감된 경우도 포함).
 *  - 완료·정정: 마감·만료됐으면 남아요. 밥자리가 삭제·숨김이면 상세가 `㊱`·`㊱-1`로 안내하니 이동해요.
 *  - 마감(`SOS_CLOSED`): 요청자가 직접 마감(`OWNER_CLOSED`)했을 때만 남고, 밥자리 삭제(`㊱`)·운영자 조치(`㊱-1`)는 상세가 안내해요.
 */
export function staysInList(
  type: NotificationItemDtoType,
  sos: Pick<SosDetailResponseDto, 'status' | 'closeReason'>,
): boolean {
  const ended = sos.status === 'CLOSED' || sos.status === 'EXPIRED';
  //ended = true: sos 끝, ended = false: sos 진행중
  //return false라는건 !끝 즉, sos가 진행중일때 false를 준다.
  if (!ended) return false;
  switch (type) {
    case 'SOS_CLOSED':
      return sos.closeReason === 'OWNER_CLOSED';
    case 'SOS_COMPLETED':
    case 'SOS_CORRECTED':
      // 밥자리 삭제·운영자 조치로 마감된 건 상세 화면(`㊱`·`㊱-1`)이 안내해요.
      return sos.closeReason === null || sos.closeReason === 'OWNER_CLOSED';
    default:
      return true;
  }
}
