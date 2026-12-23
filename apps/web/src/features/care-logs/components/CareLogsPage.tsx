'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 돌봄 탭 화면 조합 (`㊲`~`㊶`)
// 📍 이 파일: apps/web/src/features/care-logs/components/CareLogsPage.tsx
// 🔨 상태: 구현(2026-12-22) — 고정 헤더(탭 · 월 · 주 스트립) · 월간 시트 · 카드 목록 · 로딩/오류/빈 화면 · 메모 시트. 카드 스켈레톤을 Figma ㊲-2 모양 + 공용 Skeleton으로(2026-12-23).
//    집사 안내 `㉔`는 승급 작업 때 만들어요(지금은 자리만).
// 📚 정책 04 §6.1~§6.5 · Figma 정책 메모 252:363
// ══════════════════════════════════════════════════════════════
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronDownIcon } from '@heroicons/react/24/outline';

import { useGetMe, type CareLogsDaySpotDto } from '@gilnyang/api/user';
import { todayKst } from '@gilnyang/shared';
import { BottomSheet, Button, Skeleton } from '@gilnyang/ui';

import { CareTabHeader } from '@/components/CareTabHeader';
import { formatMonthTitle, monthOf, MonthCalendar } from '@/components/MonthCalendar';

import { useCareCalendar, useDayCareLogs, useFeedToggle, useSaveMemo } from '../hooks/useCareLogs';
import { CareMemoSheet } from './CareMemoSheet';
import * as styles from './CareLogsPage.css';
import { SpotCareCard, type DayKind } from './SpotCareCard';
import { WeekStrip } from './WeekStrip';

/** C의 밥자리 등록(㊷) */
const SPOT_NEW_HREF = '/feeding-spots/new';

export function CareLogsPage() {
  const me = useGetMe({ query: { staleTime: 60_000 } });

  if (me.isPending) return <CareTabHeader activeTab="care-logs" />;
  if (me.data?.role !== 'GUARDIAN_BUTLER') {
    // TODO(D 승급 작업): 집사 돌봄 탭 안내 ㉔ (승급 A · B 입구). 비로그인은 A의 로그인 흐름.
    return (
      <>
        <CareTabHeader activeTab="care-logs" />
        <div className={styles.centerState}>
          <p className={styles.stateTitle}>수호집사가 되면 돌봄 일지를 쓸 수 있어요</p>
        </div>
      </>
    );
  }
  return <GuardianCareLogs />;
}

function GuardianCareLogs() {
  // 들어올 때마다 오늘. 새로고침하면 선택한 날짜는 기억하지 않아요(Figma 메모).
  const [today, setToday] = useState(todayKst);
  const [selectedDate, setSelectedDate] = useState(today);
  const [monthSheetOpen, setMonthSheetOpen] = useState(false);
  const [memoSpot, setMemoSpot] = useState<CareLogsDaySpotDto | null>(null);

  const calendar = useCareCalendar();
  const day = useDayCareLogs(selectedDate);
  const fedDates = useMemo(() => new Set(calendar.data?.fedDates), [calendar.data?.fedDates]);

  /** 날짜를 바꾸면 목록은 맨 위로 */
  function selectDate(date: string) {
    setSelectedDate(date);
    window.scrollTo({ top: 0 });
  }

  /** 자정이 지나 서버가 거절했을 때: 새 오늘로 옮기고 다시 불러요(유예 없음). */
  function moveToNewToday() {
    const newToday = todayKst();
    setMemoSpot(null);
    setToday(newToday);
    selectDate(newToday);
    void calendar.refetch();
  }

  const { toggle } = useFeedToggle(today, moveToNewToday);
  const saveMemo = useSaveMemo(today, moveToNewToday);

  const dayKind: DayKind =
    selectedDate === today ? 'today' : selectedDate < today ? 'past' : 'future';
  const loading = day.isPending || calendar.isPending;

  return (
    <>
      {/* 탭 · 월 · 주 스트립은 위에 고정, 아래 카드만 스크롤 (㊲-4) */}
      <div className={styles.stickyTop}>
        <CareTabHeader activeTab="care-logs" addHref={SPOT_NEW_HREF} addLabel="밥자리 등록하기" />
        <div className={styles.calendar}>
          <div className={styles.monthRow}>
            <button
              type="button"
              className={styles.monthButton}
              aria-label={`${formatMonthTitle(monthOf(selectedDate))}, 월간 달력 열기`}
              onClick={() => setMonthSheetOpen(true)}
            >
              {formatMonthTitle(monthOf(selectedDate))}
              <ChevronDownIcon className={styles.monthChevron} aria-hidden />
            </button>
            {selectedDate !== today && (
              <button type="button" className={styles.todayChip} onClick={() => selectDate(today)}>
                오늘
              </button>
            )}
          </div>
          <WeekStrip
            selectedDate={selectedDate}
            range={calendar.data?.range}
            fedDates={fedDates}
            hideDots={loading}
            onSelect={selectDate}
          />
        </div>
      </div>

      <div className={styles.list}>
        {day.isError ? (
          <div className={styles.centerState}>
            <span className={styles.stateIcon} aria-hidden>
              😿
            </span>
            <p className={styles.stateTitle}>불러오지 못했어요</p>
            <p className={styles.stateText}>
              네트워크 상태를 확인하고
              <br />
              다시 시도해 주세요.
            </p>
            <Button loading={day.isFetching} onClick={() => void day.refetch()}>
              다시 시도
            </Button>
          </div>
        ) : day.isPending ? (
          <>
            <SpotCardSkeleton />
            <SpotCardSkeleton />
            <span className={styles.visuallyHidden} role="status">
              불러오는 중이에요
            </span>
          </>
        ) : !day.data.hasEverCreatedSpot ? (
          <div className={styles.centerState}>
            <span className={styles.stateIcon} aria-hidden>
              🍚
            </span>
            <p className={styles.stateTitle}>등록된 밥자리가 없어요</p>
            <p className={styles.stateText}>
              밥자리를 등록하면 날짜별로
              <br />
              급식을 기록할 수 있어요.
            </p>
            <Link href={SPOT_NEW_HREF} className={styles.primaryLink}>
              첫 번째 밥자리 등록하기
            </Link>
          </div>
        ) : day.data.spots.length === 0 ? (
          <div className={styles.centerState}>
            <p className={styles.stateText}>🍚 이 날은 돌보던 밥자리가 없었어요</p>
          </div>
        ) : (
          day.data.spots.map((spot) => (
            <SpotCareCard
              key={spot.spotId}
              spot={spot}
              dayKind={dayKind}
              onToggleFeed={toggle}
              onOpenMemo={setMemoSpot}
            />
          ))
        )}
      </div>

      <BottomSheet
        open={monthSheetOpen}
        onOpenChange={setMonthSheetOpen}
        title="월간 달력"
        hideTitle
      >
        {calendar.data && (
          <MonthCalendar
            selectedDate={selectedDate}
            today={today}
            range={calendar.data.range}
            markedDates={calendar.data.fedDates}
            onSelect={(date) => {
              selectDate(date);
              setMonthSheetOpen(false);
            }}
          />
        )}
      </BottomSheet>

      <CareMemoSheet
        spot={memoSpot}
        date={selectedDate}
        editable={dayKind === 'today'}
        saving={saveMemo.isPending}
        onClose={() => setMemoSpot(null)}
        onSave={(spotId, content) =>
          saveMemo.mutate({ spotId, content }, { onSuccess: () => setMemoSpot(null) })
        }
      />
    </>
  );
}

/** 밥자리 카드 자리 (㊲-2, Figma 285:393 값). 로딩 안내는 목록에서 한 번만 읽혀요. */
function SpotCardSkeleton() {
  return (
    <div className={styles.skeletonCard} aria-hidden>
      <Skeleton width={150} height={20} radius="r1_5" />
      <Skeleton width={230} height={14} radius="r1_5" />
      <Skeleton height={120} radius="r3" />
      <Skeleton width={100} height={14} radius="r1_5" />
      <Skeleton height={40} radius="r2_5" />
    </div>
  );
}
