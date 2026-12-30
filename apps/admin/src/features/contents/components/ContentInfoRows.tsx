'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` 상세의 정보 줄
// 📍 이 파일: apps/admin/src/features/contents/components/ContentInfoRows.tsx
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — CatContentDetail.tsx, SpotContentDetail.tsx
// ══════════════════════════════════════════════════════════════
import type { ReactNode } from 'react';
import Link from 'next/link';

import type { GetAdminContentResponseDto } from '@gilnyang/api/admin';

import { ROLE_LABELS, formatDateTime } from '../utils/content-labels';
import * as styles from './ContentDetail.css';
import { ContentStatusBadge } from './ContentStatusBadge';

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.row}>
      <dt className={styles.rowLabel}>{label}</dt>
      <dd className={styles.rowValue}>{children}</dd>
    </div>
  );
}

/** 상태와 그 상태가 된 이유(숨긴 날 · 정지 · 삭제) */
export function StatusRows({ content }: { content: GetAdminContentResponseDto }) {
  const { status, hiddenAt, hiddenByAdminEmail, authorSuspendedAt, deletedAt } = content;
  return (
    <>
      <Row label="상태">
        <ContentStatusBadge status={status} />
      </Row>
      {status === 'HIDDEN' && hiddenAt && (
        <Row label="숨긴 날">
          {formatDateTime(hiddenAt)}
          {hiddenByAdminEmail && ` · ${hiddenByAdminEmail}`}
        </Row>
      )}
      {status === 'SUSPENDED_HIDDEN' && (
        <Row label="숨긴 이유">
          계정 정지{authorSuspendedAt && ` · ${formatDateTime(authorSuspendedAt)}`}
        </Row>
      )}
      {status === 'DELETED' && deletedAt && <Row label="삭제일">{formatDateTime(deletedAt)}</Row>}
    </>
  );
}

export function AuthorRow({
  content,
  showRole,
}: {
  content: GetAdminContentResponseDto;
  showRole?: boolean;
}) {
  const { authorId, authorNickname, authorRole } = content;
  return (
    <Row label="작성자">
      {authorNickname ?? '탈퇴한 사용자'}
      {showRole && authorRole && ` · ${ROLE_LABELS[authorRole]}`}
      <span aria-hidden="true">·</span>
      <Link className={styles.inlineLink} href={`/users/${authorId}`}>
        사용자 상세 ›
      </Link>
    </Row>
  );
}
