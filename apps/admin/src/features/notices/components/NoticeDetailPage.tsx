'use client';

// 담당 E · A4-2. 상세 원문과 미리보기 모두 React 텍스트로 표시한다.
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { GetAdminNoticeResponseDto } from '@gilnyang/api/admin';
import { toKst } from '@gilnyang/shared';
import { Button } from '@gilnyang/ui';

import { useDeleteNotice } from '../hooks/useNoticeMutations';
import { noticeEditUrl } from '../utils/notice-params';
import { NoticeDeleteModal } from './NoticeDeleteModal';
import { NoticePreview } from './NoticePreview';
import { NoticeResource } from './NoticeResource';
import * as pageStyles from './NoticesPage.css';
import * as styles from './NoticeContent.css';

export function NoticeDetailPage({ noticeId, page }: { noticeId: number; page: number }) {
  const router = useRouter();
  const { remove, pending } = useDeleteNotice(noticeId, page);
  return (
    <NoticeResource id={noticeId} page={page}>
      {(notice) => (
        <NoticeDetail
          key={notice.id}
          notice={notice}
          pending={pending}
          onEdit={() => router.push(noticeEditUrl(notice.id, page))}
          onDelete={remove}
        />
      )}
    </NoticeResource>
  );
}

interface NoticeDetailProps {
  notice: GetAdminNoticeResponseDto;
  pending: boolean;
  onEdit: () => void;
  onDelete: () => Promise<void>;
}

export function NoticeDetail({ notice, pending, onEdit, onDelete }: NoticeDetailProps) {
  const [open, setOpen] = useState(false);
  const { title, content, createdAt, authorEmail } = notice;

  return (
    <>
      <header className={pageStyles.header}>
        <h1 className={pageStyles.title}>{title}</h1>
        <p className={pageStyles.subtitle}>공지 › 상세</p>
      </header>
      <div className={styles.columns}>
        <div className={styles.stack}>
          <article className={styles.article}>
            <h2 className={styles.articleTitle}>{title}</h2>
            <p className={styles.meta}>
              <time dateTime={createdAt}>{toKst(createdAt).format('YYYY.MM.DD')}</time> 게시 ·{' '}
              {authorEmail}
            </p>
            <p className={styles.body}>{content}</p>
          </article>
          <p className={styles.note}>
            수정하면 사용자 앱의 공지 내용만 바뀌고 알림은 다시 보내지 않아요. 삭제하면 모든
            사용자의 공지 탭에서 사라져요.
          </p>
          <div className={styles.actions}>
            <Button
              appearance="admin"
              size="md"
              className={styles.action}
              variant="dangerSubtle"
              disabled={pending}
              onClick={() => setOpen(true)}
            >
              삭제하기
            </Button>
            <Button
              appearance="admin"
              size="md"
              className={styles.action}
              variant="neutral"
              disabled={pending}
              onClick={onEdit}
            >
              수정하기
            </Button>
          </div>
        </div>
        <NoticePreview title={title} content={content} createdAt={createdAt} />
      </div>
      <NoticeDeleteModal open={open} onOpenChange={setOpen} onDelete={onDelete} pending={pending} />
    </>
  );
}
