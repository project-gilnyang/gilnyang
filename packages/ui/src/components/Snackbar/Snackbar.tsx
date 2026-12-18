// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 공용 Snackbar 컴포넌트
// 📍 이 파일: packages/ui/src/components/Snackbar/Snackbar.tsx
// 🔨 상태: 공통 메시지 표시 및 대기열 Host 구현.
// 🔗 협력 및 연결 — Snackbar.css.ts, stores/snackbar.store.ts, 앱별 AppProviders.
// 📚 근거 — 정책 00 §4.2·§4.3, 05 §3.2·§3.3, 07 §3.3·§4.2.
// ══════════════════════════════════════════════════════════════
'use client';

import clsx from 'clsx';
import { useEffect, useState } from 'react';

import { useSnackbarStore } from '../../stores/snackbar.store';
import { announcementRegion, host, message as messageStyle, messageExiting } from './Snackbar.css';

/** Snackbar에 표시할 메시지의 시각적 표현입니다. */
export interface SnackbarProps {
  /** 성공·실패·안내 유형과 관계없이 표시할 문구입니다. */
  message: string;
  /** 호출 화면에서 추가할 스타일 클래스입니다. */
  className?: string;
}

/** 정책에 맞는 단일 중립 스타일의 메시지입니다. */
export function Snackbar({ message, className }: SnackbarProps) {
  return <SnackbarSurface message={message} className={className} />;
}

function SnackbarSurface({
  message,
  className,
  exiting = false,
  ariaHidden = false,
}: SnackbarProps & { exiting?: boolean; ariaHidden?: boolean }) {
  return (
    <div
      className={clsx(messageStyle, exiting && messageExiting, className)}
      aria-hidden={ariaHidden || undefined}
    >
      {message}
    </div>
  );
}

/**
 * Zustand 대기열의 현재 메시지를 표시하고 3초 후 다음 메시지로 넘기는 Host입니다.
 *
 * @remarks 앱별 Provider에서 한 번 렌더링하고 `className`으로 fixed 위치, safe area,
 * z-index를 지정합니다. 이 공용 Host는 Next.js Router나 앱별 배치값에 의존하지 않습니다.
 */
export interface SnackbarHostProps {
  /** 앱별 화면 배치를 위한 Host 클래스입니다. */
  className?: string;
}

const DISPLAY_DURATION_MS = 3000;
const EXIT_DURATION_MS = 160;

export function SnackbarHost({ className }: SnackbarHostProps) {
  const current = useSnackbarStore((state) => state.queue[0]);
  const removeCurrent = useSnackbarStore((state) => state.removeCurrent);
  const announceCurrent = useSnackbarStore((state) => state.announceCurrent);
  const globalAnnouncement = useSnackbarStore((state) => state.globalAnnouncement);
  const [exitingId, setExitingId] = useState<number | null>(null);
  const currentId = current?.id;

  useEffect(() => {
    if (current) announceCurrent(current);
  }, [announceCurrent, current]);

  useEffect(() => {
    if (currentId === undefined) return;

    const timer = window.setTimeout(() => setExitingId(currentId), DISPLAY_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [currentId]);

  useEffect(() => {
    if (currentId === undefined || exitingId !== currentId) return;

    const timer = window.setTimeout(() => {
      removeCurrent(currentId);
      setExitingId(null);
    }, EXIT_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [currentId, exitingId, removeCurrent]);

  return (
    <div className={clsx(host, className)}>
      <div className={announcementRegion} role="status" aria-live="polite" aria-atomic="true">
        {globalAnnouncement && (
          <span key={globalAnnouncement.id}>{globalAnnouncement.message}</span>
        )}
      </div>
      {current && (
        <SnackbarSurface
          key={current.id}
          message={current.message}
          exiting={exitingId === current.id}
          ariaHidden
        />
      )}
    </div>
  );
}
