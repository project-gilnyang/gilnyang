// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 돌봄 탭 날짜 표시 도우미
// 📍 이 파일: apps/web/src/features/care-logs/care-date.ts
// 🔨 상태: 구현(2026-12-22) — 메모 시트 날짜 · 급식 시각(HH:MM) · 주 이동.
// ══════════════════════════════════════════════════════════════
import { dayjs, toKst } from '@gilnyang/shared';

import { WEEKDAY_LABELS } from '@/components/MonthCalendar';

/** '2026-11-26' → '11월 26일 (목)' */
export function formatDayLabel(date: string): string {
  const d = dayjs.utc(date);
  // isoWeekday: 월=1 … 일=7
  return `${d.month() + 1}월 ${d.date()}일 (${WEEKDAY_LABELS[d.isoWeekday() - 1]})`;
}

/** 서버 시각 '2026-11-26T17:42:00+09:00' → '17:42' (한국 시간, Figma 메모: 서버 시각 기준) */
export function formatFedTime(fedAt: string): string {
  return toKst(fedAt).format('HH:mm');
}

/** 같은 요일로 n주 이동 ('2026-11-26', 1 → '2026-12-03') */
export function shiftWeeks(date: string, weeks: number): string {
  return dayjs
    .utc(date)
    .add(weeks * 7, 'day')
    .format('YYYY-MM-DD');
}
