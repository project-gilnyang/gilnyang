'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` 밥자리 상세
// 📍 이 파일: apps/admin/src/features/contents/components/SpotContentDetail.tsx
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — packages/map(C) StaticMap, ContentInfoRows.tsx, ContentManageCard.tsx
// ══════════════════════════════════════════════════════════════
//
// Figma `A6-3` `655:801`. 운영자는 잠금 없이 상세 주소와 지도 핀을 본다.
// 숨김 · 정지 · 삭제 상태의 밥자리는 시안이 없어 냥이 상세의 상태 표시를 따른다.
import type { AdminSpotContentDto, GetAdminContentResponseDto } from '@gilnyang/api/admin';
import { StaticMap } from '@gilnyang/map';
import { SafeImage } from '@gilnyang/ui';

import { SOS_LABELS, formatDate, formatTargetDate } from '../utils/content-labels';
import * as styles from './ContentDetail.css';
import { AuthorRow, Row, StatusRows } from './ContentInfoRows';
import { ContentManageCard } from './ContentManageCard';
import { SosBadge } from './ContentStatusBadge';

export function SpotContentDetail({
  content,
  spot,
}: {
  content: GetAdminContentResponseDto;
  spot: AdminSpotContentDto;
}) {
  return (
    <div className={styles.spotColumns}>
      <div className={styles.stack}>
        <section className={styles.panel}>
          <h2 className={styles.panelTitle}>밥자리 사진 {spot.imageUrls.length}장</h2>
          <ul className={styles.photos}>
            {spot.imageUrls.map((url, index) => (
              <li key={url}>
                <SafeImage
                  src={url}
                  alt={`${content.name} 사진 ${index + 1}`}
                  className={styles.photo}
                />
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.panel}>
          <h2 className={styles.panelTitle}>위치</h2>
          <p className={styles.address}>{spot.address}</p>
          <div className={styles.map}>
            <StaticMap lat={spot.lat} lng={spot.lng} ariaLabel={`${content.name} 위치`} />
          </div>
        </section>
      </div>

      <div className={styles.stack}>
        <section className={styles.panel}>
          <h2 className={styles.panelTitle}>밥자리 정보</h2>
          <dl className={styles.rows}>
            <StatusRows content={content} />
            <AuthorRow content={content} showRole />
            <Row label="등록일">{formatDate(content.createdAt)}</Row>
            <Row label="누적 급식">{spot.totalFeedCount}회</Row>
            <Row label="밥자리 메모">{spot.memo || '-'}</Row>
            <Row label="진행 중 SOS">
              {spot.openSos ? (
                <SosBadge>
                  {`${SOS_LABELS[spot.openSos.status]} · ${formatTargetDate(spot.openSos.targetDate)}`}
                </SosBadge>
              ) : (
                '-'
              )}
            </Row>
          </dl>
        </section>
        <ContentManageCard type="feeding-spots" content={content} />
      </div>
    </div>
  );
}
