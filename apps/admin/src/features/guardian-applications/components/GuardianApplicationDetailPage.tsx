'use client';

// 담당 E · A2-1. 현재 신청의 상태와 현재 사용자 역할은 별개로 표시한다.
import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { GetAdminGuardianApplicationResponseDto as Application } from '@gilnyang/api/admin';
import { toKst } from '@gilnyang/shared';
import { Button, enqueueSnackbar } from '@gilnyang/ui';
import { useGuardianApplicationMutations } from '../hooks/useGuardianApplicationMutations';
import type { ReviewAction, ReviewFailure } from '../utils/application-error';
import { applicantUrl } from '../utils/application-params';
import {
  providerLabel,
  applicationState,
  previousCountLabel,
  statusLabel,
} from '../utils/application-status';
import { ApplicationStatusChip } from './ApplicationStatusChip';
import { EvidenceGallery } from './EvidenceGallery';
import { GuardianApplicationResource } from './GuardianApplicationResource';
import { GuardianApplicationNotFound } from './GuardianApplicationNotFound';
import * as pageStyles from './GuardianApplicationsPage.css';
import * as styles from './GuardianApplicationDetail.css';

export function GuardianApplicationDetailPage({ id, listHref }: { id: number; listHref: string }) {
  const review = useGuardianApplicationMutations(id);
  return (
    <GuardianApplicationResource id={id} listHref={listHref}>
      {(application, fetching) => (
        <GuardianApplicationDetail
          application={application}
          fetching={fetching}
          onReview={review}
          listHref={listHref}
          userHref={applicantUrl(application.userId)}
        />
      )}
    </GuardianApplicationResource>
  );
}

interface DetailProps {
  application: Application;
  listHref: string;
  userHref: string;
  fetching?: boolean;
  onReview: (action: ReviewAction) => Promise<ReviewFailure | null>;
}

export function GuardianApplicationDetail({
  application,
  listHref,
  userHref,
  fetching,
  onReview,
}: DetailProps) {
  const router = useRouter();
  const [pending, setPending] = useState<ReviewAction | null>(null);
  const [missing, setMissing] = useState(false);
  const lockedRef = useRef(false);
  const { status, createdAt, nickname, previousApplications, neighborhoods, intro, images } =
    application;
  const { showActions, role, guardianLabel } = applicationState(application);
  const previous = previousCountLabel(previousApplications.length);
  if (missing) return <GuardianApplicationNotFound listHref={listHref} />;

  async function review(action: ReviewAction) {
    if (lockedRef.current || fetching || !showActions) return;
    // 상태 변경이 렌더링되기 전의 연속 클릭도 막고 목록 전환이 끝날 때까지 잠근다.
    lockedRef.current = true;
    setPending(action);
    const failure = await onReview(action);
    if (failure?.kind === 'unauthorized') return; // 공통 인증 브리지가 로그인으로 이동
    if (failure?.kind === 'notFound') {
      setMissing(true);
      return;
    }
    if (failure && 'message' in failure) enqueueSnackbar(failure.message);
    if (failure?.kind === 'error') {
      lockedRef.current = false;
      setPending(null);
      return;
    }
    router.replace(listHref);
  }

  return (
    <>
      <header className={pageStyles.header}>
        <h1 className={pageStyles.title}>{nickname ?? '-'}</h1>
        <p className={pageStyles.subtitle}>
          <Link href={listHref}>승급 심사</Link> › 신청 상세 ·{' '}
          <time dateTime={createdAt}>{toKst(createdAt).format('YYYY.MM.DD HH:mm')}</time> 신청
        </p>
      </header>
      <div className={styles.columns}>
        <section className={styles.panel}>
          <h2 className={styles.heading}>신청 정보</h2>
          <dl>
            <div className={styles.infoRow}>
              <dt className={styles.label}>상태</dt>
              <dd className={pageStyles.inline}>
                <ApplicationStatusChip status={status} />
                {guardianLabel && (
                  <span className={pageStyles.chips.guardian}>{guardianLabel}</span>
                )}
              </dd>
            </div>
            <div className={styles.infoRow}>
              <dt className={styles.label}>닉네임</dt>
              <dd>
                <Link
                  className={styles.applicant}
                  href={userHref}
                  aria-label={`${nickname ?? application.userId} 사용자 상세`}
                >
                  {nickname ?? '-'}
                </Link>
              </dd>
            </div>
            <div className={styles.infoRow}>
              <dt className={styles.label}>로그인 수단</dt>
              <dd>{providerLabel(application.provider)}</dd>
            </div>
            <div className={styles.infoRow}>
              <dt className={styles.label}>현재 역할</dt>
              <dd>{role}</dd>
            </div>
            {previous && (
              <div className={styles.infoRow}>
                <dt className={styles.label}>이전 신청</dt>
                <dd>
                  {previousApplications.map((entry, index) => {
                    const date = entry.reviewedAt ?? entry.createdAt;
                    return (
                      <div key={entry.id}>
                        {index === 0 && `${previous} · `}
                        <time dateTime={date}>{toKst(date).format('YYYY.MM.DD')}</time>{' '}
                        {statusLabel[entry.status]}
                      </div>
                    );
                  })}
                </dd>
              </div>
            )}
            <div className={styles.infoRow}>
              <dt className={styles.label}>활동 동네</dt>
              <dd>{neighborhoods.map((n) => n.regionName).join(' · ')}</dd>
            </div>
          </dl>
          <h3 className={styles.introTitle}>돌봄 활동 소개</h3>
          <p className={styles.intro}>{intro}</p>
        </section>
        <EvidenceGallery images={images} />
      </div>
      {showActions && (
        <div className={styles.actions}>
          {(['reject', 'approve'] as const).map((action) => (
            <Button
              key={action}
              type="button"
              appearance="admin"
              size="md"
              variant={action === 'approve' ? 'primary' : 'secondary'}
              className={styles.action}
              disabled={pending !== null || fetching}
              loading={pending === action}
              onClick={() => void review(action)}
            >
              {action === 'approve' ? '승인하기' : '반려하기'}
            </Button>
          ))}
        </div>
      )}
    </>
  );
}
