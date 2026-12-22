'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — SOS 작성 화면 (⑪ ~ ⑮)
// 📍 이 파일: apps/web/src/features/feeding-sos/components/SosCreatePage.tsx
// 🔨 상태: 구현(2026-12-22) — 날짜 칩 · 날짜 시트(⑫) · 시간대 칩(지난 시간대 비활성) · 메모 10~200자 · 전송 → ⑮.
//    대상 밥자리 카드는 C의 밥자리 상세 API가 없어 자리만 그려요(TODO C).
// 📚 정책 04 §6.6 · Figma `⑪` 84:2 · `⑪-2` 216:322 · `⑫` 84:84 · `⑭` 84:43 · `⑮` 86:2 · 메모 252:373
//
// POST /api/v1/feeding-spots/:spotId/sos | 가드 M, A, G, S | SOS 작성
// ══════════════════════════════════════════════════════════════
import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { XMarkIcon } from '@heroicons/react/24/outline';

import type { SosDetailResponseDto } from '@gilnyang/api/user';
import { countGraphemes, nowKst, TEXT_LENGTH, todayKst } from '@gilnyang/shared';
import { BottomSheet, Button } from '@gilnyang/ui';

import { MonthCalendar } from '@/components/MonthCalendar';

import { useCreateSos } from '../hooks/useFeedingSos';
import {
  formatMonthDay,
  formatMonthDayWeekday,
  isSlotPassed,
  nextDay,
  sosDateRange,
  TIME_SLOT_OPTIONS,
  type SosTimeSlot,
} from '../sos-form';
import * as styles from './SosCreatePage.css';
import { SosSentView } from './SosSentView';

const MEMO_MIN = TEXT_LENGTH.sosMemo.min;
const MEMO_MAX = TEXT_LENGTH.sosMemo.max;

export interface SosCreatePageProps {
  spotId: number;
}

export function SosCreatePage({ spotId }: SosCreatePageProps) {
  const router = useRouter();
  // 전송에 성공하면 같은 주소에서 ⑮로 바꿔 그려요(새로고침하면 빈 폼, Figma 메모).
  const [sent, setSent] = useState<SosDetailResponseDto | null>(null);

  if (sent) {
    return <SosSentView sos={sent} onConfirm={() => router.replace(`/feeding-spots/${spotId}`)} />;
  }

  return <SosCreateForm spotId={spotId} onClose={() => router.back()} onCreated={setSent} />;
}

interface SosCreateFormProps {
  spotId: number;
  onClose: () => void;
  onCreated: (sos: SosDetailResponseDto) => void;
}

function SosCreateForm({ spotId, onClose, onCreated }: SosCreateFormProps) {
  const memoId = useId();

  // 오늘(KST). 폼을 연 채 자정이 지나 서버가 날짜를 거절하면 다시 계산해요.
  const [today, setToday] = useState(() => todayKst());
  const [targetDate, setTargetDate] = useState<string | null>(null);
  const [timeSlot, setTimeSlot] = useState<SosTimeSlot>('ANY');
  const [memo, setMemo] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pendingDate, setPendingDate] = useState<string | null>(null);

  const { submit, isPending } = useCreateSos(spotId, {
    onCreated,
    onDateOutOfRange: () => {
      setToday(todayKst());
      setTargetDate(null);
    },
  });

  const tomorrow = nextDay(today);
  const range = sosDateRange(today);
  // 그릴 때마다 지금 시각으로 다시 봐요(칩을 누르는 등 화면이 바뀌면 갱신).
  const hour = nowKst().hour();

  const memoLength = countGraphemes(memo.trim());
  const slotPassed = targetDate !== null && isSlotPassed(timeSlot, targetDate, today, hour);
  const canSubmit = targetDate !== null && !slotPassed && memoLength >= MEMO_MIN;

  /** 날짜를 바꿨을 때 고른 시간대가 이미 지났으면 무관으로 되돌려요. */
  function chooseDate(date: string) {
    setTargetDate(date);
    if (isSlotPassed(timeSlot, date, today, hour)) setTimeSlot('ANY');
  }

  function openSheet() {
    setPendingDate(targetDate);
    setSheetOpen(true);
  }

  function confirmSheet() {
    if (pendingDate === null) return;
    chooseDate(pendingDate);
    setSheetOpen(false);
  }

  function handleMemoChange(value: string) {
    // 200자를 넘는 입력은 받지 않아요(이모지 1개 = 1자).
    if (countGraphemes(value) > MEMO_MAX) return;
    setMemo(value);
  }

  function handleSubmit() {
    if (!canSubmit || targetDate === null) return;
    submit({ targetDate, timeSlot, memo: memo.trim() });
  }

  const pickedOther = targetDate !== null && targetDate !== today && targetDate !== tomorrow;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button type="button" className={styles.closeButton} aria-label="닫기" onClick={onClose}>
          <XMarkIcon className={styles.closeIcon} aria-hidden />
        </button>
        <h1 className={styles.headerTitle}>급식 SOS 요청하기</h1>
      </header>

      <div className={styles.content}>
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>대상 밥자리</h2>
          {/* TODO(C): 밥자리 상세 API(GET /feeding-spots/:spotId)가 생기면 사진 · 이름 · 주소를 채워요. */}
          <div className={styles.spotCard} aria-label="대상 밥자리 정보를 준비 중이에요">
            <div className={styles.spotThumb} />
            <div className={styles.spotTexts}>
              <span className={styles.placeholderBar({ size: 'title' })} />
              <span className={styles.placeholderBar({ size: 'sub' })} />
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>1. 도움이 필요한 날짜 (필수)</h2>
          <div className={styles.chipRow}>
            <button
              type="button"
              className={styles.chip({ selected: targetDate === today })}
              aria-pressed={targetDate === today}
              onClick={() => chooseDate(today)}
            >
              오늘({formatMonthDay(today)})
            </button>
            <button
              type="button"
              className={styles.chip({ selected: targetDate === tomorrow })}
              aria-pressed={targetDate === tomorrow}
              onClick={() => chooseDate(tomorrow)}
            >
              내일({formatMonthDay(tomorrow)})
            </button>
            <button
              type="button"
              className={styles.chip({ selected: pickedOther })}
              aria-pressed={pickedOther}
              aria-haspopup="dialog"
              onClick={openSheet}
            >
              {pickedOther ? formatMonthDayWeekday(targetDate) : '날짜선택'}
            </button>
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>2. 인계 시간대 (선택)</h2>
          <div className={styles.chipRow}>
            {TIME_SLOT_OPTIONS.map((option) => {
              const passed =
                targetDate !== null && isSlotPassed(option.value, targetDate, today, hour);
              const selected = timeSlot === option.value && !passed;
              return (
                <button
                  key={option.value}
                  type="button"
                  className={styles.chip({ selected })}
                  aria-pressed={selected}
                  disabled={passed}
                  onClick={() => setTimeSlot(option.value)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
          <p className={styles.slotGuide}>오전 6~12시 · 오후 12~18시 · 저녁/밤 18~24시</p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>
            <label htmlFor={memoId}>3. 이웃 수호집사에게 남길 메모 (필수 · 10자 이상)</label>
          </h2>
          <div className={styles.memoBox}>
            <textarea
              id={memoId}
              className={styles.memoInput}
              value={memo}
              placeholder="사료·물 보관 위치, 주의사항 등을 남겨 주세요."
              onChange={(event) => handleMemoChange(event.target.value)}
            />
            <p className={styles.memoCounter} aria-live="polite">
              ({countGraphemes(memo)}/{MEMO_MAX})
            </p>
          </div>
        </section>

        <p className={styles.notice}>
          반경 3km 내 인증된 수호집사에게만 밥자리 위치와 요청 알림이 전달됩니다.
        </p>
      </div>

      <div className={styles.ctaDock}>
        <div className={styles.ctaInner}>
          <Button
            variant="danger"
            size="lg"
            fullWidth
            disabled={!canSubmit}
            loading={isPending}
            loadingText="보내는 중…"
            onClick={handleSubmit}
          >
            수호집사에게 SOS 요청 보내기
          </Button>
        </div>
      </div>

      <BottomSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="날짜 선택"
        hideTitle
        footer={
          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled={pendingDate === null}
            onClick={confirmSheet}
          >
            {pendingDate === null
              ? '날짜를 골라 주세요'
              : `${formatMonthDayWeekday(pendingDate)} 선택하기`}
          </Button>
        }
      >
        <p className={styles.sheetTitle} aria-hidden>
          날짜 선택
        </p>
        <MonthCalendar
          variant="sos"
          selectedDate={pendingDate}
          today={today}
          range={range}
          onSelect={setPendingDate}
        />
      </BottomSheet>
    </div>
  );
}
