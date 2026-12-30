'use client';

import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import {
  useGetGuardianApplicationsId,
  type GetAdminGuardianApplicationResponseDto,
} from '@gilnyang/api/admin';
import { Skeleton, ErrorState } from '@gilnyang/ui';
import { GuardianApplicationNotFound } from './GuardianApplicationNotFound';
import * as styles from './GuardianApplicationDetail.css';

export function GuardianApplicationLoading() {
  return (
    <div className={styles.stack} aria-busy="true">
      <Skeleton width="25%" height={32} />
      <Skeleton width="35%" height={18} />
      <div className={styles.columns}>
        <Skeleton height={510} radius="r4" />
        <Skeleton height={490} radius="r4" />
      </div>
    </div>
  );
}
interface ResourceProps {
  id: number;
  listHref: string;
  children: (application: GetAdminGuardianApplicationResponseDto, fetching: boolean) => ReactNode;
}

export function GuardianApplicationResource({ id, listHref, children }: ResourceProps) {
  const query = useGetGuardianApplicationsId(id);
  if (query.isPending) return <GuardianApplicationLoading />;
  if (query.isError) {
    const status = query.error.response?.status;
    if (status === 401) redirect('/login');
    if (status === 404) return <GuardianApplicationNotFound listHref={listHref} />;
    return <ErrorState onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  }
  return children(query.data, query.isFetching);
}
