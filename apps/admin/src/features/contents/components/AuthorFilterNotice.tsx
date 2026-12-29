'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` 작성자 필터 안내 줄
// 📍 이 파일: apps/admin/src/features/contents/components/AuthorFilterNotice.tsx
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — ContentsPage.tsx, 어드민 `GET /users/:userId`(A)
// ══════════════════════════════════════════════════════════════
//
// `userId`로 걸러 보는 중임을 알리고 `해제`로 필터를 푼다. 결과가 0건이어도 닉네임을 보여 주려고
// 사용자 상세를 따로 부른다. 시안에 없는 줄이다(2026-12-29 사용자 결정).
import Link from 'next/link';

import { useGetUsersUserId } from '@gilnyang/api/admin';

import { TYPE_LABELS } from '../utils/content-labels';
import { type ContentListParams, type ContentType, contentListUrl } from '../utils/content-params';
import * as styles from './ContentsPage.css';

export function AuthorFilterNotice({
  type,
  userId,
  params,
}: {
  type: ContentType;
  userId: number;
  params: ContentListParams;
}) {
  const query = useGetUsersUserId(userId);
  // 불러오는 동안 다른 문구가 잠깐 보이지 않게 기다린다.
  if (query.isPending) return null;

  const user = query.data;
  const who = !user
    ? '특정 사용자의'
    : user.status === 'WITHDRAWN'
      ? '탈퇴한 사용자의'
      : `${user.nickname} 님의`;

  return (
    <p className={styles.authorNotice}>
      {who} {TYPE_LABELS[type]}만 보는 중<span aria-hidden="true">·</span>
      <Link
        className={styles.authorClear}
        href={contentListUrl(type, { ...params, userId: undefined, page: 1 })}
      >
        해제
      </Link>
    </p>
  );
}
