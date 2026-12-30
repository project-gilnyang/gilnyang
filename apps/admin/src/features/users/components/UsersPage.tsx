'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A3` 사용자 목록 화면
// 📍 이 파일: apps/admin/src/features/users/components/UsersPage.tsx
// 🔨 상태: 구현(2026-12-28) — Figma 목록 `645:757`
// 🔗 협력 및 연결 — hooks/useUsers.ts, utils/user-params.ts, components/AdminListTable(E 공통 표), UserBadge.tsx
// 📚 근거 — 01 §7.2(`A3`): 필터는 `역할`·`상태` 2개, 탈퇴 계정은 `탈퇴한 사용자`로 보이고 닉네임 검색에서 제외
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일: 머리말 + 필터 칩 + 닉네임 검색 + 사용자 표를 한 화면으로 조합해요.
//   - 필터·검색어·페이지는 모두 주소에 담겨요(useUsers가 주소를 바꾸면 목록이 다시 불러와요).
//   - 표 본체·페이지 이동·불러오는 중·빈 목록·오류는 E의 공통 표(`AdminListTable`)가 맡아요.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

import type { AdminUserListItemDto } from '@gilnyang/api/admin';

import { AdminListTable, type AdminColumn } from '@/components/AdminListTable';
import { useUsers } from '../hooks/useUsers';
import { ROLE_LABELS, STATUS_LABELS, formatDate, providerLabel } from '../utils/user-labels';
import {
  USER_ROLES,
  USER_SEARCH_MAX_LENGTH,
  USER_STATUSES,
  type UserListParams,
  userDetailUrl,
} from '../utils/user-params';
import { UserRoleBadge, UserStatusBadge } from './UserBadge';
import * as styles from './UsersPage.css';

/** 검색어를 입력하고 이 시간(ms) 동안 멈추면 검색해요. */
const SEARCH_DELAY = 300;

export function UsersPage({ params }: { params: UserListParams }) {
  const { state, onPageChange, onFilterChange, onSearchChange } = useUsers(params);
  const [text, setText] = useState(params.q ?? '');

  // 훅이 다시 그려질 때마다 새로 만들어지는 함수라서, 최신 것을 ref에 담아 두고 타이머가 거기서 꺼내 써요.
  const searchChangeRef = useRef(onSearchChange);
  useEffect(() => {
    searchChangeRef.current = onSearchChange;
  });

  // 글자를 칠 때마다 요청하지 않도록 잠깐 멈추면 주소의 검색어를 바꿔요.
  useEffect(() => {
    const next = text.trim() || undefined;
    if (next === params.q) return;
    const timer = setTimeout(() => searchChangeRef.current(next), SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [text, params.q]);

  const columns: AdminColumn<AdminUserListItemDto>[] = [
    {
      id: 'nickname',
      header: '닉네임',
      // 탈퇴한 사용자는 닉네임이 없어서(`null`) 안내 글자를 흐리게 보여 줘요.
      cell: ({ nickname }) =>
        nickname === null ? <span className={styles.withdrawnText}>탈퇴한 사용자</span> : nickname,
    },
    {
      id: 'provider',
      header: '로그인 수단',
      width: 140,
      cell: ({ provider }) => providerLabel(provider),
    },
    { id: 'role', header: '역할', width: 150, cell: ({ role }) => <UserRoleBadge role={role} /> },
    {
      id: 'createdAt',
      header: '가입일',
      width: 140,
      cell: ({ createdAt }) => <time dateTime={createdAt}>{formatDate(createdAt)}</time>,
    },
    { id: 'catCount', header: '냥이 카드', width: 120, cell: ({ catCount }) => catCount },
    { id: 'spotCount', header: '밥자리', width: 100, cell: ({ spotCount }) => spotCount },
    {
      id: 'status',
      header: '상태',
      width: 90,
      cell: ({ status }) => <UserStatusBadge status={status} />,
    },
    {
      id: 'view',
      header: '',
      width: 90,
      align: 'right',
      cell: ({ id, nickname }) => (
        <Link
          className={styles.viewLink}
          href={userDetailUrl(id, params)}
          aria-label={`${nickname ?? '탈퇴한 사용자'} 보기`}
        >
          보기 ›
        </Link>
      ),
    },
  ];

  return (
    <>
      <header className={styles.header}>
        <h1 className={styles.title}>사용자</h1>
        <p className={styles.subtitle}>가입한 사용자를 찾아보고 계정을 정지하거나 해제해요.</p>
      </header>

      <div className={styles.toolbar}>
        <div className={styles.filters}>
          <FilterGroup
            label="역할"
            options={USER_ROLES.map((value) => ({ value, label: ROLE_LABELS[value] }))}
            selected={params.role}
            onSelect={(role) => onFilterChange({ role })}
          />
          <span className={styles.divider} aria-hidden="true" />
          <FilterGroup
            label="상태"
            options={USER_STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] }))}
            selected={params.status}
            onSelect={(status) => onFilterChange({ status })}
          />
        </div>
        <input
          className={styles.search}
          type="search"
          value={text}
          maxLength={USER_SEARCH_MAX_LENGTH}
          placeholder="닉네임 검색"
          aria-label="닉네임 검색"
          onChange={(event) => setText(event.target.value)}
        />
      </div>

      <AdminListTable
        caption="사용자"
        columns={columns}
        state={state}
        getRowId={(row) => String(row.id)}
        page={params.page}
        onPageChange={onPageChange}
        emptyMessage="조건에 맞는 사용자가 없어요."
        formatTotal={(total) =>
          `전체 ${total.toLocaleString('ko-KR')}명 · 최근 가입한 사용자가 위에 있어요. 탈퇴한 계정은 개인정보 없이 ‘탈퇴한 사용자’로 보여요.`
        }
      />
    </>
  );
}

interface FilterGroupProps<T extends string> {
  label: string;
  options: readonly { value: T; label: string }[];
  /** 아무것도 안 골랐으면(`undefined`) `전체`가 선택돼요. */
  selected: T | undefined;
  onSelect: (value: T | undefined) => void;
}

/** `전체` + 항목 칩 묶음이에요. 이미 고른 칩을 다시 눌러도 그대로 유지돼요(해제는 `전체`로). */
function FilterGroup<T extends string>({
  label,
  options,
  selected,
  onSelect,
}: FilterGroupProps<T>) {
  const chipClass = (active: boolean) =>
    active ? `${styles.chip} ${styles.chipSelected}` : styles.chip;

  return (
    <div className={styles.group} role="group" aria-label={`${label} 필터`}>
      <span className={styles.groupLabel}>{label}</span>
      <button
        type="button"
        className={chipClass(selected === undefined)}
        aria-pressed={selected === undefined}
        onClick={() => onSelect(undefined)}
      >
        전체
      </button>
      {options.map(({ value, label: text }) => (
        <button
          key={value}
          type="button"
          className={chipClass(selected === value)}
          aria-pressed={selected === value}
          onClick={() => onSelect(value)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
