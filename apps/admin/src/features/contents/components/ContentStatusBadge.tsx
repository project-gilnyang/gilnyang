'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` 상태·SOS 배지
// 📍 이 파일: apps/admin/src/features/contents/components/ContentStatusBadge.tsx
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — ContentStatusBadge.css.ts, ContentsPage.tsx, ContentDetail.tsx
// ══════════════════════════════════════════════════════════════
import type { GetContentsTypeStatus } from '@gilnyang/api/admin';

import { STATUS_LABELS } from '../utils/content-labels';
import * as styles from './ContentStatusBadge.css';

const TONES = {
  VISIBLE: 'positive',
  HIDDEN: 'critical',
  SUSPENDED_HIDDEN: 'critical',
  DELETED: 'muted',
} as const;

export function ContentStatusBadge({ status }: { status: GetContentsTypeStatus }) {
  return <span className={styles.tone[TONES[status]]}>{STATUS_LABELS[status]}</span>;
}

export function SosBadge({ children }: { children: string }) {
  return <span className={styles.tone.warning}>{children}</span>;
}
