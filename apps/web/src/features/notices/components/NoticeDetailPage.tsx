'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeftIcon } from '@heroicons/react/24/outline';
import type { GetNoticeResponseDto } from '@gilnyang/api/user';
import { toKst } from '@gilnyang/shared';
import { NotFoundPage, ErrorState, Skeleton } from '@gilnyang/ui';
import { useNoticeDetail } from '../hooks/useNoticeDetail';
import { NoticeContent } from './NoticeContent';
import * as styles from './NoticeDetailPage.css';

export function NoticeDetailPage({ id }: { id: number }) {
  const router = useRouter();
  const query = useNoticeDetail(id);
  const back = () => (window.history.length > 1 ? router.back() : router.replace('/notifications'));
  if (query.isError && query.error.response?.status === 404) return <NoticeNotFound />;
  return (
    <NoticeDetailView
      onBack={back}
      notice={query.isSuccess && query.isFetchedAfterMount ? query.data : undefined}
      onRetry={query.isError ? () => void query.refetch() : undefined}
      retrying={query.isFetching}
    />
  );
}

export function NoticeNotFound({ homeHref }: { homeHref?: string }) {
  return <NotFoundPage homeHref={homeHref} renderLink={(props) => <Link {...props} />} />;
}

interface Props {
  notice?: GetNoticeResponseDto;
  onBack: () => void;
  onRetry?: () => void;
  retrying?: boolean;
}

export function NoticeDetailView({ notice, onBack, onRetry, retrying }: Props) {
  return (
    <main>
      <header className={styles.header}>
        <button type="button" aria-label="뒤로 가기" className={styles.back} onClick={onBack}>
          <ChevronLeftIcon width={24} height={24} aria-hidden />
        </button>
        공지
      </header>
      {onRetry ? (
        <ErrorState onRetry={onRetry} retrying={retrying} />
      ) : notice ? (
        <article className={styles.article}>
          <h1 className={styles.title}>{notice.title}</h1>
          <time className={styles.date} dateTime={notice.createdAt}>
            {toKst(notice.createdAt).format('YYYY.MM.DD')}
          </time>
          <NoticeContent content={notice.content} />
        </article>
      ) : (
        <div className={styles.loading} aria-busy="true">
          <Skeleton height={28} width="70%" />
          <Skeleton height={16} width={92} />
          <Skeleton height={16} />
          <Skeleton height={16} width="85%" />
        </div>
      )}
    </main>
  );
}
