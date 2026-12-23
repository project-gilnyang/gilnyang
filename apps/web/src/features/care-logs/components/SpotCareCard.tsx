'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 돌봄 탭 밥자리 카드 (`㊲` · `㊳` · `㊵`, `㊲-10` 배지, `㊲-11` 이웃 급식)
// 📍 이 파일: apps/web/src/features/care-logs/components/SpotCareCard.tsx
// 🔨 상태: 구현(2026-12-22) — 사진 · 이름 · 삭제/숨김 배지 · 급식 버튼(날짜별 모양) · 메모 줄. 사진은 공용 SafeImage(없음 · 실패 시 🐱, 2026-12-23).
// 📚 정책 04 §6.2~§6.5 · Figma 정책 메모 252:363 · 카드 175:738
// ══════════════════════════════════════════════════════════════
import Image from 'next/image';
import Link from 'next/link';
import { ChevronRightIcon } from '@heroicons/react/24/outline';

import { SafeImage } from '@gilnyang/ui';

import type { CareLogsDaySpotDto } from '@gilnyang/api/user';

import { formatFedTime } from '../care-date';
import * as styles from './SpotCareCard.css';

/** 오늘 · 지난 날짜 · 미래 날짜 */
export type DayKind = 'today' | 'past' | 'future';

export interface SpotCareCardProps {
  spot: CareLogsDaySpotDto;
  dayKind: DayKind;
  /** 오늘 급식 기록(true) · 해제(false) */
  onToggleFeed: (spotId: number, fed: boolean) => void;
  /** 메모 줄을 누르면 (오늘: 작성 · 수정 시트, 지난 날짜: 읽기 전용 시트) */
  onOpenMemo: (spot: CareLogsDaySpotDto) => void;
}

export function SpotCareCard({ spot, dayKind, onToggleFeed, onOpenMemo }: SpotCareCardProps) {
  // 메모 줄: 미래는 없음, 지난 날짜는 메모가 있을 때만 (Figma 메모)
  const showMemoRow = dayKind === 'today' || (dayKind === 'past' && spot.memo !== null);

  return (
    <article className={styles.card}>
      {/* 사진 · 이름을 누르면 C의 밥자리 상세(⑥). 삭제된 밥자리는 C가 ㉞로 보여 줘요. */}
      <Link href={`/feeding-spots/${spot.spotId}`} className={styles.imageLink}>
        {/* 사진이 없거나 못 불러오면(5분 서명 URL 만료 포함) 회색 + 🐱 (정책 00 §4.3, E SafeImage).
            서명 URL은 5분짜리라 Next 이미지 최적화를 끄고 그대로 써요(정책 03 §3.5). */}
        <SafeImage
          src={spot.imageUrl}
          alt=""
          renderImage={(image) => <Image {...image} fill sizes="372px" unoptimized />}
        />
        <span className={styles.overlay}>
          {spot.isDeleted && <span className={styles.badge}>삭제</span>}
          {!spot.isDeleted && spot.isHiddenByAdmin && <span className={styles.badge}>숨김</span>}
          <span className={styles.name}>{spot.alias}</span>
        </span>
      </Link>

      <FeedButton spot={spot} dayKind={dayKind} onToggleFeed={onToggleFeed} />

      {showMemoRow && (
        <button type="button" className={styles.memoRow} onClick={() => onOpenMemo(spot)}>
          <span aria-hidden>📝</span>
          <span className={styles.memoText({ filled: spot.memo !== null })}>
            {spot.memo?.content ?? '메모 남기기'}
          </span>
          <ChevronRightIcon className={styles.memoChevron} aria-hidden />
        </button>
      )}
    </article>
  );
}

/** 급식 버튼. 누를 수 있는 건 오늘 · 내 기록(또는 기록 없음)일 때뿐이에요. */
function FeedButton({
  spot,
  dayKind,
  onToggleFeed,
}: Pick<SpotCareCardProps, 'spot' | 'dayKind' | 'onToggleFeed'>) {
  const { careLog } = spot;

  if (dayKind === 'future') {
    return <div className={styles.feedButton({ tone: 'muted' })}>예정된 돌봄</div>;
  }

  // 이웃이 SOS로 급식한 날: 회색 읽기 전용 (㊲-11, 오늘도 누를 수 없음)
  if (careLog?.type === 'SOS_NEIGHBOR') {
    return (
      <div className={styles.feedButton({ tone: 'muted' })}>
        🤝 {formatFedTime(careLog.fedAt)} 이웃이 급식했어요
      </div>
    );
  }

  if (dayKind === 'past') {
    return careLog ? (
      <div className={styles.feedButton({ tone: 'done' })}>
        ✅ {formatFedTime(careLog.fedAt)} 급식 완료
      </div>
    ) : (
      <div className={styles.feedButton({ tone: 'muted' })}>급식 기록 없음</div>
    );
  }

  // 오늘: 기록하기 ↔ 완료 (완료를 다시 누르면 확인 없이 바로 해제)
  return careLog ? (
    <button
      type="button"
      className={styles.feedButton({ tone: 'done' })}
      onClick={() => onToggleFeed(spot.spotId, false)}
    >
      ✅ {formatFedTime(careLog.fedAt)} 급식 완료
    </button>
  ) : (
    <button
      type="button"
      className={styles.feedButton({ tone: 'primary' })}
      onClick={() => onToggleFeed(spot.spotId, true)}
    >
      🥣 급식 기록하기
    </button>
  );
}
