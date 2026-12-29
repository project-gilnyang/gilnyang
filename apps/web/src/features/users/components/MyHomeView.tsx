// ══════════════════════════════════════════════════════════════
// 👤 담당: A — MY 홈 화면 모양(`MY1`~`MY4`)
// 📍 이 파일: apps/web/src/features/users/components/MyHomeView.tsx
// 🔨 상태: 구현(2026-12-29) — API를 부르지 않고 받은 값만 그려요. 그래서 개발용 미리보기(`/ui-preview/my-home`)에서도 같은 화면을 써요.
// 🔗 협력 및 연결 — UsersPage.tsx(API 연결)가 부르고, UsersPage.css.ts의 스타일을 써요.
// 📚 근거 — 정책 01 §6.4(MY 홈 항목 6개 · 로딩 오류 규칙), Figma `MY1`~`MY4`(350:466 · 350:519 · 350:572 · 350:625)
// ══════════════════════════════════════════════════════════════
//
// 로딩 · 오류 규칙(01 §6.4): 고정 메뉴(알림 설정 · 약관 및 정책 · 계정)는 **항상** 보이고,
// 프로필 · 승급 콜아웃 · 수호집사 메뉴 자리만 스켈레톤 또는 작은 오류 블록(`다시 시도`)이에요.
'use client';

import Link from 'next/link';
import { BellIcon } from '@heroicons/react/24/solid';

import { Button, SafeImage, Skeleton } from '@gilnyang/ui';

import { MY_HREF, PROFILE_LOAD_FAILED, ROLE_LABEL, type CalloutContent } from '../constants';
import { pickCallout, providerLine, type MyHomeUser } from '../my-home';
import * as styles from './UsersPage.css';

export type MyHomeStatus = 'loading' | 'error' | 'ready';

export interface MyHomeViewProps {
  status: MyHomeStatus;
  /** `status`가 `ready`일 때만 읽어요. */
  user?: MyHomeUser;
  /** 알림이 있으면 벨에 빨간 점을 그려요. */
  hasUnread?: boolean;
  onRetry: () => void;
  /** 다시 불러오는 중이면 `다시 시도` 버튼이 loading이 돼요. */
  retrying?: boolean;
  onLogout: () => void;
  onWithdraw: () => void;
}

/** Figma `Navigation/ChevronRight`(20px, 선 1.8)와 같은 모양이에요. 색은 글자색(`currentColor`)을 따라요. */
function ChevronRight({ className }: { className: string }) {
  return (
    <svg
      className={className}
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M7.5 4.16667L13.3333 10L7.5 15.8333"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MenuLink({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className={styles.row}>
      {children}
      <ChevronRight className={styles.rowChevron} />
    </Link>
  );
}

function Callout({ content }: { content: CalloutContent }) {
  return (
    <Link href={content.href} className={styles.callout({ tone: content.tone })}>
      <span className={styles.calloutEmoji} aria-hidden="true">
        {content.emoji}
      </span>
      <span className={styles.calloutText}>
        <span className={styles.calloutTitle}>{content.title}</span>
        <span className={styles.calloutDescription}>{content.description}</span>
      </span>
      <ChevronRight className={styles.calloutChevron} />
    </Link>
  );
}

function ProfileSummary({ user }: { user: MyHomeUser }) {
  const provider = providerLine(user.provider);

  return (
    <Link href={MY_HREF.profile} className={styles.profile} aria-label="프로필 수정">
      <span className={styles.avatar}>
        {user.profileImageUrl ? (
          <SafeImage
            src={user.profileImageUrl}
            alt="내 프로필 사진"
            className={styles.avatarImage}
          />
        ) : (
          <span aria-hidden="true">🐱</span>
        )}
      </span>
      <span className={styles.profileText}>
        <span className={styles.nickname}>{user.nickname}</span>
        <span className={styles.roleBadge({ role: user.role })}>{ROLE_LABEL[user.role]}</span>
        {provider && <span className={styles.providerLine}>{provider}</span>}
      </span>
      <ChevronRight className={styles.profileChevron} />
    </Link>
  );
}

function ProfileSkeleton() {
  return (
    <>
      <div className={styles.skeletonProfile} aria-hidden="true">
        <Skeleton variant="circle" width={64} />
        <div className={styles.skeletonText}>
          <Skeleton width={122} height={24} radius="r1_5" />
          <Skeleton width={43} height={22} radius="r3" className={styles.skeletonBadge} />
          <Skeleton width={110} height={17} radius="r1_5" className={styles.skeletonProvider} />
        </div>
      </div>
      <div className={styles.skeletonCallout}>
        <Skeleton height={66} radius="r3" />
      </div>
    </>
  );
}

export function MyHomeView({
  status,
  user,
  hasUnread = false,
  onRetry,
  retrying = false,
  onLogout,
  onWithdraw,
}: MyHomeViewProps) {
  const ready = status === 'ready' && user;
  const callout = ready ? pickCallout(user) : null;

  return (
    <>
      <header className={styles.header}>
        <h1 className={styles.title}>MY</h1>
        <Link
          href={MY_HREF.notifications}
          className={styles.bellLink}
          aria-label={hasUnread ? '알림함 (새 알림이 있어요)' : '알림함'}
        >
          <BellIcon width={24} height={24} aria-hidden="true" />
          {hasUnread && <span className={styles.bellDot} aria-hidden="true" />}
        </Link>
      </header>

      {ready && (
        <>
          <ProfileSummary user={user} />
          {callout && <Callout content={callout} />}
        </>
      )}
      {status === 'loading' && <ProfileSkeleton />}
      {status === 'error' && (
        <div className={styles.errorBlock} role="alert">
          <span>{PROFILE_LOAD_FAILED}</span>
          <Button type="button" variant="secondary" size="md" loading={retrying} onClick={onRetry}>
            다시 시도
          </Button>
        </div>
      )}

      <div className={styles.sections}>
        {ready && user.role === 'GUARDIAN_BUTLER' && (
          <section>
            <h2 className={styles.sectionLabel}>수호집사</h2>
            <MenuLink href={MY_HREF.neighborhoods}>활동 동네</MenuLink>
            <MenuLink href={MY_HREF.inviteCodes}>초대 코드</MenuLink>
          </section>
        )}
        <section>
          <h2 className={styles.sectionLabel}>알림</h2>
          <MenuLink href={MY_HREF.notificationSettings}>알림 설정</MenuLink>
        </section>
        <section>
          <h2 className={styles.sectionLabel}>약관 및 정책</h2>
          <MenuLink href={MY_HREF.terms}>이용약관</MenuLink>
          <MenuLink href={MY_HREF.privacy}>개인정보 처리방침</MenuLink>
        </section>
        <section>
          <h2 className={styles.sectionLabel}>계정</h2>
          <button type="button" className={styles.row} onClick={onLogout}>
            로그아웃
          </button>
          <button type="button" className={styles.withdrawButton} onClick={onWithdraw}>
            탈퇴하기
          </button>
        </section>
      </div>
    </>
  );
}
