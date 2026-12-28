'use client';

// 담당 E · A2 목록. 공통 표가 페이지 이동 중 기존 행을 유지하고 조작을 막는다.
import Link from 'next/link';
import type { AdminGuardianApplicationItemDto as Item } from '@gilnyang/api/admin';
import { toKst } from '@gilnyang/shared';
import { AdminListTable, type AdminColumn, type AdminListState } from '@/components/AdminListTable';
import { useGuardianApplications } from '../hooks/useGuardianApplications';
import { applicationDetailUrl } from '../utils/application-params';
import { applicationState, previousCountLabel } from '../utils/application-status';
import { ApplicationStatusChip } from './ApplicationStatusChip';
import * as styles from './GuardianApplicationsPage.css';

export function GuardianApplicationsPage({ page }: { page: number }) {
  const { state, onPageChange } = useGuardianApplications(page);
  return (
    <GuardianApplicationList
      page={page}
      state={state}
      onPageChange={onPageChange}
      detailHref={(id) => applicationDetailUrl(id, page)}
    />
  );
}

interface ListProps {
  page: number;
  state: AdminListState<Item>;
  onPageChange: (page: number) => void;
  detailHref: (id: number) => string;
}

export function GuardianApplicationList({ page, state, onPageChange, detailHref }: ListProps) {
  const columns: AdminColumn<Item>[] = [
    {
      id: 'createdAt',
      header: '신청일',
      width: 180,
      cell: ({ createdAt }) => (
        <time dateTime={createdAt}>{toKst(createdAt).format('YYYY.MM.DD')}</time>
      ),
    },
    {
      id: 'nickname',
      header: '닉네임',
      cell: ({ nickname, isAlreadyGuardian }) => {
        const { guardianLabel } = applicationState({ status: 'PENDING', isAlreadyGuardian });
        return (
          <div className={styles.inline}>
            {nickname ?? '-'}
            {guardianLabel && <span className={styles.chips.guardian}>{guardianLabel}</span>}
          </div>
        );
      },
    },
    {
      id: 'previousApplicationCount',
      header: '이전 신청',
      width: 160,
      cell: (row) => previousCountLabel(row.previousApplicationCount),
    },
    {
      id: 'status',
      header: '상태',
      width: 140,
      cell: () => <ApplicationStatusChip status="PENDING" />,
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
      <div className={styles.toolbar}>
        {state.status === 'success' && (
          <span className={styles.count}>심사 중 {state.totalCount.toLocaleString('ko-KR')}</span>
        )}
      </div>
      <div className={styles.list}>
        <AdminListTable
          caption="승급 심사"
          columns={columns}
          state={state}
          getRowId={(row) => String(row.id)}
          page={page}
          onPageChange={onPageChange}
          emptyMessage="심사 중인 승급 신청이 없어요."
          formatTotal={() => '먼저 들어온 신청이 위에 있어요.'}
        />
      </div>
    </>
  );
}
