'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` 상세: 불러오기 경계
// 📍 이 파일: apps/admin/src/features/contents/components/ContentDetailPage.tsx
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — ContentDetail.tsx, ContentNotFound.tsx
// ══════════════════════════════════════════════════════════════
//
// 불러오는 중 → 뼈대 / 401 → 로그인 / 404 → 찾을 수 없음 / 그 밖의 오류 → 다시 시도.
import { redirect } from 'next/navigation';

import { useGetContentsTypeId } from '@gilnyang/api/admin';
import { ErrorState, Skeleton } from '@gilnyang/ui';

import type { ContentListParams, ContentType } from '../utils/content-params';
import { ContentDetail } from './ContentDetail';
import * as styles from './ContentDetail.css';
import { ContentNotFound } from './ContentNotFound';

export function ContentDetailPage({
  type,
  id,
  list,
}: {
  type: ContentType;
  id: number;
  list: ContentListParams;
}) {
  const query = useGetContentsTypeId(type, id);

  if (query.isPending) {
    return (
      <div aria-busy="true" className={styles.stack}>
        <Skeleton width="30%" height={32} />
        <Skeleton width="15%" height={18} />
        <Skeleton height={500} radius="r4" />
      </div>
    );
  }
  if (query.isError && !query.data) {
    const status = query.error.response?.status;
    if (status === 401) redirect('/login');
    if (status === 404) return <ContentNotFound type={type} list={list} />;
    return <ErrorState onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  }
  return query.data && <ContentDetail type={type} content={query.data} list={list} />;
}
