// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 달력 날짜 계산 (돌봄 탭 `㊲` · `㊴`, SOS 날짜 `⑫`)
// 📍 이 파일: apps/web/src/components/MonthCalendar/calendar-dates.ts
// 🔨 상태: 구현(2026-12-22) — 월요일 시작 주 · 월 칸 만들기 · 범위 판정. 화면 없는 순수 함수.
// 📚 정책 04 §6.1 (월요일 시작, 범위 밖 회색, 라이브러리 없이 dayjs + isoWeek)
// ══════════════════════════════════════════════════════════════
import { dayjs } from '@gilnyang/shared';

/**
 * 날짜는 모두 'YYYY-MM-DD' 문자열, 달은 'YYYY-MM' 문자열로 주고받아요.
 * - 서버도 같은 모양(KST 달력 날짜)이라 바꿀 필요가 없어요.
 * - 'YYYY-MM-DD' 문자열은 그대로 크기 비교해도 날짜 순서와 같아요.
 * - 계산은 UTC로 해요. 브라우저 시간대(서머타임 등)에 흔들리지 않게 하려고요.
 *   "오늘"은 여기서 정하지 않고 부르는 쪽이 todayKst()로 넘겨요.
 */
export interface DateRange {
  /** 누를 수 있는 첫날 (포함) */
  start: string;
  /** 누를 수 있는 마지막 날 (포함) */
  end: string;
}

/** 월요일 시작 요일 이름 */
export const WEEKDAY_LABELS = ['월', '화', '수', '목', '금', '토', '일'] as const;

const DATE_FORMAT = 'YYYY-MM-DD';

/** 'YYYY-MM-DD'를 UTC 자정으로 읽어요. (ISO 모양이라 형식 플러그인 없이 읽혀요) */
function parseDate(date: string) {
  return dayjs.utc(date);
}

/** '2026-11-26' → '2026-11' */
export function monthOf(date: string): string {
  return date.slice(0, 7);
}

/** '2026-11' + 1 → '2026-12' (연도도 같이 넘어가요) */
export function addMonths(month: string, amount: number): string {
  return parseDate(`${month}-01`).add(amount, 'month').format('YYYY-MM');
}

/** '2026-11' → '2026년 11월' */
export function formatMonthTitle(month: string): string {
  const d = parseDate(`${month}-01`);
  return `${d.year()}년 ${d.month() + 1}월`;
}

/** '2026-11-26' → '26' (앞의 0 없이) */
export function dayNumber(date: string): string {
  return String(Number(date.slice(8, 10)));
}

/** 그 날짜가 들어 있는 주의 월~일 7일 */
export function weekDatesOf(date: string): string[] {
  const monday = parseDate(date).startOf('isoWeek');
  return Array.from({ length: 7 }, (_, i) => monday.add(i, 'day').format(DATE_FORMAT));
}

/**
 * 그 달을 덮는 주들(월요일 시작). 앞뒤 달 날짜도 칸을 채우려고 들어가요.
 * 예: 2026-11은 10/26(월) ~ 12/6(일), 6주.
 */
export function buildMonthWeeks(month: string): string[][] {
  const firstDay = parseDate(`${month}-01`);
  const gridStart = firstDay.startOf('isoWeek');
  const gridEnd = firstDay.endOf('month').endOf('isoWeek');
  const weekCount = Math.round(gridEnd.diff(gridStart, 'day', true) / 7);

  return Array.from({ length: weekCount }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => gridStart.add(w * 7 + d, 'day').format(DATE_FORMAT)),
  );
}

/** 범위 안(양끝 포함)인가요? */
export function isInRange(date: string, range: DateRange): boolean {
  return date >= range.start && date <= range.end;
}

/** 그 달에 범위 안 날짜가 하루라도 있나요? (이전 · 다음 달 버튼 켜기) */
export function monthOverlapsRange(month: string, range: DateRange): boolean {
  return month >= monthOf(range.start) && month <= monthOf(range.end);
}
