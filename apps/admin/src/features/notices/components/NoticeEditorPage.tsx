'use client';

// 담당 E · A4-1. 수정 폼은 첫 상세 조회 뒤 공지 ID마다 한 번만 초기화한다.
import { useRouter } from 'next/navigation';
import { useSaveNotice } from '../hooks/useNoticeMutations';
import { noticeDetailUrl, noticeListUrl } from '../utils/notice-params';
import { NoticeForm } from './NoticeForm';
import { NoticeResource } from './NoticeResource';

export function NoticeEditorPage({ page, noticeId }: { page: number; noticeId?: number }) {
  const router = useRouter();
  const { save, pending } = useSaveNotice(page, noticeId);

  if (noticeId === undefined) {
    return (
      <NoticeForm
        mode="create"
        initialValues={{ title: '', content: '' }}
        pending={pending}
        onSubmit={save}
        onCancel={() => router.replace(noticeListUrl(page))}
      />
    );
  }

  return (
    <NoticeResource id={noticeId} page={page} editing>
      {(notice) => (
        <NoticeForm
          key={notice.id}
          mode="edit"
          initialValues={notice}
          createdAt={notice.createdAt}
          pending={pending}
          onSubmit={save}
          onCancel={() => router.replace(noticeDetailUrl(notice.id, page))}
        />
      )}
    </NoticeResource>
  );
}
