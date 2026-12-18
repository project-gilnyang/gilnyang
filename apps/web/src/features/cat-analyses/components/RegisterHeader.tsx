// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 도감 등록 화면 위쪽 제목 줄 (`새 안부 기록`)
// 📍 이 파일: apps/web/src/features/cat-analyses/components/RegisterHeader.tsx
// 🔨 상태: Figma `125:213` 기준. `onBack`이 없으면 `<`를 숨긴다(㉜-1 · ㉜-2 · ㉜-3, 02 §6.3).
// ══════════════════════════════════════════════════════════════
import { ChevronLeftIcon } from '@heroicons/react/24/outline';

import * as styles from './RegisterHeader.css';

export interface RegisterHeaderProps {
  onBack?: () => void;
}

export function RegisterHeader({ onBack }: RegisterHeaderProps) {
  return (
    <header className={styles.header}>
      {onBack && (
        <button type="button" className={styles.back} onClick={onBack} aria-label="뒤로 가기">
          <ChevronLeftIcon className={styles.backIcon} aria-hidden />
        </button>
      )}
      <h1 className={styles.title}>새 안부 기록</h1>
    </header>
  );
}
