'use client';

// 담당 E · A4, A4-4. 본문 없이 제목·게시일·작성자만 조회한다.
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import type { AdminNoticeItemDto } from '@gilnyang/api/admin';
import { toKst } from '@gilnyang/shared';
import { Button } from '@gilnyang/ui';

import { AdminListTable, type AdminColumn, type AdminListState } from '@/components/AdminListTable';
import { useNotices } from '../hooks/useNotices';
import { noticeCreateUrl, noticeDetailUrl } from '../utils/notice-params';
import * as styles from './NoticesPage.css';

export function NoticesPage({ page }: { page: number }) {
  const router = useRouter();
  const { state, onPageChange } = useNotices(page);
  return (
    <NoticeList
      page={page}
      state={state}
      onPageChange={onPageChange}
      onCreate={() => router.push(noticeCreateUrl(page))}
      detailHref={(id) => noticeDetailUrl(id, page)}
    />
  );
}

interface NoticeListProps {
  page: number;
  state: AdminListState<AdminNoticeItemDto>;
  onPageChange: (page: number) => void;
  onCreate: () => void;
  detailHref: (id: number) => string;
}

export function NoticeList({ page, state, onPageChange, onCreate, detailHref }: NoticeListProps) {
  const columns: AdminColumn<AdminNoticeItemDto>[] = [
    {
      id: 'title',
      header: '제목',
      cell: ({ id, title }) => (
        <Link className={styles.titleLink} href={detailHref(id)}>
          {title}
        </Link>
      ),
    },
    {
      id: 'createdAt',
      header: '게시일',
      width: 180,
      cell: ({ createdAt }) => (
        <time dateTime={createdAt}>{toKst(createdAt).format('YYYY.MM.DD')}</time>
      ),
    },
    {
      id: 'authorEmail',
      header: '작성자',
      width: 200,
      cell: ({ authorEmail }) => <span className={styles.email}>{authorEmail}</span>,
    },
    {
      id: 'view',
      header: '',
      width: 100,
      align: 'right',
      cell: ({ id, title }) => (
        <Link href={detailHref(id)} className={styles.viewLink} aria-label={`${title} 보기`}>
          보기 ›
        </Link>
      ),
    },
  ];

  return (
    <>
      <header className={styles.header}>
        <h1 className={styles.title}>공지</h1>
        <p className={styles.subtitle}>사용자 앱의 알림함 › 공지 탭에 올라가는 공지를 관리해요.</p>
      </header>
      <div className={styles.toolbar}>
        <span>
          {state.status === 'success' &&
            `게시한 공지 ${state.totalCount.toLocaleString('ko-KR')}개`}
        </span>
        <Button appearance="admin" size="md" className={styles.writeButton} onClick={onCreate}>
          새 공지 작성
        </Button>
      </div>
      <AdminListTable
        caption="공지"
        columns={columns}
        state={state}
        getRowId={(row) => String(row.id)}
        page={page}
        onPageChange={onPageChange}
        emptyMessage="등록된 공지가 없어요."
        formatTotal={() => '최근 게시한 공지가 위에 있어요.'}
      />
    </>
  );
}
