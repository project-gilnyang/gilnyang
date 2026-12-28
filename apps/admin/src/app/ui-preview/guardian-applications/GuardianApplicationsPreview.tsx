'use client';

// 담당 E · A2 개발 전용. 실제 인증·심사·S3 요청 없이 같은 표시 컴포넌트를 사용한다.
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import type { GetAdminGuardianApplicationResponseDto as Application } from '@gilnyang/api/admin';
import { ADMIN_PAGE_SIZE, AdminAccount, AdminLayout, AdminSidebar, ErrorState } from '@gilnyang/ui';
import { colors } from '@gilnyang/theme';
import { adminMenuItems } from '@/components/admin-menu';
import { GuardianApplicationList } from '@/features/guardian-applications/components/GuardianApplicationsPage';
import { GuardianApplicationDetail } from '@/features/guardian-applications/components/GuardianApplicationDetailPage';
import { GuardianApplicationNotFound } from '@/features/guardian-applications/components/GuardianApplicationNotFound';
import { GuardianApplicationLoading } from '@/features/guardian-applications/components/GuardianApplicationResource';
import { parseApplicationPage } from '@/features/guardian-applications/utils/application-params';
import {
  reviewFailure,
  type ReviewAction,
} from '@/features/guardian-applications/utils/application-error';

const path = '/ui-preview/guardian-applications';
const names = ['연남집사', '길모퉁이집사', '줄리고등어'];
function picture(n: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="${colors.bg.neutralWeak}"/><text x="300" y="210" font-size="28" text-anchor="middle" fill="${colors.fg.neutralMuted}">증빙 사진 ${n}</text></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

function sample(id: number, scenario: string): Application {
  const status =
    scenario === 'approved' ? 'APPROVED' : scenario === 'rejected' ? 'REJECTED' : 'PENDING';
  const createdAt = new Date(Date.UTC(2026, 10, 26 + id, 5, 2)).toISOString();
  return {
    id,
    userId: id + 100,
    nickname: names[(id - 1) % names.length],
    createdAt,
    status,
    reviewedAt: status === 'PENDING' ? null : createdAt,
    isAlreadyGuardian: scenario === 'guardian' || status === 'APPROVED' || id === 2,
    intro:
      '연남동 경의선 숲길 쪽에서 2년째 고양이 세 마리 밥을 챙기고 있어요.\n매일 저녁 8시쯤 급식하고, 작년 겨울에는 동네 분들과 TNR도 두 번 진행했어요.',
    neighborhoods:
      id === 2
        ? [{ slot: 1, regionName: '망원동' }]
        : [
            { slot: 1, regionName: '연남동' },
            { slot: 2, regionName: '합정동' },
          ],
    images: Array.from({ length: id === 2 ? 1 : 5 }, (_, i) => ({
      sortOrder: i + 1,
      url: scenario === 'broken-image' && i === 0 ? 'data:image/png;base64,AAAA' : picture(i + 1),
    })),
    previousApplications:
      id === 2
        ? []
        : [
            {
              id: 1000 + id,
              status: 'REJECTED',
              createdAt: '2026-11-08T01:00:00Z',
              reviewedAt: '2026-11-10T02:00:00Z',
            },
          ],
  };
}

export function GuardianApplicationsPreview() {
  const params = useSearchParams();
  const scenario = params.get('case') ?? '';
  return (
    <AdminLayout
      sidebar={
        <AdminSidebar
          items={adminMenuItems}
          activeItem="guardianApplications"
          account={<AdminAccount state={{ status: 'ready', email: 'a2-preview@example.test' }} />}
          renderLink={({ href, className, children }) =>
            href === '/guardian-applications' ? (
              <Link className={className} href={path}>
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
  const params = useSearchParams();
  const page = parseApplicationPage(params.get('page') ?? undefined);
  const [rows, setRows] = useState(() =>
    Array.from({ length: scenario === 'empty' ? 0 : scenario === 'many' ? 41 : 3 }, (_, i) =>
      sample(i + 1, scenario),
    ),
  );
  const listUrl = (next: number) =>
    `${path}?case=${encodeURIComponent(scenario)}&view=list&page=${next}`;
  const view = params.get('view');
  const id = Number(params.get('id') ?? 1);
  const selected = rows.find((item) => item.id === id);
  const retry = () => router.replace(path);
  const detail =
    view === 'detail' ||
    (!view &&
      [
        'guardian',
        'approved',
        'rejected',
        'conflict',
        'other-conflict',
        'failed',
        'broken-image',
        'not-found',
      ].includes(scenario));
  if (detail) {
    if (scenario === 'loading') return <GuardianApplicationLoading />;
    if (scenario === 'error') return <ErrorState onRetry={retry} />;
    if (!selected || scenario === 'not-found')
      return <GuardianApplicationNotFound page={page} listHref={listUrl(page)} />;
    async function review(action: ReviewAction) {
      await new Promise((resolve) => setTimeout(resolve, 850));
      if (scenario === 'failed') return reviewFailure(new Error(), action);
      if (scenario === 'other-conflict')
        return reviewFailure(
          {
            isAxiosError: true,
            response: {
              status: 409,
              data: { code: 'CONFLICT', message: '이미 활동 동네가 있어요.' },
            },
          },
          action,
        );
      if (scenario === 'conflict' || (action === 'approve' && selected?.isAlreadyGuardian)) {
        return reviewFailure(
          {
            isAxiosError: true,
            response: { status: 409, data: { code: 'APPLICATION_STATE_CHANGED' } },
          },
          action,
        );
      }
      setRows((current) =>
        current.map((row) =>
          row.id === id
            ? {
                ...row,
                status: action === 'approve' ? 'APPROVED' : 'REJECTED',
                isAlreadyGuardian: row.isAlreadyGuardian || action === 'approve',
              }
            : row,
        ),
      );
      return null;
    }
    return (
      <GuardianApplicationDetail
        key={id}
        application={selected}
        page={page}
        listHref={listUrl(page)}
        userHref={`#user-${selected.userId}`}
        onReview={review}
      />
    );
  }
  const pending = rows.filter((row) => row.status === 'PENDING');
  const offset = (page - 1) * ADMIN_PAGE_SIZE;
  return (
    <GuardianApplicationList
      page={page}
      onPageChange={(next) => {
        if (page > Math.max(1, Math.ceil(pending.length / ADMIN_PAGE_SIZE)))
          router.replace(listUrl(next));
        else router.push(listUrl(next));
      }}
      detailHref={(id) =>
        `${path}?case=${encodeURIComponent(scenario)}&view=detail&id=${id}&page=${page}`
      }
      state={
        scenario === 'loading'
          ? { status: 'loading' }
          : scenario === 'error'
            ? { status: 'error', onRetry: retry }
            : {
                status: 'success',
                fetching: scenario === 'fetching',
                totalCount: pending.length,
                rows: pending.slice(offset, offset + ADMIN_PAGE_SIZE).map((row) => ({
                  ...row,
                  previousApplicationCount: row.previousApplications.length,
                })),
              }
      }
    />
  );
}
