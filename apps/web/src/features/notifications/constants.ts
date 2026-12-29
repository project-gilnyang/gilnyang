// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 알림함(`MY9`·`MY9-2`·`MY10`) 상수
// 📍 이 파일: apps/web/src/features/notifications/constants.ts
// 🔨 상태: 구현(2026-12-30) — 문구는 Figma 그대로. 새 문구 없음.
// 📚 근거 — 정책 01 §6.5, Figma `MY9` 351:561 · `MY10` 351:595 · `MY9-1` 363:632 · `MY9-2` 363:786
// ══════════════════════════════════════════════════════════════

/** 알림함 탭이에요. 공지 탭은 주소에 `?tab=notice`로 남겨서, 공지 상세에서 뒤로 오면 그대로 유지돼요. */
export type NotificationTab = 'activity' | 'notice';

export const NOTIFICATIONS_TITLE = '알림함';

export const TAB_LABEL: Readonly<Record<NotificationTab, string>> = {
  activity: '활동',
  notice: '공지',
};

/** 알림함 주소예요. 활동 탭은 기본이라 쿼리가 없어요. */
export const NOTIFICATIONS_HREF: Readonly<Record<NotificationTab, string>> = {
  activity: '/notifications',
  notice: '/notifications?tab=notice',
};

/** 알림함 `<` 버튼으로 돌아갈 곳(브라우저 기록이 없을 때) */
export const MY_HOME_HREF = '/me';

/** `MY10` 활동 알림이 없을 때 */
export const ACTIVITY_EMPTY = {
  emoji: '🔔',
  title: '아직 활동 알림이 없어요',
  description: '급식 SOS 소식이 생기면 여기서 알려 드려요.',
} as const;

/** `MY9-2` 닫힌 요청 알림을 눌렀을 때 스낵바 */
export const CLOSED_REQUEST_MESSAGE = '이미 마감된 요청이에요.';

/** 알림이 가리키는 곳의 주소예요(다른 담당 화면은 주소로만 연결해요). */
export const TARGET_HREF = {
  sos: (id: number) => `/feeding-sos/${id}`,
  spot: (id: number) => `/feeding-spots/${id}`,
  cat: (id: number) => `/cats/${id}`,
  /** `PROMOTION_RESULT` → MY 홈 */
  myHome: '/me',
  /** `INVITE_USED` → 초대 코드 `MY14`(E) */
  inviteCodes: '/me/invite-codes',
} as const;
