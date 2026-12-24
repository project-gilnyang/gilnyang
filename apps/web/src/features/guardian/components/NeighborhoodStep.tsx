'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 활동 동네 단계 (거점 1 · 2 칸 + 동네 검색)
// 📍 이 파일: apps/web/src/features/guardian/components/NeighborhoodStep.tsx
// 🔨 상태: 구현(2026-12-24) — 승급 A에서 사용. 위저드 Step 2 · 승급 B Step 2도 같은 부품을 쓸 예정.
//    `동네 검색` · `변경` · 거점 2 칸을 누르면 같은 주소에서 C의 NeighborhoodSearch 화면으로 바꿔 그려요.
// 📚 정책 04 §6.14(동네 고르기) · Figma `㉖` 98:25 · `㉗` 98:50 · 거점 2 설정 92:119 · 동네 검색 92:2
// ══════════════════════════════════════════════════════════════
import { useState } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';

import { NeighborhoodSearch, type NeighborhoodRegion } from '@/components/NeighborhoodSearch';

import type { PromotionRegion, PromotionSlots } from '../promotion-store';
import * as styles from './NeighborhoodStep.css';
import { StepFooter, StepIntro, StepLayout } from './StepLayout';

export interface NeighborhoodStepProps {
  /** 헤더 제목 (예: `수호집사 승급 (2/3)`) */
  title: string;
  progress: { current: number; total: number };
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  /** 다음 버튼 문구 (예: `다음: 초대 코드 입력`) */
  nextLabel: string;
  slots: PromotionSlots;
  onChangeSlot: (index: 0 | 1, region: PromotionRegion | null) => void;
}

export function NeighborhoodStep({
  title,
  progress,
  onClose,
  onPrev,
  onNext,
  nextLabel,
  slots,
  onChangeSlot,
}: NeighborhoodStepProps) {
  /** 동네 검색 중인 거점 (null이면 거점 목록) */
  const [searching, setSearching] = useState<0 | 1 | null>(null);

  if (searching !== null) {
    const other = slots[searching === 0 ? 1 : 0];
    return (
      <StepLayout
        title={`거점 ${searching + 1} · 동네 검색`}
        leading={{ icon: 'back', onClick: () => setSearching(null) }}
        flush
      >
        <NeighborhoodSearch
          mode="select-1-or-2"
          // 다른 거점에 고른 동네는 `이미 설정됨`으로 보여 줘요(중복 선택 방지).
          existing={other ? [{ regionCode: other.regionCode, slot: searching === 0 ? 2 : 1 }] : []}
          onConfirm={(regions: NeighborhoodRegion[]) => {
            const [region] = regions;
            if (region) {
              onChangeSlot(searching, {
                regionCode: region.regionCode,
                regionName: region.regionName,
              });
            }
            setSearching(null);
          }}
        />
      </StepLayout>
    );
  }

  const [first, second] = slots;

  return (
    <StepLayout
      title={title}
      progress={progress}
      leading={{ icon: 'close', onClick: onClose }}
      footer={
        <StepFooter onPrev={onPrev} nextLabel={nextLabel} nextDisabled={!first} onNext={onNext} />
      }
    >
      <StepIntro
        title="활동 동네 설정 (최대 2곳)"
        text="설정한 동네 중심 반경 3km 이내의 비밀 밥자리와 아픈 아이 긴급 제보만 확인할 수 있어요."
      />

      <div className={styles.slotList}>
        {/* 거점 1 · 필수 */}
        <div className={styles.slot({ state: first ? 'filled' : 'empty' })}>
          <div className={styles.slotTexts}>
            <p className={styles.slotLabel({ tone: 'brand' })}>거점 1 · 필수</p>
            <p className={styles.slotValue({ tone: first ? 'filled' : 'prompt' })}>
              {first ? formatSlotRegion(first) : '+  활동 동네를 검색해 설정해 주세요'}
            </p>
          </div>
          <button type="button" className={styles.chipButton} onClick={() => setSearching(0)}>
            {first ? '변경' : '동네 검색'}
          </button>
        </div>

        {/* 거점 2 · 선택 */}
        {second ? (
          <div className={styles.slot({ state: 'filled' })}>
            <div className={styles.slotTexts}>
              <p className={styles.slotLabel({ tone: 'brand' })}>거점 2 · 선택</p>
              <p className={styles.slotValue({ tone: 'filled' })}>{formatSlotRegion(second)}</p>
            </div>
            <div className={styles.slotActions}>
              <button type="button" className={styles.chipButton} onClick={() => setSearching(1)}>
                변경
              </button>
              <button
                type="button"
                className={styles.removeButton}
                aria-label="거점 2 지우기"
                onClick={() => onChangeSlot(1, null)}
              >
                <XMarkIcon className={styles.removeIcon} aria-hidden />
              </button>
            </div>
          </div>
        ) : first ? (
          <button
            type="button"
            className={styles.slot({ state: 'addable' })}
            onClick={() => setSearching(1)}
          >
            <span className={styles.slotTexts}>
              <span className={styles.slotLabel({ tone: 'muted' })}>거점 2 · 선택</span>
              <span className={styles.slotValue({ tone: 'muted' })}>
                {'+  두 번째 활동 동네 추가 (선택)'}
              </span>
            </span>
          </button>
        ) : (
          <div className={styles.slot({ state: 'locked' })} aria-disabled>
            <div className={styles.slotTexts}>
              <p className={styles.slotLabel({ tone: 'disabled' })}>거점 2 · 선택</p>
              <p className={styles.slotValue({ tone: 'disabled' })}>
                거점 1을 먼저 설정하면 추가할 수 있어요
              </p>
            </div>
          </div>
        )}
      </div>

      <p className={styles.note}>활동 동네는 동네별로 설정한 날부터 14일 동안 바꿀 수 없어요.</p>
    </StepLayout>
  );
}

/** `마포구 연남동 (반경 3km)` — 동네 이름은 C 검색 결과의 `구 + 동` 그대로(Figma의 `서울` 앞부분 없음) */
function formatSlotRegion(region: PromotionRegion): string {
  return `${region.regionName} (반경 3km)`;
}
