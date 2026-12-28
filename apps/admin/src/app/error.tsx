// 담당: E — 루트와 (console)에서 함께 쓰는 오류 화면
'use client';

import { useTransition } from 'react';

import { ErrorState } from '@gilnyang/ui';

import { message } from './shell.css';

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const [retrying, startTransition] = useTransition();
  return (
    <div className={message}>
      <ErrorState retrying={retrying} onRetry={() => startTransition(retry)} />
    </div>
  );
}
