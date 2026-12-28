'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@gilnyang/ui';
import { applicationListUrl } from '../utils/application-params';
import * as styles from './GuardianApplicationsPage.css';
import { notFound } from './GuardianApplicationDetail.css';

export function GuardianApplicationNotFound({
  page,
  listHref = applicationListUrl(page),
}: {
  page: number;
  listHref?: string;
}) {
  const router = useRouter();
  return (
    <section className={notFound}>
      <h1 className={styles.title}>페이지를 찾을 수 없어요</h1>
      <p className={styles.subtitle}>주소가 바뀌었거나 볼 수 없는 페이지예요</p>
      <Button appearance="admin" size="md" onClick={() => router.replace(listHref)}>
        목록으로
      </Button>
    </section>
  );
}
