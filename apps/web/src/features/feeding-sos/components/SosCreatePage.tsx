'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — SOS 작성 화면 (⑪ ~ ⑮)
// 📍 이 파일: apps/web/src/features/feeding-sos/components/SosCreatePage.tsx
// 🔨 상태: 구현(2026-12-22) — 날짜 칩 · 날짜 시트(⑫) · 시간대 칩(지난 시간대 비활성) · 메모 10~200자 · 전송 → ⑮.
//    대상 밥자리 카드는 C 밥자리 상세로 사진 · 별칭 · 상세 주소를 채워요. 404면 ㉟, 불러오는 중 · 그 밖의 실패면 회색 자리
//    (2026-12-30 사용자 결정: 카드 실패는 정책 00 §4.3의 ㊽ 대신 회색 자리, 정책 미개정).
//    밥자리 상세의 view가 OWNER_NO_SOS가 아니거나(삭제 · 숨김 · 진행 중 SOS · 남의 것) 전송이 404 · 403이면
//    스낵바 `지금은 SOS를 요청할 수 없는 밥자리예요.` + 밥자리 상세로 이동(2026-12-31 사용자 결정, 정책 미개정).
//    ✕는 기록이 없으면 밥자리 상세로(2026-12-31, 다른 화면과 같은 방식).
// 📚 정책 04 §6.6 · Figma `⑪` 84:2 · `⑪-2` 216:322 · `⑫` 84:84 · `⑭` 84:43 · `⑮` 86:2 · 메모 252:373
//
// POST /api/v1/feeding-spots/:spotId/sos | 가드 M, A, G, S | SOS 작성
// ══════════════════════════════════════════════════════════════
import { useEffect, useId, useState } from 'react';
import Image from 'next/image';
import { notFound, useRouter } from 'next/navigation';
import { XMarkIcon } from '@heroicons/react/24/outline';

import type { SosDetailResponseDto } from '@gilnyang/api/user';
import { countGraphemes, nowKst, TEXT_LENGTH, todayKst } from '@gilnyang/shared';
import { BottomSheet, Button, SafeImage } from '@gilnyang/ui';

import { MonthCalendar } from '@/components/MonthCalendar';

import { extractApiStatus } from '../api-error';
import { useCreateSos, useSosTargetSpot, useSosUnavailableRedirect } from '../hooks/useFeedingSos';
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

  // 다른 화면과 같은 방식: 기록이 있으면 뒤로, 없으면(주소 직접 입력) 밥자리 상세로 바꿔요.
  const close = () =>
    window.history.length > 1 ? router.back() : router.replace(`/feeding-spots/${spotId}`);

  return <SosCreateForm spotId={spotId} onClose={close} onCreated={setSent} />;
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

  const leaveUnavailable = useSosUnavailableRedirect(spotId);
  const { submit, isPending } = useCreateSos(spotId, {
    onCreated,
    onDateOutOfRange: () => {
      setToday(todayKst());
      setTargetDate(null);
    },
    onUnavailable: leaveUnavailable,
  });

  // 상세의 `부재 중 급식 SOS 요청하기`가 보이는 조건(OWNER_NO_SOS)이 아니면 작성할 수 없어요.
  // 삭제한 내 밥자리는 view가 null이에요. 카드와 같은 캐시라 요청은 한 번이에요.
  const { data: spot } = useSosTargetSpot(spotId);
  const spotView = spot?.view;
  useEffect(() => {
    if (spot !== undefined && spotView !== 'OWNER_NO_SOS') leaveUnavailable();
  }, [spot, spotView, leaveUnavailable]);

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
          <TargetSpotCard spotId={spotId} />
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

/** 대상 밥자리 카드 (Figma ⑪ 84:9). 불러오는 중이거나 실패하면 회색 자리만 그려요. */
function TargetSpotCard({ spotId }: { spotId: number }) {
  const { data: spot, error } = useSosTargetSpot(spotId);

  // 없거나 볼 수 없는 밥자리 → 화면 전체를 ㉟로 (정책 00 §4.3, SOS 상세와 같은 방식)
  if (error && extractApiStatus(error) === 404) notFound();

  if (!spot) {
    return (
      <div className={styles.spotCard} aria-label="대상 밥자리 정보를 불러오는 중이에요">
        <div className={styles.spotThumb} />
        <div className={styles.spotTexts}>
          <span className={styles.placeholderBar({ size: 'title' })} />
          <span className={styles.placeholderBar({ size: 'sub' })} />
        </div>
      </div>
    );
  }

  // SOS는 작성자만 만들어서 상세 주소(address)를 받아요. 없으면 구+동으로 대신해요(SOS 상세와 같은 방식).
  const place = spot.address ?? spot.regionName;

  return (
    <div className={styles.spotCard}>
      <div className={styles.spotThumb}>
        {/* 사진이 없거나 못 불러오면(5분 서명 URL 만료 포함) 회색 + 🐱 (정책 00 §4.3, E SafeImage) */}
        <SafeImage
          src={spot.photos[0]}
          alt=""
          renderImage={(image) => <Image {...image} fill sizes="56px" unoptimized />}
        />
      </div>
      <div className={styles.spotTexts}>
        <p className={styles.spotName}>{spot.alias}</p>
        <p className={styles.spotAddress}>{place} 인근</p>
      </div>
    </div>
  );
}
