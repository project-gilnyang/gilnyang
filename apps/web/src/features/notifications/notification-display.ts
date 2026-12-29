// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 알림 한 줄을 그리는 규칙(순수 함수)
// 📍 이 파일: apps/web/src/features/notifications/notification-display.ts
// 🔨 상태: 구현(2026-12-29). 화면·API를 모르는 함수만 둬요.
// 🔗 협력 및 연결 — components/NotificationRow.tsx
// 📚 근거 — 정책 01 §6.5, Figma `MY9` 351:561(아이콘 원 · 제목 · `대상 이름 · 시간` · 안 읽음 점)
// ══════════════════════════════════════════════════════════════

import type { NotificationItemDtoType } from '@gilnyang/api/user';
import { nowKst, toKst } from '@gilnyang/shared';

/** 아이콘 원의 색 계열이에요(안 읽은 알림에만 써요. 읽으면 회색). 새 색 없이 기존 토큰에서 골라요. */
export type NotificationTone = 'brand' | 'positive' | 'critical' | 'warning' | 'informative';

interface TypeStyle {
  /** 서버 제목 맨 앞에 이모지가 없을 때 쓰는 이모지 */
  emoji: string;
  tone: NotificationTone;
}

/**
 * 알림 종류별 아이콘 이모지와 색이에요. 시안에 있는 것(🍚 수락 · ✅ 완료 · 🔑 초대 · 🚫 숨김 · 🔄 정정 · ⏰ 시간 · 🌿 승급)은 시안 색,
 * 나머지는 가장 가까운 계열로 골랐어요(시안에 없어 제 판단).
 */
export const NOTIFICATION_STYLE: Readonly<Record<NotificationItemDtoType, TypeStyle>> = {
  SOS_CREATED: { emoji: '🚨', tone: 'critical' },
  SOS_ACCEPTED: { emoji: '🍚', tone: 'brand' },
  SOS_REOPENED: { emoji: '🚨', tone: 'critical' },
  SOS_TIME_PASSED: { emoji: '⏰', tone: 'warning' },
  SOS_COMPLETED: { emoji: '✅', tone: 'positive' },
  SOS_CORRECTED: { emoji: '🔄', tone: 'informative' },
  SOS_CLOSED: { emoji: '🍚', tone: 'brand' },
  SOS_EXPIRED: { emoji: '⏰', tone: 'warning' },
  EMERGENCY_CAT: { emoji: '🚨', tone: 'critical' },
  PROMOTION_RESULT: { emoji: '🌿', tone: 'positive' },
  INVITE_USED: { emoji: '🔑', tone: 'positive' },
  CONTENT_HIDDEN: { emoji: '🚫', tone: 'critical' },
  CONTENT_UNHIDDEN: { emoji: '🔄', tone: 'informative' },
};

// 제목 맨 앞의 이모지 한 개(피부색·ZWJ로 이어진 것 포함)와 뒤따르는 공백이에요.
const LEADING_EMOJI =
  /^(\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier}|‍\p{Extended_Pictographic})*)\s*/u;

/**
 * 서버가 저장한 제목(`🍚 급식 SOS가 마감됐어요`)을 이모지와 글자로 나눠요.
 * 시안은 이모지를 왼쪽 원 안에, 글자는 제목 줄에 따로 그려요. 이모지가 없으면 종류별 이모지를 써요.
 */
export function splitTitle(title: string, fallbackEmoji: string): { emoji: string; text: string } {
  const match = LEADING_EMOJI.exec(title);
  const emoji = match?.[1];
  const text = match ? title.slice(match[0].length) : title;
  // 제목이 이모지뿐이면 글자가 비어서, 제목을 그대로 보여 줘요.
  if (!emoji || text === '') return { emoji: emoji ?? fallbackEmoji, text: text || title };
  return { emoji, text };
}

/**
 * `방금` · `N분 전` · `N시간 전` · `어제` · `N일 전`, 일주일 넘으면 `YYYY.MM.DD`예요(KST).
 * 시안에는 `방금`~`3일 전`까지만 있어서 그 이후는 제 제안이에요(정책 미개정).
 */
export function formatRelativeTime(
  createdAt: string,
  now: ReturnType<typeof nowKst> = nowKst(),
): string {
  const created = toKst(createdAt);
  const minutes = now.diff(created, 'minute');
  if (minutes < 1) return '방금'; // 시계가 약간 어긋나 미래로 보여도 `방금`
  if (minutes < 60) return `${minutes}분 전`;
  const hours = now.diff(created, 'hour');
  if (hours < 24) return `${hours}시간 전`;
  // 24시간이 넘었으면 날짜(KST) 차이로 세요. 하루 차이는 `어제`예요.
  const days = now.startOf('day').diff(created.startOf('day'), 'day');
  if (days <= 1) return '어제';
  if (days < 7) return `${days}일 전`;
  return created.format('YYYY.MM.DD');
}
