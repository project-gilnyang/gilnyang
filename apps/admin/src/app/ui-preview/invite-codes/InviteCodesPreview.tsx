// 담당 E · A7 운영자 초대 코드
'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import type { AdminInviteCodeItemDto as Item } from '@gilnyang/api/admin';
import { AdminLayout, AdminSidebar, AdminAccount, ADMIN_PAGE_SIZE } from '@gilnyang/ui';
import { adminMenuItems } from '@/components/admin-menu';
import { InviteCodeList } from '@/features/invite-codes/components/InviteCodesPage';
import {
  listUrl,
  parseParams,
  type ListParams,
} from '@/features/invite-codes/utils/invite-code-params';

const path = '/ui-preview/invite-codes';
const wait = () => new Promise((resolve) => setTimeout(resolve, 800));
function sample(id: number, status: Item['status'], memo: string | null): Item {
  const createdAt = new Date(Date.UTC(2026, 10, 1, 0, id)).toISOString();
  return {
    id,
    code: 'GN-A7PV-' + String(3200 + id),
    memo,
    status,
    createdAt,
    usedAt: status === 'USED' ? '2026-11-22T09:00:00+09:00' : null,
    usedBy: status === 'USED' ? { userId: id, nickname: id % 2 ? '길모퉁이집사' : null } : null,
  };
}
function samples(scenario: string) {
  const count = scenario === 'empty' ? 0 : scenario === 'last' ? 21 : 45;
  return Array.from({ length: count }, (_, index) => {
    const status =
      scenario === 'last' || index % 3 === 0 ? 'UNUSED' : index % 3 === 1 ? 'USED' : 'REVOKED';
    return sample(
      count - index,
      status,
      [null, '망원동 캣맘 모임', '성수 10%_모임', '서비스 시작 · 첫 수호집사'][index % 4] ?? null,
    );
  });
}

export function InviteCodesPreview() {
  const scenario = useSearchParams().get('case') ?? '';
  return (
    <AdminLayout
      sidebar={
        <AdminSidebar
          items={adminMenuItems}
          activeItem="inviteCodes"
          account={<AdminAccount state={{ status: 'ready', email: 'a7-preview@example.test' }} />}
          renderLink={({ href, className, children }) =>
            href === '/invite-codes' ? (
              <Link href={path} className={className}>
                {children}
              </Link>
            ) : (
              <span className={className}>{children}</span>
            )
          }
        />
      }
    >
      <PreviewContent key={scenario} scenario={scenario} />
    </AdminLayout>
  );
}

function PreviewContent({ scenario }: { scenario: string }) {
  const router = useRouter();
  const params = parseParams(Object.fromEntries(useSearchParams()));
  const [rows, setRows] = useState(() => samples(scenario));
  const [failed, setFailed] = useState(scenario === 'error');
  const [retried, setRetried] = useState(false);
  const q = params.q?.toLowerCase();
  const filtered = rows.filter(
    (row) =>
      (!params.status || params.status === row.status) &&
      (!q ||
        [row.code, row.memo, row.usedBy?.nickname].some((value) =>
          value?.toLowerCase().includes(q),
        )),
  );
  const start = (params.page - 1) * ADMIN_PAGE_SIZE;
  function navigate(next: ListParams, method: 'push' | 'replace') {
    const url = new URL(listUrl(next), window.location.origin);
    if (scenario) url.searchParams.set('case', scenario);
    router[method](path + url.search, { scroll: false });
  }
  return (
    <InviteCodeList
      params={params}
      navigate={navigate}
      userHref={(id) => `#/users/${id}`}
      onRefresh={() => {}}
      onUnauthorized={() => {}}
      state={
        scenario === 'loading'
          ? { status: 'loading' }
          : failed
            ? { status: 'error', onRetry: () => setFailed(false) }
            : {
                status: 'success',
                rows: filtered.slice(start, start + ADMIN_PAGE_SIZE),
                totalCount: filtered.length,
                fetching: scenario === 'fetching',
              }
      }
      onIssue={async ({ count, memo }) => {
        await wait();
        if (scenario === 'issue-error' && !retried) {
          setRetried(true);
          throw new Error('offline');
        }
        setRows((current) => {
          const top = current[0]?.id ?? 0;
          return [
            ...Array.from({ length: count }, (_, i) =>
              sample(top + count - i, 'UNUSED', memo ?? null),
            ),
            ...current,
          ];
        });
        return count;
      }}
      onRevoke={async (id) => {
        await wait();
        if (!retried) {
          setRetried(true);
          if (scenario === 'revoke-error') throw new Error('offline');
          if (scenario === 'conflict') {
            setRows((current) =>
              current.map((row) => (row.id === id ? sample(id, 'USED', row.memo) : row)),
            );
            throw {
              isAxiosError: true,
              response: { status: 409, data: { code: 'INVITE_CODE_ALREADY_USED' } },
            };
          }
          if (scenario === 'not-found') {
            setRows((current) => current.filter((row) => row.id !== id));
            throw { isAxiosError: true, response: { status: 404 } };
          }
        }
        setRows((current) =>
          current.map((row) => (row.id === id ? { ...row, status: 'REVOKED' } : row)),
        );
      }}
    />
  );
}
