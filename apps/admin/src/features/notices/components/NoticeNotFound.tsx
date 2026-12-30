'use client';

// 담당 E · 사용자용 NotFoundPage의 문구를 셸의 main 안에서 사용하고 목록 페이지를 복원한다.
import { useRouter } from 'next/navigation';
import { Button } from '@gilnyang/ui';
import { noticeListUrl } from '../utils/notice-params';
import * as pageStyles from './NoticesPage.css';
import * as styles from './NoticeContent.css';

export function NoticeNotFound({
  page,
  listHref = noticeListUrl(page),
}: {
  page: number;
  listHref?: string;
}) {
  const router = useRouter();
  return (
    <section className={styles.notFound}>
      <h1 className={pageStyles.title}>페이지를 찾을 수 없어요</h1>
      <p className={pageStyles.subtitle}>주소가 바뀌었거나 볼 수 없는 페이지예요</p>
      <Button appearance="admin" size="md" onClick={() => router.replace(listHref)}>
        목록으로
      </Button>
    </section>
  );
}
