// 담당 E · MY14·MY15 수호집사 초대 코드
'use client';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppLayout, SnackbarHost } from '@gilnyang/ui';
import type { GetMeInviteCodesResponseDto } from '@gilnyang/api/user';
import { InviteCodesView } from '@/features/invite-codes/components/InviteCodesPage';

const codes = ['GN-4T9H-2WQA', 'GN-7K2Q-4M9X', 'GN-B3PV-8TRD'];
export function InviteCodesPreviewClient() {
  const mode = useSearchParams().get('case') ?? 'default';
  return (
    <AppLayout>
      <Preview key={mode} mode={mode} />
      <SnackbarHost />
    </AppLayout>
  );
}
function Preview({ mode }: { mode: string }) {
  const [count, setCount] = useState(
    mode === 'empty'
      ? 0
      : mode === 'one' || mode === 'issue-error'
        ? 1
        : mode === 'two' || mode === 'limit'
          ? 2
          : 3,
  );
  const [failed, setFailed] = useState(mode === 'error');
  const [failIssue, setFailIssue] = useState(mode === 'issue-error');
  const data: GetMeInviteCodesResponseDto = {
    issuedCount: count,
    items: codes.slice(0, count).map((code, i) => ({
      code,
      createdAt: '2026-12-29T09:00:00+09:00',
      status: mode === 'all-used' || (mode === 'default' && i === 0) ? 'USED' : 'UNUSED',
    })),
  };
  return (
    <InviteCodesView
      data={mode === 'loading' ? undefined : data}
      forbidden={mode === 'forbidden'}
      onRetry={failed ? () => setFailed(false) : undefined}
      onBack={() => window.history.back()}
      write={
        mode === 'copy-error'
          ? async () => {
              throw new Error();
            }
          : undefined
      }
      onIssue={async () => {
        await new Promise((resolve) => setTimeout(resolve, 600));
        if (failIssue) {
          setFailIssue(false);
          throw new Error();
        }
        setCount(count + 1);
        if (mode === 'limit')
          throw {
            isAxiosError: true,
            response: { status: 400, data: { code: 'INVITE_LIMIT_REACHED' } },
          };
      }}
    />
  );
}
