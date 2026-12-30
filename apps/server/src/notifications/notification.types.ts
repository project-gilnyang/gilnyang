// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 알림 타입 · 입력 계약
// 📍 이 파일: apps/server/src/notifications/notification.types.ts
// 🔨 상태: 구현(2026-12-18) — 활동 알림 12종, 이동 대상 5종, notify 입력 · SOS_CREATED 추가로 13종(2026-12-23, 팀 결정).
// 🔗 협력 및 연결 — notifications.service.ts, notifications.repository.ts, 알림을 보내는 D·B·C·E의 서비스.
// 📚 근거 — 01 §6.5(활동 알림 13종 표), ERD 15) notifications(type · target_type).
// ══════════════════════════════════════════════════════════════

/** 활동 알림 종류 13종 (01 §6.5). 컬럼은 VARCHAR(30)이에요. */
export const NOTIFICATION_TYPE = {
  /** SOS 작성 → 밥자리 3km 안 수호집사 (D, 2026-12-23 팀 결정으로 13번째) */
  SOS_CREATED: 'SOS_CREATED',
  SOS_ACCEPTED: 'SOS_ACCEPTED',
  SOS_REOPENED: 'SOS_REOPENED',
  SOS_TIME_PASSED: 'SOS_TIME_PASSED',
  SOS_COMPLETED: 'SOS_COMPLETED',
  SOS_CORRECTED: 'SOS_CORRECTED',
  SOS_CLOSED: 'SOS_CLOSED',
  SOS_EXPIRED: 'SOS_EXPIRED',
  EMERGENCY_CAT: 'EMERGENCY_CAT',
  PROMOTION_RESULT: 'PROMOTION_RESULT',
  INVITE_USED: 'INVITE_USED',
  CONTENT_HIDDEN: 'CONTENT_HIDDEN',
  CONTENT_UNHIDDEN: 'CONTENT_UNHIDDEN',
} as const;

//알림 종류를 그대로 타입으로 정의
export type NotificationType = (typeof NOTIFICATION_TYPE)[keyof typeof NOTIFICATION_TYPE];

/** 알림을 눌렀을 때 이동할 곳의 종류 (ERD target_type). 컬럼은 VARCHAR(20)이에요. */
export const NOTIFICATION_TARGET_TYPE = {
  SOS: 'SOS',
  SPOT: 'SPOT',
  CAT: 'CAT',
  MY_HOME: 'MY_HOME',
  INVITE_CODES: 'INVITE_CODES',
} as const;

//알림 클릭 후 이동하는 곳의 종류를 그대로 타입으로 정의
export type NotificationTargetType =
  (typeof NOTIFICATION_TARGET_TYPE)[keyof typeof NOTIFICATION_TARGET_TYPE];

/**
 * NotificationService.notify의 입력 (01 §6.5 표의 여섯 키 그대로).
 * targetType · targetId는 ERD가 NULL을 허용해요. MY_HOME처럼 id가 없는 이동 대상은 null로 넘겨요.
 */
export interface NotifyInput {
  /** 받는 사람 */
  userId: number;
  type: NotificationType;
  /** 알림 제목 (닉네임 미포함, 최대 100자) */
  title: string;
  /** 메타 줄 대상 이름: 밥자리·냥이·동네 등 (최대 60자) */
  targetName: string;
  targetType: NotificationTargetType | null;
  targetId: number | null;
}
