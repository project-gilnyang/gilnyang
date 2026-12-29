'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` 상세: 찾을 수 없음
// 📍 이 파일: apps/admin/src/features/contents/components/ContentNotFound.tsx
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — ContentDetailPage.tsx, app/(console)/contents/**/page.tsx
// ══════════════════════════════════════════════════════════════
import { useRouter } from 'next/navigation';

import { Button } from '@gilnyang/ui';

import { type ContentListParams, type ContentType, contentListUrl } from '../utils/content-params';
import * as styles from './ContentDetail.css';
import * as pageStyles from './ContentsPage.css';

export function ContentNotFound({ type, list }: { type: ContentType; list: ContentListParams }) {
  const router = useRouter();
  return (
    <section className={styles.notFound}>
      <h1 className={pageStyles.title}>페이지를 찾을 수 없어요</h1>
      <p className={pageStyles.subtitle}>주소가 바뀌었거나 볼 수 없는 페이지예요</p>
      <Button
        appearance="admin"
        size="md"
        onClick={() => router.replace(contentListUrl(type, list))}
      >
        목록으로
      </Button>
    </section>
  );
}
