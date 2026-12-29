'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` 콘텐츠 목록 화면
// 📍 이 파일: apps/admin/src/features/contents/components/ContentsPage.tsx
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — hooks/useContents.ts, AuthorFilterNotice.tsx, components/AdminListTable(E 공통 표)
// ══════════════════════════════════════════════════════════════
//
// Figma `A6` `654:688` · `A6-1` `654:849` · `A6-7` `773:1088`. 탭 · 상태 필터 · 검색 · 20건 표.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

import type { AdminContentListItemDto } from '@gilnyang/api/admin';
import { SafeImage } from '@gilnyang/ui';

import { AdminListTable, type AdminColumn } from '@/components/AdminListTable';
import { useContents } from '../hooks/useContents';
import { SOS_LABELS, STATUS_LABELS, TYPE_LABELS, formatDate } from '../utils/content-labels';
import {
  CONTENT_SEARCH_MAX_LENGTH,
  CONTENT_STATUS_FILTERS,
  type ContentListParams,
  type ContentType,
  contentDetailUrl,
  contentListUrl,
} from '../utils/content-params';
import { AuthorFilterNotice } from './AuthorFilterNotice';
import { ContentStatusBadge, SosBadge } from './ContentStatusBadge';
import * as styles from './ContentsPage.css';

/** 검색어를 입력하고 이 시간(ms) 동안 멈추면 검색한다. */
const SEARCH_DELAY = 300;
const TABS: readonly ContentType[] = ['cats', 'feeding-spots'];

export function ContentsPage({ type, params }: { type: ContentType; params: ContentListParams }) {
  const { state, onPageChange, onStatusChange, onSearchChange } = useContents(type, params);
  const [text, setText] = useState(params.q ?? '');
  const isCat = type === 'cats';

  const searchChangeRef = useRef(onSearchChange);
  useEffect(() => {
    searchChangeRef.current = onSearchChange;
  });

  useEffect(() => {
    const next = text.trim() || undefined;
    if (next === params.q) return;
    const timer = setTimeout(() => searchChangeRef.current(next), SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [text, params.q]);

  const columns: AdminColumn<AdminContentListItemDto>[] = [
    {
      id: 'name',
      header: isCat ? '이름' : '밥자리 별칭',
      cell: ({ name, thumbnailUrl }) => (
        <span className={styles.nameCell}>
          <SafeImage src={thumbnailUrl} alt="" className={styles.thumbnail} />
          {name}
        </span>
      ),
    },
    {
      id: 'author',
      header: '작성자',
      width: 160,
      cell: ({ authorNickname }) =>
        authorNickname ?? <span className={styles.mutedText}>탈퇴한 사용자</span>,
    },
    { id: 'region', header: '동네', width: 180, cell: ({ regionName }) => regionName },
    {
      id: 'createdAt',
      header: '등록일',
      width: 130,
      cell: ({ createdAt }) => <time dateTime={createdAt}>{formatDate(createdAt)}</time>,
    },
    isCat
      ? { id: 'care', header: '안부 챙김', width: 100, cell: ({ careCount }) => careCount ?? 0 }
      : {
          id: 'sos',
          header: '진행 중 SOS',
          width: 110,
          cell: ({ openSosStatus }) =>
            openSosStatus ? (
              <SosBadge>{SOS_LABELS[openSosStatus]}</SosBadge>
            ) : (
              <span className={styles.mutedText}>-</span>
            ),
        },
    {
      id: 'status',
      header: '상태',
      width: 120,
      cell: ({ status }) => <ContentStatusBadge status={status} />,
    },
    {
      id: 'view',
      header: '',
      width: 90,
      align: 'right',
      cell: ({ id, name }) => (
        <Link
          className={styles.viewLink}
          href={contentDetailUrl(type, id, params)}
          aria-label={`${name} 보기`}
        >
          보기 ›
        </Link>
      ),
    },
  ];

  const chips = [undefined, ...CONTENT_STATUS_FILTERS[type]];

  return (
    <>
      <header className={styles.header}>
        <h1 className={styles.title}>콘텐츠</h1>
        <p className={styles.subtitle}>
          지도 · 안부 탭에 보이는 냥이 카드와 수호집사 밥자리를 찾아보고, 문제가 있으면 숨겨요.
        </p>
      </header>

      <nav className={styles.tabs} aria-label="콘텐츠 종류">
        {TABS.map((tab) => (
          <Link
            key={tab}
            className={tab === type ? `${styles.tab} ${styles.tabSelected}` : styles.tab}
            aria-current={tab === type ? 'page' : undefined}
            // 작성자 필터는 탭을 바꿔도 유지한다.
            href={contentListUrl(tab, { page: 1, userId: params.userId })}
          >
            {TYPE_LABELS[tab]}
          </Link>
        ))}
      </nav>

      {params.userId !== undefined && (
        <AuthorFilterNotice type={type} userId={params.userId} params={params} />
      )}

      <div className={styles.toolbar}>
        <div className={styles.group} role="group" aria-label="상태 필터">
          <span className={styles.groupLabel}>상태</span>
          {chips.map((value) => (
            <button
              key={value ?? 'ALL'}
              type="button"
              className={
                params.status === value ? `${styles.chip} ${styles.chipSelected}` : styles.chip
              }
              aria-pressed={params.status === value}
              onClick={() => onStatusChange(value)}
            >
              {value ? STATUS_LABELS[value] : '전체'}
            </button>
          ))}
        </div>
        <input
          className={styles.search}
          type="search"
          value={text}
          maxLength={CONTENT_SEARCH_MAX_LENGTH}
          placeholder={`${isCat ? '이름' : '별칭'} · 작성자 · 동네 검색`}
          aria-label="콘텐츠 검색"
          onChange={(event) => setText(event.target.value)}
        />
      </div>

      <AdminListTable
        caption={TYPE_LABELS[type]}
        columns={columns}
        state={state}
        getRowId={(row) => String(row.id)}
        page={params.page}
        onPageChange={onPageChange}
        emptyMessage={`조건에 맞는 ${TYPE_LABELS[type]}가 없어요.`}
        formatTotal={(total) =>
          `전체 ${total.toLocaleString('ko-KR')}건 · 최근 등록한 순서예요. ${
            isCat
              ? '숨긴 콘텐츠는 사용자 앱 어디에도 보이지 않아요.'
              : '동네는 동 단위까지만 보여요. 작성자가 지운 밥자리는 ‘삭제됨’이에요.'
          }`
        }
      />
    </>
  );
}
