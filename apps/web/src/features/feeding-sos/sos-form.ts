// ══════════════════════════════════════════════════════════════
// 👤 담당: D — SOS 작성 폼 계산 (날짜 범위 · 시간대 · 표시 문구)
// 📍 이 파일: apps/web/src/features/feeding-sos/sos-form.ts
// 🔨 상태: 구현(2026-12-22) — 서버 create()와 같은 규칙. 서버가 최종 판단하고 화면은 미리 막기만 해요.
// 📚 정책 04 §6.6 · Figma `⑪` 84:2 · `⑪-2` 216:322 · `⑮` 86:2
// ══════════════════════════════════════════════════════════════
import { dayjs, SOS_TIME_SLOT_HOURS } from '@gilnyang/shared';

import type { PostFeedingSpotsSpotIdSosDtoTimeSlot } from '@gilnyang/api/user';

export type SosTimeSlot = PostFeedingSpotsSpotIdSosDtoTimeSlot;

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

/** 시간대 칩 순서와 이름 (Figma ⑪: 오전 · 오후 · 저녁/밤 · 무관) */
export const TIME_SLOT_OPTIONS: readonly { value: SosTimeSlot; label: string }[] = [
  { value: 'MORNING', label: '오전' },
  { value: 'AFTERNOON', label: '오후' },
  { value: 'EVENING', label: '저녁/밤' },
  { value: 'ANY', label: '무관' },
];

/** 고를 수 있는 날짜: 오늘(KST) ~ 다음 주 일요일 (서버와 같은 계산) */
export function sosDateRange(today: string): { start: string; end: string } {
  const end = dayjs.utc(today).startOf('isoWeek').add(13, 'day').format('YYYY-MM-DD');
  return { start: today, end };
}

/** 하루 뒤 'YYYY-MM-DD' */
export function nextDay(date: string): string {
  return dayjs.utc(date).add(1, 'day').format('YYYY-MM-DD');
}

/**
 * 오늘을 골랐을 때 이미 끝난 시간대인가. `ANY`는 자정까지 열려 있어요.
 * 서버와 같이 "지금 시각(시) ≥ 끝 시각"이면 끝난 것으로 봐요.
 */
export function isSlotPassed(slot: SosTimeSlot, targetDate: string, today: string, hour: number) {
  if (slot === 'ANY' || targetDate !== today) return false;
  return hour >= SOS_TIME_SLOT_HOURS[slot].end;
}

/** '11.25' */
export function formatMonthDay(date: string): string {
  return dayjs.utc(date).format('M.D');
}

/** '11.27(금)' — 날짜선택 칩 · 시트 확인 버튼 */
export function formatMonthDayWeekday(date: string): string {
  const d = dayjs.utc(date);
  return `${d.format('M.D')}(${WEEKDAYS[d.day()]})`;
}

/** '2026.11.25 (수) · 저녁/밤' — ⑮ 요청 일정. 무관이면 '시간대 무관' */
export function formatSchedule(date: string, slot: SosTimeSlot): string {
  const d = dayjs.utc(date);
  const option = TIME_SLOT_OPTIONS.find((o) => o.value === slot);
  const slotLabel = slot === 'ANY' ? '시간대 무관' : (option?.label ?? '');
  return `${d.format('YYYY.MM.DD')} (${WEEKDAYS[d.day()]}) · ${slotLabel}`;
}
