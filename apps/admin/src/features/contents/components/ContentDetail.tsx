'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` 상세 본문(머리말 + 종류별 칸 배치)
// 📍 이 파일: apps/admin/src/features/contents/components/ContentDetail.tsx
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — CatContentDetail.tsx, SpotContentDetail.tsx
// ══════════════════════════════════════════════════════════════
//
// 머리말(이름 · 이동 경로)을 그리고 종류에 맞는 상세를 고른다.
import Link from 'next/link';

import type { GetAdminContentResponseDto } from '@gilnyang/api/admin';

import { TYPE_LABELS } from '../utils/content-labels';
import { type ContentListParams, type ContentType, contentListUrl } from '../utils/content-params';
import { CatContentDetail } from './CatContentDetail';
import * as styles from './ContentDetail.css';
import * as pageStyles from './ContentsPage.css';
import { SpotContentDetail } from './SpotContentDetail';

export function ContentDetail({
  type,
  content,
  list,
}: {
  type: ContentType;
  content: GetAdminContentResponseDto;
  list: ContentListParams;
}) {
  return (
    <>
      <header className={pageStyles.header}>
        <h1 className={pageStyles.title}>{content.name}</h1>
        <p className={styles.crumb}>
          <Link className={styles.crumbLink} href={contentListUrl(type, list)}>
            콘텐츠 › {TYPE_LABELS[type]}
          </Link>
          <span aria-hidden="true">›</span>
          <span>상세</span>
        </p>
      </header>
      {content.cat ? (
        <CatContentDetail content={content} cat={content.cat} />
      ) : (
        content.spot && <SpotContentDetail content={content} spot={content.spot} />
      )}
    </>
  );
}
