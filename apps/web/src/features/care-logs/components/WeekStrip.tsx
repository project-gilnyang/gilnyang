'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 돌봄 탭 주 스트립 (월 + 7일, `㊲`)
// 📍 이 파일: apps/web/src/features/care-logs/components/WeekStrip.tsx
// 🔨 상태: 구현(2026-12-22) — 날짜 누르기 · 좌우로 밀어 주 이동(같은 요일) · 주황 점.
// 📚 정책 04 §6.1 · Figma 175:701
// ══════════════════════════════════════════════════════════════
import { useRef } from 'react';

import {
  dayNumber,
  isInRange,
  weekDatesOf,
  WEEKDAY_LABELS,
  type DateRange,
} from '@/components/MonthCalendar';

import { shiftWeeks } from '../care-date';
import * as styles from './WeekStrip.css';

/** 이만큼(px) 이상 옆으로 밀어야 주를 넘겨요. */
const SWIPE_THRESHOLD = 40;

export interface WeekStripProps {
  selectedDate: string;
  /** 아직 모르면(달력 불러오는 중) 주를 넘기지 않아요. */
  range: DateRange | undefined;
  fedDates: ReadonlySet<string>;
  /** 불러오는 중에는 점을 숨겨요(㊲-2). */
  hideDots: boolean;
  onSelect: (date: string) => void;
}

export function WeekStrip({ selectedDate, range, fedDates, hideDots, onSelect }: WeekStripProps) {
  const startXRef = useRef<number | null>(null);
  const dates = weekDatesOf(selectedDate);

  /** 범위 밖 주로는 넘어가지 않아요. 범위는 늘 월~일 단위라 같은 요일만 보면 돼요. */
  function moveWeek(weeks: number) {
    const target = shiftWeeks(selectedDate, weeks);
    if (range && isInRange(target, range)) onSelect(target);
  }

  return (
    <div
      className={styles.strip}
      onPointerDown={(e) => {
        startXRef.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (startXRef.current === null) return;
        const dx = e.clientX - startXRef.current;
        startXRef.current = null;
        if (dx <= -SWIPE_THRESHOLD) moveWeek(1); // 왼쪽으로 밀면 다음 주
        if (dx >= SWIPE_THRESHOLD) moveWeek(-1); // 오른쪽으로 밀면 지난주
      }}
      onPointerCancel={() => {
        startXRef.current = null;
      }}
    >
      {dates.map((date, i) => {
        const selected = date === selectedDate;
        return (
          <button
            key={date}
            type="button"
            className={styles.day({ selected })}
            disabled={!range || !isInRange(date, range)}
            aria-pressed={selected}
            aria-label={`${WEEKDAY_LABELS[i]}요일 ${dayNumber(date)}일`}
            onClick={() => onSelect(date)}
          >
            <span className={styles.weekday({ selected })}>{WEEKDAY_LABELS[i]}</span>
            <span className={styles.circle({ selected })}>{dayNumber(date)}</span>
            <span
              className={styles.dot({ visible: !hideDots && fedDates.has(date) })}
              aria-hidden
            />
          </button>
        );
      })}
    </div>
  );
}
