'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 개발 전용 MonthCalendar 미리보기 (돌봄 탭 범위 · SOS 범위를 바꿔 보기)
// 📍 이 파일: apps/web/src/app/ui-preview/month-calendar/MonthCalendarPreviewClient.tsx
// 🔨 상태: development 환경에서만 렌더링. API 없이 가짜 범위 · 점으로 그려요.
// ══════════════════════════════════════════════════════════════
import { useState } from 'react';

import { MonthCalendar, weekDatesOf, type DateRange } from '@/components/MonthCalendar';
import { dayjs, todayKst } from '@gilnyang/shared';
import { BottomSheet, Button } from '@gilnyang/ui';

type Mode = 'care' | 'sos';

/** 오늘이 든 주의 다음 주 일요일 */
function nextSundayOf(today: string): string {
  return dayjs.utc(weekDatesOf(today)[6]).add(7, 'day').format('YYYY-MM-DD');
}

export function MonthCalendarPreviewClient() {
  const today = todayKst();
  const [mode, setMode] = useState<Mode>('care');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(today);

  // 돌봄 탭: 첫 밥자리를 40일 전에 만들었다고 치고 그 주 월요일부터 / SOS: 오늘부터
  const careStart = weekDatesOf(dayjs.utc(today).subtract(40, 'day').format('YYYY-MM-DD'))[0]!;
  const range: DateRange = {
    start: mode === 'care' ? careStart : today,
    end: nextSundayOf(today),
  };
  const marked =
    mode === 'care'
      ? [3, 5, 9, 20, 33].map((n) => dayjs.utc(today).subtract(n, 'day').format('YYYY-MM-DD'))
      : [];

  return (
    <main style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h1 style={{ fontSize: 18 }}>MonthCalendar 미리보기</h1>
      <p>
        모드: {mode === 'care' ? '돌봄 탭(㊴)' : 'SOS 날짜(⑫)'} · 범위 {range.start} ~ {range.end}
      </p>
      <p>선택한 날: {selected}</p>
      <div style={{ display: 'flex', gap: 8 }}>
        <Button variant="neutral" onClick={() => setMode(mode === 'care' ? 'sos' : 'care')}>
          모드 바꾸기
        </Button>
        <Button onClick={() => setOpen(true)}>달력 열기</Button>
      </div>

      <BottomSheet open={open} onOpenChange={setOpen} title="날짜 선택" hideTitle>
        <MonthCalendar
          variant={mode}
          selectedDate={selected}
          today={today}
          range={range}
          markedDates={marked}
          onSelect={(date) => {
            setSelected(date);
            setOpen(false);
          }}
        />
      </BottomSheet>
    </main>
  );
}
