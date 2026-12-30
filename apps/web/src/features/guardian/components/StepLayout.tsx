'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 승급 단계 화면 공통 틀 (헤더 · 진행 막대 · 하단 버튼)
// 📍 이 파일: apps/web/src/features/guardian/components/StepLayout.tsx
// 🔨 상태: 구현(2026-12-24) — 승급 A에서 사용. 위저드 · 승급 B도 같은 틀을 쓸 예정.
// 📚 정책 04 §6.14 · Figma `㉕`~`㉚` (98:3 · 98:25 · 98:75), 하단 버튼 쌍 BottomActions(999:883)
// ══════════════════════════════════════════════════════════════
import type { ReactNode } from 'react';
import { ChevronLeftIcon, XMarkIcon } from '@heroicons/react/24/outline';

import { Button } from '@gilnyang/ui';

import * as styles from './StepLayout.css';

export interface StepLayoutProps {
  /** 헤더 제목. 비우면 그리지 않아요(완료 화면). */
  title?: string;
  /**
   * 진행 표시. 없으면 막대를 그리지 않아요(동네 검색 · 완료 화면).
   * `current`가 0이면 번호 없이 회색 줄만 그려요(위저드 Step 0, 정책 04 §6.14).
   */
  progress?: { current: number; total: number };
  /** 왼쪽 위 버튼: 흐름 닫기(✕) 또는 뒤로(<) */
  leading: { icon: 'close' | 'back'; onClick: () => void };
  /** 하단 고정 버튼. 없으면 그리지 않아요. */
  footer?: ReactNode;
  /** true면 본문 여백 없이 그려요(동네 검색처럼 자기 여백이 있는 부품). */
  flush?: boolean;
  children: ReactNode;
}

export function StepLayout({ title, progress, leading, footer, flush, children }: StepLayoutProps) {
  const LeadingIcon = leading.icon === 'close' ? XMarkIcon : ChevronLeftIcon;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.leadingButton}
          aria-label={leading.icon === 'close' ? '닫기' : '뒤로 가기'}
          onClick={leading.onClick}
        >
          <LeadingIcon className={styles.leadingIcon} aria-hidden />
        </button>
        {title && <h1 className={styles.headerTitle}>{title}</h1>}
      </header>
      {progress &&
        (progress.current === 0 ? (
          <div className={styles.progressTrack} aria-hidden />
        ) : (
          <div
            className={styles.progressTrack}
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={progress.total}
            aria-valuenow={progress.current}
            aria-label={`${progress.total}단계 중 ${progress.current}단계`}
          >
            <div
              className={styles.progressBar}
              style={{ width: `${(progress.current / progress.total) * 100}%` }}
            />
          </div>
        ))}
      {flush ? children : <div className={styles.content}>{children}</div>}
      {footer && (
        <div className={styles.ctaDock}>
          <div className={styles.ctaInner}>{footer}</div>
        </div>
      )}
    </div>
  );
}

export interface StepIntroProps {
  title: string;
  text: string;
}

/** 단계 제목(16 Bold) + 설명(13) */
export function StepIntro({ title, text }: StepIntroProps) {
  return (
    <div className={styles.intro}>
      <h2 className={styles.introTitle}>{title}</h2>
      <p className={styles.introText}>{text}</p>
    </div>
  );
}

export interface StepFooterProps {
  /** `이전` 버튼. 없으면 다음 버튼만 꽉 차게(Step 1). */
  onPrev?: () => void;
  nextLabel: string;
  onNext: () => void;
  nextDisabled?: boolean;
  nextLoading?: boolean;
  nextLoadingText?: string;
}

/** 하단 `이전` + 다음 버튼 (Figma BottomActions 999:883) */
export function StepFooter({
  onPrev,
  nextLabel,
  onNext,
  nextDisabled = false,
  nextLoading = false,
  nextLoadingText,
}: StepFooterProps) {
  return (
    <>
      {onPrev && (
        <Button
          variant="secondary"
          size="lg"
          className={styles.prevButton}
          disabled={nextLoading}
          onClick={onPrev}
        >
          이전
        </Button>
      )}
      <Button
        variant="primary"
        size="lg"
        fullWidth={!onPrev}
        className={onPrev ? styles.nextButton : undefined}
        disabled={nextDisabled}
        loading={nextLoading}
        loadingText={nextLoadingText}
        onClick={onNext}
      >
        {nextLabel}
      </Button>
    </>
  );
}
