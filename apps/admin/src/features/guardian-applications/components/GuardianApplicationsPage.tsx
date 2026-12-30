'use client';

// 담당 E · A2 목록. 공통 표가 페이지 이동 중 기존 행을 유지하고 조작을 막는다.
import Link from 'next/link';
import type { AdminGuardianApplicationItemDto as Item } from '@gilnyang/api/admin';
import { ADMIN_PAGE_SIZE } from '@gilnyang/ui';
import { GuardianApplicationsToolbar } from './GuardianApplicationsToolbar';
import { toKst } from '@gilnyang/shared';
import { AdminListTable, type AdminColumn, type AdminListState } from '@/components/AdminListTable';
import { useGuardianApplications } from '../hooks/useGuardianApplications';
import { applicationDetailUrl, type ListParams, type Navigate } from '../utils/application-params';
import { listLabels, showGuardianChip } from '../utils/application-status';
import { ApplicationStatusChip } from './ApplicationStatusChip';
import * as styles from './GuardianApplicationsPage.css';

export function GuardianApplicationsPage({ params }: { params: ListParams }) {
  const list = useGuardianApplications(params);
  return (
    <GuardianApplicationList
      params={params}
      {...list}
      detailHref={(id) => applicationDetailUrl(id, params)}
    />
  );
}
interface ListProps {
  params: ListParams;
  pendingCount?: number;
  state: AdminListState<Item>;
  navigate: Navigate;
  detailHref: (id: number) => string;
}

export function GuardianApplicationList({
  params,
  pendingCount,
  state,
  navigate,
  detailHref,
}: ListProps) {
  const { page } = params;
  const labels = listLabels(params);
  function onPageChange(next: number) {
    if (state.status !== 'success' || state.fetching) return;
    const last = Math.max(1, Math.ceil(state.totalCount / ADMIN_PAGE_SIZE));
    navigate({ ...params, page: next }, page > last ? 'replace' : 'push');
  }
  const columns: AdminColumn<Item>[] = [
    {
      id: 'createdAt',
      header: '신청일',
      width: 140,
      cell: ({ createdAt }) => (
        <time dateTime={createdAt}>{toKst(createdAt).format('YYYY.MM.DD')}</time>
      ),
    },
    {
      id: 'nickname',
      header: '닉네임',
      cell: (row) => {
        return (
          <div className={styles.inline}>
            {row.nickname ?? '-'}
            {showGuardianChip(row) && <span className={styles.chips.guardian}>이미 수호집사</span>}
          </div>
        );
      },
    },
    {
      id: 'neighborhoods',
      header: '활동 동네',
      cell: ({ neighborhoods }) => neighborhoods.join(' · ') || '-',
    },
    {
      id: 'imageCount',
      header: '증빙 사진',
      width: 120,
      cell: ({ imageCount }) => imageCount + '장',
    },
    {
      id: 'status',
      header: '상태',
      width: 140,
      cell: ({ status }) => <ApplicationStatusChip status={status} />,
    },
    {
      id: 'reviewedAt',
      header: '처리일',
      width: 140,
      cell: ({ reviewedAt }) =>
        reviewedAt ? (
          <time dateTime={reviewedAt}>{toKst(reviewedAt).format('YYYY.MM.DD')}</time>
        ) : (
          <span className={styles.dash}>-</span>
        ),
    },
    {
      id: 'detail',
      header: '',
      width: 100,
      align: 'right',
      cell: ({ id, nickname }) => (
        <Link
          href={detailHref(id)}
          className={styles.viewLink}
          aria-label={`${nickname ?? id} 신청 상세 보기`}
        >
          보기 ›
        </Link>
      ),
    },
  ];
  return (
    <>
      <header className={styles.header}>
        <h1 className={styles.title}>승급 심사</h1>
        <p className={styles.subtitle}>
          Track B · 돌봄 활동 증빙 신청을 확인하고 승인하거나 반려해요.
        </p>
      </header>
      <GuardianApplicationsToolbar
        params={params}
        navigate={navigate}
        pendingCount={pendingCount}
      />
      <div className={styles.list}>
        <AdminListTable
          caption="승급 심사"
          columns={columns}
          state={state}
          getRowId={(row) => String(row.id)}
          page={page}
          onPageChange={onPageChange}
          emptyMessage={labels.empty}
          formatTotal={() => labels.order}
        />
      </div>
    </>
  );
}
