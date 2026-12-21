// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 안부 · 돌봄 탭 공용 헤더 (B `/cats` · D `/care-logs`)
// 📍 이 파일: apps/web/src/components/CareTabHeader.tsx
// 🔨 상태: 구현 — 탭 이동 + 오른쪽 `＋`(addHref가 있을 때만).
// 📚 근거 — 02 §6.15, Figma 999:828.
// ══════════════════════════════════════════════════════════════
import Link from 'next/link';

import { PlusIcon } from '@heroicons/react/24/outline';

import * as styles from './CareTabHeader.css';

const TABS = [
  { id: 'cats', label: '안부', href: '/cats' },
  { id: 'care-logs', label: '돌봄', href: '/care-logs' },
] as const;

export interface CareTabHeaderProps {
  activeTab: (typeof TABS)[number]['id'];
  /** 오른쪽 `＋`가 이동할 주소. 없으면 `＋`를 그리지 않는다. */
  addHref?: string;
  /** `＋`를 스크린 리더로 읽을 이름 */
  addLabel?: string;
}

export function CareTabHeader({ activeTab, addHref, addLabel = '추가하기' }: CareTabHeaderProps) {
  return (
    <header className={styles.header}>
      <nav className={styles.tabs} aria-label="안부 · 돌봄">
        {TABS.map((tab) => (
          <Link
            key={tab.id}
            href={tab.href}
            className={styles.tab({ active: tab.id === activeTab })}
            aria-current={tab.id === activeTab ? 'page' : undefined}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      {addHref && (
        <Link href={addHref} className={styles.addLink} aria-label={addLabel}>
          <PlusIcon width={24} height={24} aria-hidden />
        </Link>
      )}
    </header>
  );
}
