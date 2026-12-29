// 담당 E · MY14·MY15 수호집사 초대 코드
'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeftIcon } from '@heroicons/react/24/outline';
import type { GetMeInviteCodesResponseDto } from '@gilnyang/api/user';
import { Button, EmptyState, ErrorState, NotFoundPage, Skeleton } from '@gilnyang/ui';
import { useInviteCodes } from '../hooks/useInviteCodes';
import { useIssueInviteCode } from '../hooks/useIssueInviteCode';
import { atLimit, limit } from '../utils/invite-code-state';
import { inviteError } from '../utils/invite-code-error';
import { InviteCodeCard } from './InviteCodeCard';
import { InviteCodeIssueModal } from './InviteCodeIssueModal';
import * as styles from './InviteCodesPage.css';

export function InviteCodesPage() {
  const router = useRouter();
  const query = useInviteCodes();
  const issue = useIssueInviteCode();
  const forbidden =
    inviteError(query.error).kind === 'forbidden' || inviteError(issue.error).kind === 'forbidden';
  return (
    <InviteCodesView
      forbidden={forbidden}
      onBack={() => (window.history.length > 1 ? router.back() : router.replace('/me'))}
      data={query.isSuccess && query.isFetchedAfterMount ? query.data : undefined}
      onRetry={
        query.isError && inviteError(query.error).kind !== 'global'
          ? () => void query.refetch()
          : undefined
      }
      fetching={query.isFetching}
      onIssue={async () => {
        await issue.mutateAsync();
      }}
    />
  );
}

interface Props {
  data?: GetMeInviteCodesResponseDto;
  forbidden?: boolean;
  fetching?: boolean;
  onRetry?: () => void;
  onBack: () => void;
  onIssue: () => Promise<void>;
  write?: (code: string) => Promise<void>;
}

export function InviteCodesView({
  data,
  forbidden,
  fetching,
  onRetry,
  onBack,
  onIssue,
  write = (code) => navigator.clipboard.writeText(code),
}: Props) {
  const [open, setOpen] = useState(false);
  if (forbidden) return <NotFoundPage renderLink={(props) => <Link {...props} />} />;
  const full = data && atLimit(data.issuedCount);
  return (
    <main>
      <header className={styles.header}>
        <button type="button" aria-label="뒤로 가기" onClick={onBack} className={styles.back}>
          <ChevronLeftIcon width={28} height={28} aria-hidden />
        </button>
        <h1 className={styles.title}>초대 코드</h1>
      </header>
      <div className={styles.content}>
        <p className={styles.intro}>
          수호집사만 새 집사를 초대할 수 있어요. 코드는 3개까지 발급할 수 있고 유효기간은 없어요.
        </p>
        {onRetry ? (
          <ErrorState onRetry={onRetry} retrying={fetching} />
        ) : !data ? (
          <div aria-busy="true" className={styles.list}>
            <Skeleton width="36%" height={16} />
            <Skeleton height={72} />
            <Skeleton height={72} />
          </div>
        ) : (
          <>
            <div className={styles.summary}>
              <h2 className={styles.heading}>발급한 코드</h2>
              <span aria-live="polite" className={full ? styles.full : undefined}>
                {data.issuedCount}/{limit}
              </span>
            </div>
            {data.items.length === 0 ? (
              <EmptyState
                className={styles.empty}
                title={
                  <>
                    <span aria-hidden className={styles.key}>
                      🔑
                    </span>
                    아직 발급한 코드가 없어요
                  </>
                }
                description="새 코드를 발급하면 여기에 표시돼요."
              />
            ) : (
              <>
                <ol className={styles.list}>
                  {data.items.map((item, index) => (
                    <InviteCodeCard key={item.code} item={item} number={index + 1} write={write} />
                  ))}
                </ol>
                <p className={styles.hint}>
                  사용한 코드도 발급 한도 3개에 포함돼요. 한도를 모두 쓰면 더 만들 수 없어요.
                </p>
              </>
            )}
            <Button fullWidth disabled={full || fetching} onClick={() => setOpen(true)}>
              새 코드 발급하기
            </Button>
          </>
        )}
      </div>
      {open && <InviteCodeIssueModal onIssue={onIssue} onClose={() => setOpen(false)} />}
    </main>
  );
}
