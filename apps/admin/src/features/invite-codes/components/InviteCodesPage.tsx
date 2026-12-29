// 담당 E · A7 운영자 초대 코드
'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import Link from 'next/link';
import type {
  AdminInviteCodeItemDto as Item,
  PostAdminInviteCodesBatchDto,
} from '@gilnyang/api/admin';
import { toKst } from '@gilnyang/shared';
import { ADMIN_PAGE_SIZE, Button, enqueueSnackbar, useCharLimit } from '@gilnyang/ui';
import { AdminListTable, type AdminColumn, type AdminListState } from '@/components/AdminListTable';
import { useInviteCodes } from '../hooks/useInviteCodes';
import { useInviteCodeMutations } from '../hooks/useInviteCodeMutations';
import {
  changeFilter,
  initialParams,
  SEARCH_MAX,
  type ListParams,
} from '../utils/invite-code-params';
import { inviteFailure } from '../utils/invite-code-error';
import { canRevoke, labels, userDisplay } from '../utils/invite-code-status';
import { InviteCodeIssueModal } from './InviteCodeIssueModal';
import { InviteCodeIssuedModal } from './InviteCodeIssuedModal';
import { InviteCodeRevokeModal } from './InviteCodeRevokeModal';
import { InviteCodeStatusChip } from './InviteCodeStatusChip';
import * as styles from './InviteCodesPage.css';

export function InviteCodesPage({ params }: { params: ListParams }) {
  const list = useInviteCodes(params);
  const actions = useInviteCodeMutations();
  return <InviteCodeList params={params} {...list} {...actions} />;
}

type Dialog =
  { kind: 'issue' } | { kind: 'issued'; count: number } | { kind: 'revoke'; item: Item };
interface Props {
  params: ListParams;
  state: AdminListState<Item>;
  navigate: (params: ListParams, method: 'push' | 'replace') => void;
  onIssue: (data: PostAdminInviteCodesBatchDto) => Promise<number>;
  onRevoke: (id: number) => Promise<void>;
  onRefresh: () => void;
  onUnauthorized: () => void;
  userHref?: (userId: number) => string;
}

function Toolbar({
  params,
  navigate,
  onOpen,
  paused,
}: Pick<Props, 'params' | 'navigate'> & { onOpen: () => void; paused: boolean }) {
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? params.q ?? '';
  const [composing, setComposing] = useState(false);
  const limit = useCharLimit({ max: SEARCH_MAX, value: text, onChange: setDraft });
  const { onCompositionStart, onCompositionEnd } = limit.inputProps;
  const search = useEffectEvent(() => {
    const next = changeFilter(params.status, text);
    if (next.q !== params.q) navigate(next, 'replace');
  });
  useEffect(() => {
    if (draft === null || composing || paused || (text.trim() || undefined) === params.q) return;
    const timer = setTimeout(() => search(), 300);
    return () => clearTimeout(timer);
  }, [draft, text, params.q, composing, paused]);

  return (
    <div className={styles.toolbar}>
      <div className={styles.group} role="group" aria-label="상태">
        <span className={styles.groupTitle}>상태</span>
        {([undefined, 'UNUSED', 'USED', 'REVOKED'] as const).map((status) => (
          <button
            type="button"
            key={status ?? 'all'}
            className={styles.filter}
            aria-pressed={params.status === status}
            onClick={() => navigate(changeFilter(status, text), 'push')}
          >
            {status ? labels[status] : '전체'}
          </button>
        ))}
      </div>
      <div className={styles.actions}>
        <input
          {...limit.inputProps}
          type="search"
          className={styles.search}
          aria-label="코드 · 메모 · 사용한 사람 검색"
          placeholder="코드 · 메모 · 사용한 사람 검색"
          onCompositionStart={(event) => {
            onCompositionStart(event);
            setComposing(true);
          }}
          onCompositionEnd={(event) => {
            onCompositionEnd(event);
            setComposing(false);
          }}
        />
        <Button appearance="admin" size="md" className={styles.issue} onClick={onOpen}>
          코드 발급
        </Button>
      </div>
    </div>
  );
}

function date(value: string | null) {
  return value ? <time dateTime={value}>{toKst(value).format('YYYY.MM.DD')}</time> : '-';
}

export function InviteCodeList({
  params,
  state,
  navigate,
  onIssue,
  onRevoke,
  onRefresh,
  onUnauthorized,
  userHref,
}: Props) {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [resetKey, setResetKey] = useState(0);
  // 검색 요청이 늦게 도착해도 입력 중인 값을 덮지 않는다. 방문 기록 이동과 발급 완료 시 URL에서 복원한다.
  useEffect(() => {
    const restore = () => setResetKey((key) => key + 1);
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);
  function close() {
    setDialog(null);
  }
  function fail(error: unknown, action: 'issue' | 'revoke') {
    const failure = inviteFailure(error, action);
    if (failure.kind === 'unauthorized') {
      onUnauthorized();
      return;
    }
    if (failure.kind === 'refresh') {
      close();
      onRefresh();
    }
    enqueueSnackbar(failure.message);
  }
  function onPageChange(page: number) {
    if (state.status !== 'success' || state.fetching) return;
    const last = Math.max(1, Math.ceil(state.totalCount / ADMIN_PAGE_SIZE));
    navigate({ ...params, page }, params.page > last ? 'replace' : 'push');
  }
  const columns: AdminColumn<Item>[] = [
    {
      id: 'code',
      header: '코드',
      width: 190,
      cell: (row) => (
        <span className={row.status === 'REVOKED' ? styles.revoked : undefined}>{row.code}</span>
      ),
    },
    {
      id: 'memo',
      header: '발급 대상 메모',
      cell: (row) => <span className={styles.memo}>{row.memo ?? '-'}</span>,
    },
    { id: 'createdAt', header: '발급일', width: 130, cell: (row) => date(row.createdAt) },
    {
      id: 'status',
      header: '상태',
      width: 120,
      cell: (row) => <InviteCodeStatusChip status={row.status} />,
    },
    {
      id: 'usedBy',
      header: '사용한 사람',
      width: 180,
      cell: ({ usedBy }) => {
        const user = userDisplay(usedBy);
        return user.href && usedBy ? (
          <Link className={styles.link} href={userHref?.(usedBy.userId) ?? user.href}>
            {usedBy.nickname === null ? (
              <span className={styles.withdrawn}>{user.label}</span>
            ) : (
              user.label
            )}
          </Link>
        ) : (
          <span className={styles.withdrawn}>{user.label}</span>
        );
      },
    },
    { id: 'usedAt', header: '사용일', width: 150, cell: (row) => date(row.usedAt) },
    {
      id: 'revoke',
      header: '',
      width: 100,
      align: 'right',
      cell: (item) =>
        canRevoke(item.status) ? (
          <button
            className={styles.revoke}
            type="button"
            aria-label={`${item.code} 폐기`}
            onClick={() => setDialog({ kind: 'revoke', item })}
          >
            폐기
          </button>
        ) : null,
    },
  ];
  return (
    <>
      <header className={styles.header}>
        <h1 className={styles.title}>초대 코드</h1>
        <p className={styles.muted}>
          운영자가 직접 초대 코드를 발급해요. 수호집사가 발급한 코드는 사용자 상세에서 봐요.
        </p>
      </header>
      <Toolbar
        key={resetKey}
        params={params}
        navigate={navigate}
        paused={dialog !== null}
        onOpen={() => setDialog({ kind: 'issue' })}
      />
      <AdminListTable
        caption="초대 코드"
        columns={columns}
        state={state}
        getRowId={(row) => String(row.id)}
        page={params.page}
        onPageChange={onPageChange}
        emptyMessage={
          params.status || params.q
            ? '조건에 맞는 초대 코드가 없어요.'
            : '발급한 초대 코드가 없어요.'
        }
        formatTotal={() => '최근 발급한 순서예요. 만료일은 없고, 사용 전 코드만 폐기할 수 있어요.'}
      />
      {dialog?.kind === 'issue' && (
        <InviteCodeIssueModal
          onClose={close}
          onIssue={async (data) => {
            const count = await onIssue(data);
            setDialog({ kind: 'issued', count });
            setResetKey((key) => key + 1);
            navigate(initialParams, 'replace');
            onRefresh();
          }}
          onError={(error) => fail(error, 'issue')}
        />
      )}
      {dialog?.kind === 'issued' && <InviteCodeIssuedModal count={dialog.count} onClose={close} />}
      {dialog?.kind === 'revoke' && (
        <InviteCodeRevokeModal
          item={dialog.item}
          onClose={close}
          onConfirm={async () => {
            await onRevoke(dialog.item.id);
            close();
            onRefresh();
          }}
          onError={(error) => fail(error, 'revoke')}
        />
      )}
    </>
  );
}
