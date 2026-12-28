'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 밥자리 수정 화면
// 📍 이 파일: apps/web/src/features/feeding-spots/components/SpotEditPage.tsx
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — SpotForm.tsx, hooks/useSpotUpdate.ts, hooks/useSpotDetail.ts
// 📚 근거 — 03 §6.7, Figma ㊹ `178:383` · ㊹-1 `180:303`
// ══════════════════════════════════════════════════════════════
import { useEffect } from 'react';
import { notFound, useRouter } from 'next/navigation';

import { ErrorState, Skeleton } from '@gilnyang/ui';

import { extractApiStatus } from '../api-error';
import { useSpotDetail } from '../hooks/useSpotDetail';
import { useSpotUpdate } from '../hooks/useSpotUpdate';
import { SpotForm } from './SpotForm';
import * as styles from './SpotForm.css';

export function SpotEditPage({ spotId }: { spotId: number }) {
  const router = useRouter();
  // 사진 URL은 5분 뒤 만료되고 SOS 상태도 바뀔 수 있어 들어올 때 새로 읽어요.
  const { data: spot, error, isFetchedAfterMount, refetch } = useSpotDetail(spotId, 'always');
  const detailPath = `/feeding-spots/${spotId}`;
  const leave = () => (window.history.length > 1 ? router.back() : router.replace(detailPath));
  const { mutate, isPending, isSuccess } = useSpotUpdate({ onSaved: leave });

  // 남의 밥자리 · 삭제한 밥자리는 수정할 수 없어 상세로 보내요.
  const readOnly = spot !== undefined && (!spot.isMine || spot.isDeleted);
  useEffect(() => {
    if (readOnly) router.replace(detailPath);
  }, [readOnly, router, detailPath]);

  if (error && extractApiStatus(error) === 404) notFound();

  if (!spot || !isFetchedAfterMount || readOnly) {
    return (
      <div className={styles.page}>
        {error && !spot ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : (
          <div className={styles.form}>
            <Skeleton height={80} radius="r3" />
            <Skeleton height={48} radius="r3" />
            <Skeleton height={160} radius="r4" />
            <Skeleton height={120} radius="r3" />
          </div>
        )}
      </div>
    );
  }

  const imageKeys = spot.imageKeys ?? [];

  return (
    <SpotForm
      title="밥자리 수정"
      submitLabel="수정 완료"
      initial={{
        alias: spot.alias,
        memo: spot.memo ?? '',
        photos: imageKeys.map((key, index) => ({ key, url: spot.photos[index] ?? '' })),
        location: {
          lat: spot.lat,
          lng: spot.lng,
          regionName: spot.regionName,
          label: spot.address ?? spot.regionName,
        },
      }}
      footerHint={() => '수정해도 지난 급식 기록은 그대로 남아요.'}
      locationLocked={spot.view === 'OWNER_OPEN' || spot.view === 'OWNER_ACCEPTED'}
      enabled
      busy={isPending || isSuccess}
      onClose={leave}
      onSubmit={({ alias, memo, imageKeys: keys, location, moved }) =>
        mutate({
          spotId,
          data: {
            alias,
            memo,
            imageKeys: keys,
            ...(moved ? { lat: location.lat, lng: location.lng } : {}),
          },
        })
      }
    />
  );
}
