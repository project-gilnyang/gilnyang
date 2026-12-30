'use client';

// 담당 E · 개발 전용. 화면 컴포넌트에 메모리 데이터와 콜백만 전달하고 인증·API 요청을 하지 않는다.
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { GetAdminNoticeResponseDto, PostNoticeDto } from '@gilnyang/api/admin';
import { ADMIN_PAGE_SIZE, ErrorState } from '@gilnyang/ui';
import { NoticeList } from '@/features/notices/components/NoticesPage';
import { NoticeDetail } from '@/features/notices/components/NoticeDetailPage';
import { NoticeForm } from '@/features/notices/components/NoticeForm';
import { NoticeNotFound } from '@/features/notices/components/NoticeNotFound';
import { NoticeLoading } from '@/features/notices/components/NoticeResource';
import { parseNoticePage } from '@/features/notices/utils/notice-params';

const authorEmail = 'admin@example.test';
const titles = [
  '서비스 점검 안내',
  '개인정보 처리방침이 변경돼요',
  '새 기능: 냥이 카드 속성 배경',
  '길냥 서비스를 시작했어요',
];

function samples(count: number): GetAdminNoticeResponseDto[] {
  return Array.from({ length: count }, (_, index) => ({
    id: count - index,
    title: titles[index % titles.length],
    authorEmail,
    createdAt: new Date(Date.UTC(2026, 10, 26 - index * 7, 15)).toISOString(),
    content:
      index === 0
        ? '안녕하세요, 길냥이에요.\n\n더 안정적인 서비스를 위해 아래 시간에 점검을 진행해요.\n\n· 일시: 11월 28일(토) 02:00 ~ 04:00\n· 영향: 점검 시간 동안 서비스를 이용할 수 없어요.\n\n점검이 끝나면 바로 이용할 수 있어요. 이용에 불편을 드려 죄송해요.'
        : '<b>🐱</b>\n\n' + '👨‍👩‍👧'.repeat(500),
  }));
}

export function NoticesPreview() {
  const params = useSearchParams();
  const scenario = params.get('case') ?? '';
  const page = parseNoticePage(params.get('page') ?? undefined);
  const view = params.get('view');
  const [rows, setRows] = useState(() =>
    samples(scenario === 'empty' ? 0 : scenario === 'many' ? 41 : 4),
  );
  const [pending, setPending] = useState(false);
  const selected = rows.find((row) => row.id === Number(params.get('id')));

  function link(view: string, id?: number, current = page) {
    const next = new URLSearchParams({ view, case: scenario, page: String(current) });
    if (id !== undefined) next.set('id', String(id));
    return `/notices/ui-preview?${next}`;
  }

  function go(url: string) {
    window.history.pushState(null, '', url);
  }

  async function change(apply: () => void) {
    setPending(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 800));
      if (scenario === 'fail') {
        throw { isAxiosError: true, response: { status: 409, data: { code: 'STATE_CHANGED' } } };
      }
      apply();
    } finally {
      setPending(false);
    }
  }

  if (view === 'detail' || view === 'edit') {
    if (scenario === 'loading') return <NoticeLoading />;
    if (scenario === 'error') return <ErrorState onRetry={() => go('/notices/ui-preview')} />;
    if (!selected) return <NoticeNotFound page={page} listHref={link('list')} />;
  }

  if (view === 'new' || (view === 'edit' && selected)) {
    const original = view === 'edit' ? selected : undefined;
    const save = (values: PostNoticeDto) =>
      change(() => {
        const id = original?.id ?? (rows[0]?.id ?? 0) + 1;
        setRows(
          original
            ? rows.map((row) => (row.id === id ? { ...row, ...values } : row))
            : [{ id, ...values, createdAt: new Date().toISOString(), authorEmail }, ...rows],
        );
        go(link('detail', id, original ? page : 1));
      });
    return (
      <NoticeForm
        key={original?.id ?? 'new'}
        mode={original ? 'edit' : 'create'}
        initialValues={original ?? { title: '', content: '' }}
        createdAt={original?.createdAt}
        pending={pending}
        onSubmit={save}
        onCancel={() => go(original ? link('detail', original.id) : link('list'))}
      />
    );
  }

  if (view === 'detail' && selected) {
    return (
      <NoticeDetail
        notice={selected}
        pending={pending}
        onEdit={() => go(link('edit', selected.id))}
        onDelete={() =>
          change(() => {
            setRows(rows.filter((row) => row.id !== selected.id));
            go(link('list'));
          })
        }
      />
    );
  }

  const start = (page - 1) * ADMIN_PAGE_SIZE;
  return (
    <NoticeList
      page={page}
      onCreate={() => go(link('new'))}
      detailHref={(id) => link('detail', id)}
      onPageChange={(next) => go(link('list', undefined, next))}
      state={
        scenario === 'loading'
          ? { status: 'loading' }
          : scenario === 'error'
            ? { status: 'error', onRetry: () => go('/notices/ui-preview') }
            : {
                status: 'success',
                rows: rows.slice(start, start + ADMIN_PAGE_SIZE),
                totalCount: rows.length,
                fetching: scenario === 'fetching',
              }
      }
    />
  );
}
