'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 밥자리 상세 화면
// 📍 이 파일: apps/web/src/features/feeding-spots/components/SpotDetailPage.tsx
// 🔨 상태: 구현(2026-12-24) · 작성자 ⋮ 삭제 메뉴(2026-12-28)
// 📚 근거 — 03 §6.4 · §6.9, Figma ⑥ ~ ⑩-2 · ㉞ (83:2 · 83:29 · 83:56 · 83:106 · 156:230 · 662:720)
// ══════════════════════════════════════════════════════════════
import { notFound, useRouter } from 'next/navigation';
import { ChevronLeftIcon, InformationCircleIcon } from '@heroicons/react/24/outline';

import type { GetFeedingSpotsSpotidResponseDto } from '@gilnyang/api/user';
import { StaticMap } from '@gilnyang/map';
import { toKst } from '@gilnyang/shared';
import { ErrorState, Skeleton } from '@gilnyang/ui';

import { extractApiStatus } from '../api-error';
import { useSpotDetail } from '../hooks/useSpotDetail';
import { SpotBottomAction } from './SpotBottomAction';
import { SpotOwnerMenu } from './SpotOwnerMenu';
import * as styles from './SpotDetailPage.css';
import { SpotPhotoSlider } from './SpotPhotoSlider';

const formatDate = (iso: string) => toKst(iso).format('YYYY.MM.DD');

export function SpotDetailPage({ spotId }: { spotId: number }) {
  const router = useRouter();
  const { data: spot, error, isPending, refetch } = useSpotDetail(spotId);

  // 3km 밖 · 남의 삭제 · 숨김 밥자리는 없는 밥자리와 같아요 → ㉟
  if (error && extractApiStatus(error) === 404) notFound();

  const goBack = () => (window.history.length > 1 ? router.back() : router.replace('/'));

  return (
    <div className={styles.page}>
      <button type="button" className={styles.backButton} onClick={goBack} aria-label="뒤로 가기">
        <ChevronLeftIcon className={styles.backIcon} aria-hidden="true" />
      </button>
      {isPending ? (
        <SpotDetailSkeleton />
      ) : !spot ? (
        <div className={styles.error}>
          <ErrorState onRetry={() => void refetch()} />
        </div>
      ) : (
        <SpotDetailView spot={spot} />
      )}
    </div>
  );
}

function SpotDetailView({ spot }: { spot: GetFeedingSpotsSpotidResponseDto }) {
  const registered = formatDate(spot.createdAt);
  const period = spot.deletedAt
    ? `${registered} ~ ${formatDate(spot.deletedAt)} 운영`
    : `${registered} 등록`;

  return (
    <>
      <SpotPhotoSlider photos={spot.photos} alias={spot.alias} />
      {spot.isMine && !spot.deletedAt && <SpotOwnerMenu spot={spot} />}
      <div className={styles.content}>
        {spot.deletedAt && <Banner>{formatDate(spot.deletedAt)} 삭제된 밥자리입니다.</Banner>}
        {spot.view === 'OWNER_HIDDEN' && (
          <Banner>
            운영자가 숨긴 밥자리예요. 이웃 수호집사에게 보이지 않고, 급식 SOS를 요청할 수 없어요.
          </Banner>
        )}
        <div className={styles.heading}>
          <h1 className={styles.title}>{spot.alias}</h1>
          <p className={styles.meta}>
            {spot.isMine
              ? `${period}  ·  누적 ${spot.deletedAt ? '' : '급식 '}${spot.totalFeedCount}회`
              : `관리 집사: @${spot.authorNickname}  ·  누적 ${spot.totalFeedCount}회`}
          </p>
        </div>
        <hr className={styles.divider} />
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>상세 위치</h2>
          {/* 상세 주소는 작성자 응답에만 있어요. 이웃은 구 + 동만 (03 §6.4) */}
          <p className={styles.text}>{spot.address ?? spot.regionName}</p>
          <StaticMap
            lat={spot.lat}
            lng={spot.lng}
            className={styles.map}
            pin="🍚"
            pinClassName={styles.mapPin}
            ariaLabel={`${spot.alias} 위치`}
          />
        </section>
        {spot.memo && (
          <>
            <hr className={styles.divider} />
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>밥자리 메모</h2>
              <p className={styles.memo}>{spot.memo}</p>
            </section>
          </>
        )}
      </div>
      <SpotBottomAction spot={spot} />
    </>
  );
}

function Banner({ children }: { children: React.ReactNode }) {
  return (
    <p className={styles.banner}>
      <InformationCircleIcon className={styles.bannerIcon} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

function SpotDetailSkeleton() {
  return (
    <>
      <Skeleton height={360} />
      <div className={styles.content}>
        <Skeleton width={220} height={27} radius="r1_5" />
        <Skeleton width={180} height={18} radius="r1_5" />
        <Skeleton height={120} radius="r3" />
        <Skeleton height={70} radius="r3" />
      </div>
    </>
  );
}
