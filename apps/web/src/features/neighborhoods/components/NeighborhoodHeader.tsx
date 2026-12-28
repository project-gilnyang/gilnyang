// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 활동 동네 화면 머리말 (뒤로 가기 · 제목)
// 📍 이 파일: apps/web/src/features/neighborhoods/components/NeighborhoodHeader.tsx
// 🔨 상태: 구현(2026-12-28)
// ══════════════════════════════════════════════════════════════
import { ChevronLeftIcon } from '@heroicons/react/24/outline';

import * as styles from './NeighborhoodsPage.css';

export function NeighborhoodHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className={styles.header}>
      <button type="button" className={styles.backButton} aria-label="뒤로 가기" onClick={onBack}>
        <ChevronLeftIcon className={styles.backIcon} />
      </button>
      <h1 className={styles.title}>{title}</h1>
    </header>
  );
}
