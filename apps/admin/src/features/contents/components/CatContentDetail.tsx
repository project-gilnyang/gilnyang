'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` 냥이 카드 상세
// 📍 이 파일: apps/admin/src/features/contents/components/CatContentDetail.tsx
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — packages/cat-card(B), ContentInfoRows.tsx, ContentManageCard.tsx
// ══════════════════════════════════════════════════════════════
//
// Figma `A6-2` `655:688` · `A6-5` `655:972` · `A6-6` `666:728`. 카드 미리보기 · 카드 정보 · 콘텐츠 관리.
import type { AdminCatContentDto, GetAdminContentResponseDto } from '@gilnyang/api/admin';
import {
  ATTRIBUTE_DISPLAYS,
  CatCard,
  type CatAttribute,
  type EarCutStatus,
  findCoat,
} from '@gilnyang/cat-card';

import { EAR_CUT_TEXT, formatDateTime } from '../utils/content-labels';
import * as styles from './ContentDetail.css';
import { AuthorRow, Row, StatusRows } from './ContentInfoRows';
import { ContentManageCard } from './ContentManageCard';

export function CatContentDetail({
  content,
  cat,
}: {
  content: GetAdminContentResponseDto;
  cat: AdminCatContentDto;
}) {
  const coat = findCoat(cat.coatCode);
  const attribute = cat.attribute as CatAttribute;

  return (
    <div className={styles.catColumns}>
      <section className={styles.panel}>
        <h2 className={styles.panelTitle}>카드</h2>
        <div className={styles.cardFrame}>
          <div className={styles.cardScale}>
            <CatCard
              card={{
                ...cat,
                attribute,
                earCut: cat.earCut as EarCutStatus,
                id: content.id,
                name: content.name,
                regionName: content.regionName,
                authorNickname: content.authorNickname,
                createdAt: content.createdAt,
              }}
            />
          </div>
        </div>
      </section>

      <section className={styles.panel}>
        <h2 className={styles.panelTitle}>카드 정보</h2>
        <dl className={styles.rows}>
          <StatusRows content={content} />
          <Row label="이름">{content.name}</Row>
          <Row label="모색 · 속성">
            {coat ? `${coat.name}(${coat.description})` : cat.coatCode} ·{' '}
            {ATTRIBUTE_DISPLAYS[attribute].label}
          </Row>
          <Row label="귀컷 여부">{EAR_CUT_TEXT[cat.earCut] ?? cat.earCut}</Row>
          <Row label="한 줄 안부">{cat.note || '-'}</Row>
          <Row label="마주친 동네">{content.regionName}</Row>
          <AuthorRow content={content} />
          <Row label="등록일">{formatDateTime(content.createdAt)}</Row>
          <Row label="안부 챙김">{cat.careCount}명</Row>
        </dl>
      </section>

      <ContentManageCard type="cats" content={content} />
    </div>
  );
}
