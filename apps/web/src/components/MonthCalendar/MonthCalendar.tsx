'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 월간 달력 (돌봄 탭 `㊴` · SOS 날짜 시트 `⑫`가 같이 써요)
// 📍 이 파일: apps/web/src/components/MonthCalendar/MonthCalendar.tsx
// 🔨 상태: 구현(2026-12-22) — 달 이동 · 오늘 칩 · 범위 밖 회색 · 주황 점. 시트는 부르는 쪽이 BottomSheet로 감싸요.
//    variant 'sos'(⑫): 앞뒤 달 날짜 빈칸 · 오늘 칩 없음 · 오늘 테두리 원 · 일요일 머리글 빨강 · 글자 작게.
// 📚 정책 04 §6.1 · §6.6 · Figma `㊴` 175:751 · `⑫` 84:126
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
  /** 지금 선택된 날 ('YYYY-MM-DD'). 처음 보여 줄 달도 이 날짜의 달이에요. 아직 없으면 null(오늘의 달부터). */
  selectedDate: string | null;
  /** 오늘(KST, todayKst()). `오늘` 칩이 이 날로 가요. */
  today: string;
  /** 누를 수 있는 범위. 밖은 회색이고 눌리지 않아요. */
  range: DateRange;
  /** 주황 점을 찍을 날들 (돌봄 탭: 급식 기록이 있는 날, SOS: 없음) */
  markedDates?: readonly string[];
  /** 날짜를 누르면 불려요. 시트 닫기는 부르는 쪽이 해요. */
  onSelect: (date: string) => void;
  /** 모양. 'care' = 돌봄 탭 `㊴`(기본), 'sos' = SOS 날짜 시트 `⑫` */
  variant?: 'care' | 'sos';
}

export function MonthCalendar({
  selectedDate,
  today,
  range,
  markedDates,
  onSelect,
  variant = 'care',
}: MonthCalendarProps) {
  const isSos = variant === 'sos';
  // 지금 보고 있는 달. 시트를 열 때마다 새로 그려지니 선택한 날의 달에서 시작해요.
  const [month, setMonth] = useState(() => monthOf(selectedDate ?? today));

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
          <ChevronLeftIcon className={styles.navIcon({ variant })} aria-hidden />
        </button>

        <div className={styles.titleGroup}>
          <p className={styles.title({ variant })} aria-live="polite">
            {formatMonthTitle(month)}
          </p>
          {!isSos && (
            <button
              type="button"
              className={styles.todayChip}
              disabled={!todayInRange}
              onClick={selectToday}
            >
              오늘
            </button>
          )}
        </div>

        <button
          type="button"
          className={styles.navButton}
          aria-label="다음 달"
          disabled={!monthOverlapsRange(nextMonth, range)}
          onClick={() => setMonth(nextMonth)}
        >
          <ChevronRightIcon className={styles.navIcon({ variant })} aria-hidden />
        </button>
      </div>

      <div className={styles.row} aria-hidden>
        {WEEKDAY_LABELS.map((label) => (
          <span
            key={label}
            className={styles.weekday({ variant, sunday: isSos && label === '일' })}
          >
            {label}
          </span>
        ))}
      </div>

      {weeks.map((week) => (
        <div key={week[0]} className={styles.row}>
          {week.map((date) => {
            const inMonth = monthOf(date) === month;
            // SOS(⑫)는 앞뒤 달 날짜를 빈칸으로 둬요.
            if (isSos && !inMonth) {
              return <div key={date} className={styles.dayCell({ variant })} />;
            }
            const selectable = inMonth && isInRange(date, range);
            const isSelected = inMonth && date === selectedDate;
            const tone = isSelected
              ? 'selected'
              : !inMonth
                ? 'otherMonth'
                : selectable
                  ? 'normal'
                  : 'outOfRange';
            // SOS(⑫)는 오늘을 테두리 원 + 주황 굵은 글자로 보여 줘요(선택되면 선택 모양이 우선).
            const isTodayRing = isSos && date === today && !isSelected;

            return (
              <div key={date} className={styles.dayCell({ variant })}>
                <button
                  type="button"
                  className={styles.dayButton({ tone, variant, todayRing: isTodayRing })}
                  disabled={!selectable}
                  aria-pressed={isSelected}
                  aria-current={date === today ? 'date' : undefined}
                  aria-label={`${formatMonthTitle(monthOf(date))} ${dayNumber(date)}일`}
                  onClick={() => onSelect(date)}
                >
                  {dayNumber(date)}
                </button>
                {!isSos && (
                  <span className={styles.dot({ visible: marked.has(date) })} aria-hidden />
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
