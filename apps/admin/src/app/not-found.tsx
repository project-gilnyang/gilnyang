// 담당: E — 경로가 없는 경우 셸 밖에서 첫 메뉴로 안내한다.
'use client';

import { useRouter } from 'next/navigation';

import { Button } from '@gilnyang/ui';

import { description, message } from './shell.css';

export default function NotFound() {
  const router = useRouter();
  return (
    <main className={message}>
      <h1>페이지를 찾을 수 없어요</h1>
      <p className={description}>주소가 바뀌었거나 볼 수 없는 페이지예요</p>
      <Button appearance="admin" size="md" onClick={() => router.replace('/guardian-applications')}>
        목록으로
      </Button>
    </main>
  );
}
