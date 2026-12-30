// 담당 E · 상세·수정의 첫 조회 경계. 백그라운드 조회 실패로 작성 중인 폼을 내리지 않는다.
import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { useGetNoticesId, type GetAdminNoticeResponseDto } from '@gilnyang/api/admin';
import { ErrorState, Skeleton } from '@gilnyang/ui';

import { NoticeNotFound } from './NoticeNotFound';
import * as styles from './NoticeContent.css';

export function NoticeLoading() {
  return (
    <div aria-busy="true" className={styles.stack}>
      <Skeleton width="30%" height={32} />
      <Skeleton width="15%" height={18} />
      <div className={styles.columns}>
        <div className={styles.stack}>
          <Skeleton height={48} />
          <Skeleton height={300} />
        </div>
        <Skeleton height={647} radius="r4" />
      </div>
    </div>
  );
}

interface NoticeResourceProps {
  id: number;
  page: number;
  editing?: boolean;
  children: (notice: GetAdminNoticeResponseDto) => ReactNode;
}

export function NoticeResource({ id, page, editing, children }: NoticeResourceProps) {
  const query = useGetNoticesId(id);
  if (query.isPending) return <NoticeLoading />;
  if (query.isError && !(editing && query.data)) {
    const status = query.error.response?.status;
    if (status === 401) redirect('/login');
    if (status === 404) return <NoticeNotFound page={page} />;
    return <ErrorState onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  }
  return query.data && children(query.data);
}
