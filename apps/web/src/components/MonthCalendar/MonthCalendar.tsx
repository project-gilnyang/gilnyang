'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 월간 달력 (돌봄 탭 `㊴` · SOS 날짜 시트 `⑫`가 같이 써요)
// 📍 이 파일: apps/web/src/components/MonthCalendar/MonthCalendar.tsx
// 🔨 상태: 구현(2026-12-22) — 달 이동 · 오늘 칩 · 범위 밖 회색 · 주황 점. 시트는 부르는 쪽이 BottomSheet로 감싸요.
// 📚 정책 04 §6.1 · Figma `㊴` 175:751
// ══════════════════════════════════════════════════════════════
import { useMemo, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';

import {
  addMonths,
  buildMonthWeeks,
  dayNumber,
  formatMonthTitle,
  isInRange,
  monthOf,
  monthOverlapsRange,
  WEEKDAY_LABELS,
  type DateRange,
} from './calendar-dates';
import * as styles from './MonthCalendar.css';

export interface MonthCalendarProps {
  /** 지금 선택된 날 ('YYYY-MM-DD'). 처음 보여 줄 달도 이 날짜의 달이에요. */
  selectedDate: string;
  /** 오늘(KST, todayKst()). `오늘` 칩이 이 날로 가요. */
  today: string;
  /** 누를 수 있는 범위. 밖은 회색이고 눌리지 않아요. */
  range: DateRange;
  /** 주황 점을 찍을 날들 (돌봄 탭: 급식 기록이 있는 날, SOS: 없음) */
  markedDates?: readonly string[];
  /** 날짜를 누르면 불려요. 시트 닫기는 부르는 쪽이 해요. */
  onSelect: (date: string) => void;
}

export function MonthCalendar({
  selectedDate,
  today,
  range,
  markedDates,
  onSelect,
}: MonthCalendarProps) {
  // 지금 보고 있는 달. 시트를 열 때마다 새로 그려지니 선택한 날의 달에서 시작해요.
  const [month, setMonth] = useState(() => monthOf(selectedDate));

  const weeks = useMemo(() => buildMonthWeeks(month), [month]);
  const marked = useMemo(() => new Set(markedDates), [markedDates]);

  const prevMonth = addMonths(month, -1);
  const nextMonth = addMonths(month, 1);
  const todayInRange = isInRange(today, range);

  function selectToday() {
    setMonth(monthOf(today));
    onSelect(today);
  }

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <button
          type="button"
          className={styles.navButton}
          aria-label="이전 달"
          disabled={!monthOverlapsRange(prevMonth, range)}
          onClick={() => setMonth(prevMonth)}
        >
          <ChevronLeftIcon className={styles.navIcon} aria-hidden />
        </button>

        <div className={styles.titleGroup}>
          <p className={styles.title} aria-live="polite">
            {formatMonthTitle(month)}
          </p>
          <button
            type="button"
            className={styles.todayChip}
            disabled={!todayInRange}
            onClick={selectToday}
          >
            오늘
          </button>
        </div>

        <button
          type="button"
          className={styles.navButton}
          aria-label="다음 달"
          disabled={!monthOverlapsRange(nextMonth, range)}
          onClick={() => setMonth(nextMonth)}
        >
          <ChevronRightIcon className={styles.navIcon} aria-hidden />
        </button>
      </div>

      <div className={styles.row} aria-hidden>
        {WEEKDAY_LABELS.map((label) => (
          <span key={label} className={styles.weekday}>
            {label}
          </span>
        ))}
      </div>

      {weeks.map((week) => (
        <div key={week[0]} className={styles.row}>
          {week.map((date) => {
            const inMonth = monthOf(date) === month;
            const selectable = inMonth && isInRange(date, range);
            const isSelected = inMonth && date === selectedDate;
            const tone = isSelected
              ? 'selected'
              : !inMonth
                ? 'otherMonth'
                : selectable
                  ? 'normal'
                  : 'outOfRange';

            return (
              <div key={date} className={styles.dayCell}>
                <button
                  type="button"
                  className={styles.dayButton({ tone })}
                  disabled={!selectable}
                  aria-pressed={isSelected}
                  aria-current={date === today ? 'date' : undefined}
                  aria-label={`${formatMonthTitle(monthOf(date))} ${dayNumber(date)}일`}
                  onClick={() => onSelect(date)}
                >
                  {dayNumber(date)}
                </button>
                <span className={styles.dot({ visible: marked.has(date) })} aria-hidden />
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
