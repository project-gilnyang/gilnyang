'use client';

import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { AppLayout } from '@gilnyang/ui';
import { NoticeListView } from '@/features/notices/components/NoticesPage';
import { NoticeDetailView, NoticeNotFound } from '@/features/notices/components/NoticeDetailPage';
import * as styles from './preview.css';

const path = '/ui-preview/notices';
const titles = [
  '서비스 점검 안내',
  '개인정보 처리방침이 변경돼요',
  '새 기능: 냥이 카드 속성 배경',
  '길냥 서비스를 시작했어요',
];
const content: Record<string, string> = {
  links: '주소를 확인해 주세요.\n(https://example.org/공지?q=1#top), http://example.org/a(b).',
  html: '<b>태그를 그대로 표시합니다.</b>\n<script>alert(1)</script>\njavascript:alert(1)',
  long: '공지 본문 '.repeat(400).slice(0, 2000),
};

export function NoticesPreviewClient() {
  const params = useSearchParams();
  const scenario = params.get('case') ?? '';
  return (
    <AppLayout>
      <Preview key={scenario} scenario={scenario} />
    </AppLayout>
  );
}

function Preview({ scenario }: { scenario: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const detail = params.get('view') === 'detail';
  const id = Number(params.get('id') ?? 1);
  const [read, setRead] = useState<number[]>([]);
  const [limit, setLimit] = useState(20);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const rows = Array.from(
    { length: scenario === 'empty' ? 0 : scenario === 'many' ? 43 : 4 },
    (_, i) => ({
      id: i + 1,
      title: scenario === 'long' ? '가'.repeat(40) : titles[i % 4],
      createdAt: new Date(Date.UTC(2026, 10, 27 - i * 7)).toISOString(),
      isRead: i >= 2 || read.includes(i + 1),
    }),
  );
  const item = rows.find((row) => row.id === id);
  const missing = !item || scenario === 'not-found';
  const loading = scenario === 'loading';
  const failed = scenario === 'error';
  const success = detail && !missing && !loading && !failed;
  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(
      () => setRead((previous) => (previous.includes(id) ? previous : [...previous, id])),
      0,
    );
    return () => window.clearTimeout(timer);
  }, [success, id]);
  useEffect(() => {
    const element = sentinelRef.current;
    if (!element || limit >= rows.length) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) setLimit((value) => value + 20);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [limit, detail, rows.length]);
  const list = `${path}?case=${encodeURIComponent(scenario)}`;
  const retry = () => router.replace(path);
  if (missing && (detail || scenario === 'not-found')) return <NoticeNotFound homeHref={path} />;
  if (detail)
    return (
      <NoticeDetailView
        onBack={() => router.replace(list)}
        onRetry={failed ? retry : undefined}
        notice={
          success && item
            ? {
                ...item,
                content:
                  content[scenario] ??
                  '안녕하세요, 길냥이에요.\n\n서비스 점검 미리보기입니다.\n· 문의 https://example.org/my9-preview',
              }
            : undefined
        }
      />
    );
  return (
    <main>
      <h1 className={styles.header}>알림함</h1>
      <div className={styles.tabs}>
        <span>활동</span>
        <strong className={styles.active}>
          공지
          {rows.some((row) => !row.isRead) && !loading && !failed && (
            <span className={styles.dot} role="img" aria-label="읽지 않은 공지" />
          )}
        </strong>
      </div>
      <NoticeListView
        items={loading || failed ? undefined : rows.slice(0, limit)}
        loadingMore={scenario === 'fetching'}
        onRetry={failed || scenario === 'next-error' ? retry : undefined}
        href={(next) => `${list}&view=detail&id=${next}`}
      />
      <div ref={sentinelRef} />
    </main>
  );
}
