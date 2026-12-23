'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 공용 안부 챙기기 토글 (`⑤` 상세 · `④` 지도 카드 공용)
// 📍 이 파일: apps/web/src/features/cats/components/CareToggle.tsx
// 📚 근거 — 02 §6.12 (낙관적 업데이트 · 연타 방지 · 실패 롤백 + 스낵바).
// ══════════════════════════════════════════════════════════════
import { HeartIcon as HeartOutlineIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';

import { useCareToggle } from '../hooks/useCatDetail';
import * as styles from './CareToggle.css';

export interface CareToggleProps {
  catId: number;
  isCared: boolean;
  onUnauthenticated?: () => void;
  onSuccessChange?: (nextCared: boolean, careCount?: number) => void;
  fullWidth?: boolean;
  className?: string;
}

export function CareToggle({
  catId,
  isCared,
  onUnauthenticated,
  onSuccessChange,
  fullWidth = true,
  className,
}: CareToggleProps) {
  const { toggle, isPending } = useCareToggle({
    catId,
    isCared,
    onUnauthenticated,
    onSuccessChange,
  });

  const buttonClass = `${styles.button({ cared: isCared, fullWidth })}${className ? ` ${className}` : ''}`;

  return (
    <button
      type="button"
      className={buttonClass}
      aria-pressed={isCared}
      aria-busy={isPending}
      onClick={toggle}
    >
      {isCared ? (
        <HeartSolidIcon className={styles.icon({ cared: true })} aria-hidden />
      ) : (
        <HeartOutlineIcon className={styles.icon({ cared: false })} aria-hidden />
      )}
      <span>{isCared ? '안부 챙기는 중' : '계속 안부 챙기기'}</span>
    </button>
  );
}
