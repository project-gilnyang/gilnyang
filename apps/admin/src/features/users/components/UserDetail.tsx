// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A3` 사용자 상세 본문(기본 정보 + 계정 관리 + 초대 코드)
// 📍 이 파일: apps/admin/src/features/users/components/UserDetail.tsx
// 🔨 상태: 구현(2026-12-28) — Figma `A3-1` `645:906` · `A3-3` `650:755` · `A3-5` `653:730`
// 🔗 협력 및 연결 — UserAccountCard.tsx, UserInviteCodes.tsx, UserBadge.tsx, utils/user-labels.ts
// 📚 근거 — 01 §7.2(`A3`): 이메일·실명 등 개인정보는 표시하지 않고, 탈퇴 상세는 읽기 전용
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일: 사용자 상태(정상·정지·탈퇴)에 맞춰 "기본 정보" 표의 줄을 바꿔 그려요.
//   정상      상태 · 닉네임 · 로그인 수단 · 역할 · 승급 · 가입일 · 활동 동네 · 냥이 카드 · 밥자리
//   정지      위 줄 + (상태 아래에) 정지일
//   탈퇴      상태 · 탈퇴일 · 재가입 가능일 · (비워진 칸은 `- (사유)`) · 가입일 · 활동 동네 · 냥이 카드 · 밥자리
import type { ReactNode } from 'react';
import Link from 'next/link';

import type { GetAdminUserResponseDto } from '@gilnyang/api/admin';
import { PERIOD_DAYS } from '@gilnyang/shared';

import { formatDate, formatDateTime, promotionText, providerLabel } from '../utils/user-labels';
import { type UserListParams, userListUrl } from '../utils/user-params';
import { UserAccountCard } from './UserAccountCard';
import { UserRoleBadge, UserStatusBadge } from './UserBadge';
import * as styles from './UserDetail.css';
import { UserInviteCodes } from './UserInviteCodes';
import * as pageStyles from './UsersPage.css';

interface UserDetailProps {
  user: GetAdminUserResponseDto;
  /** 목록에서 넘어온 조건. "사용자" 링크로 같은 목록에 돌아가려고 들고 다녀요. */
  list: UserListParams;
}

export function UserDetail({ user, list }: UserDetailProps) {
  return (
    <>
      <header className={pageStyles.header}>
        <h1 className={pageStyles.title}>{user.nickname ?? '탈퇴한 사용자'}</h1>
        <p className={styles.crumb}>
          <Link className={styles.crumbLink} href={userListUrl(list)}>
            사용자
          </Link>
          <span aria-hidden="true">›</span>
          <span>상세</span>
        </p>
      </header>
      <div className={styles.columns}>
        <section className={styles.panel}>
          <h2 className={styles.panelTitle}>기본 정보</h2>
          <dl className={styles.rows}>
            {user.status === 'WITHDRAWN' ? (
              <WithdrawnRows user={user} />
            ) : (
              <MemberRows user={user} />
            )}
          </dl>
        </section>
        <div className={styles.stack}>
          {/* 상태가 바뀌면 카드를 새로 만들어서, 열려 있던 확인 창이 다음 카드에서 다시 뜨지 않게 해요. */}
          <UserAccountCard key={user.status} user={user} />
          {user.inviteCodes && <UserInviteCodes inviteCodes={user.inviteCodes} />}
        </div>
      </div>
    </>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.row}>
      <dt className={styles.rowLabel}>{label}</dt>
      <dd className={styles.rowValue}>{children}</dd>
    </div>
  );
}

/** 값이 비워진 칸(탈퇴 계정) */
function Empty({ children }: { children: ReactNode }) {
  return <span className={styles.rowEmpty}>{children}</span>;
}

/** 정상·정지 계정의 줄들 */
function MemberRows({ user }: { user: GetAdminUserResponseDto }) {
  const { promotion } = user;
  return (
    <>
      <Row label="상태">
        <UserStatusBadge status={user.status} />
      </Row>
      {user.suspendedAt && <Row label="정지일">{formatDateTime(user.suspendedAt)}</Row>}
      <Row label="닉네임">{user.nickname}</Row>
      <Row label="로그인 수단">{providerLabel(user.provider)}</Row>
      <Row label="역할">
        <UserRoleBadge role={user.role} />
      </Row>
      <Row label="승급">
        {promotion ? promotionText(promotion) : '-'}
        {promotion?.kind === 'PENDING' && promotion.applicationId !== null && (
          <Link
            className={styles.inlineLink}
            href={`/guardian-applications/${promotion.applicationId}`}
          >
            승급 심사에서 보기 ›
          </Link>
        )}
      </Row>
      <Row label="가입일">{formatDate(user.createdAt)}</Row>
      <Row label="활동 동네">
        {user.neighborhoods.length > 0 ? user.neighborhoods.join(' · ') : <Empty>-</Empty>}
      </Row>
      <Row label="냥이 카드">
        {user.catCount}장
        <ContentsLink href={`/contents/cats?userId=${user.id}`} />
      </Row>
      <Row label="밥자리">
        {user.spotCount}곳
        <ContentsLink href={`/contents/feeding-spots?userId=${user.id}`} />
      </Row>
    </>
  );
}

/** 탈퇴 계정의 줄들(읽기 전용, 개인정보가 파기된 칸은 사유를 흐리게 적어요) */
function WithdrawnRows({ user }: { user: GetAdminUserResponseDto }) {
  return (
    <>
      <Row label="상태">
        <UserStatusBadge status={user.status} />
      </Row>
      {user.withdrawnAt && <Row label="탈퇴일">{formatDateTime(user.withdrawnAt)}</Row>}
      {user.rejoinAvailableAt && (
        <Row label="재가입 가능일">
          {formatDate(user.rejoinAvailableAt)}부터(탈퇴 후 {PERIOD_DAYS.rejoinBlockAfterWithdrawal}
          일)
        </Row>
      )}
      <Row label="닉네임">
        <Empty>- (탈퇴 때 해제)</Empty>
      </Row>
      <Row label="로그인 수단">
        <Empty>- (파기)</Empty>
      </Row>
      <Row label="역할">
        <Empty>-</Empty>
      </Row>
      <Row label="승급">
        <Empty>-</Empty>
      </Row>
      <Row label="가입일">{formatDate(user.createdAt)}</Row>
      <Row label="활동 동네">
        <Empty>-</Empty>
      </Row>
      <Row label="냥이 카드">{user.catCount}장 · ‘탈퇴한 사용자’ 이름으로 남아 있어요</Row>
      <Row label="밥자리">{user.spotCount}곳 · 탈퇴 때 삭제</Row>
    </>
  );
}

/** C의 `A6` 콘텐츠 관리로 이동해요(그 사용자로 필터). A6 화면이 아직 없어 주소 규칙은 확인 필요예요. */
function ContentsLink({ href }: { href: string }) {
  return (
    <Link className={styles.inlineLink} href={href}>
      콘텐츠에서 보기 ›
    </Link>
  );
}
