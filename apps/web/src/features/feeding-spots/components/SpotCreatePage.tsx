'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 밥자리 등록 화면
// 📍 이 파일: apps/web/src/features/feeding-spots/components/SpotCreatePage.tsx
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — hooks/useSpotCreate.ts, B PhotoUploader, E useCharLimit, @gilnyang/map
// 📚 근거 — 03 §6.5 · §6.6, Figma ㊷ `178:274` · ㊸ `178:324`
// ══════════════════════════════════════════════════════════════
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { MapPinIcon } from '@heroicons/react/24/solid';

import { useGetMe } from '@gilnyang/api/user';
import {
  LocationPermissionSheet,
  LocationPicker,
  StaticMap,
  type LocationPickerResult,
} from '@gilnyang/map';
import { DISTANCE, PHOTO_COUNT, TEXT_LENGTH } from '@gilnyang/shared';
import { Button, enqueueSnackbar, useCharLimit } from '@gilnyang/ui';

import { PhotoUploader } from '@/components/PhotoUploader';

import { useActivityCenters, useSpotCreate } from '../hooks/useSpotCreate';
import * as styles from './SpotCreatePage.css';

const CENTERS_FAILED_MESSAGE = '활동 동네를 불러오지 못했어요. 다시 눌러 주세요.';

export function SpotCreatePage() {
  const router = useRouter();
  const me = useGetMe({ query: { staleTime: 60_000 } });
  const isGuardian = me.data?.role === 'GUARDIAN_BUTLER';
  const { centers, isError: isCentersError, refetch } = useActivityCenters(isGuardian);
  const { mutate, isPending, isSuccess } = useSpotCreate();

  const [imageKeys, setImageKeys] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [alias, setAlias] = useState('');
  const [memo, setMemo] = useState('');
  const [location, setLocation] = useState<LocationPickerResult | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isPermissionOpen, setIsPermissionOpen] = useState(false);

  const aliasLimit = useCharLimit<HTMLInputElement>({
    max: TEXT_LENGTH.spotAlias.max,
    value: alias,
    onChange: setAlias,
  });
  const memoLimit = useCharLimit<HTMLTextAreaElement>({
    max: TEXT_LENGTH.spotMemo.max,
    value: memo,
    onChange: setMemo,
  });

  // 수호집사만 등록할 수 있어요. 집사는 승급 안내가 있는 돌봄 탭으로 보내요.
  const isButler = me.data !== undefined && !isGuardian;
  useEffect(() => {
    if (isButler) router.replace('/care-logs');
  }, [isButler, router]);

  const isFilled = imageKeys.length > 0 && alias.trim().length > 0 && location !== null;
  const canSubmit = isGuardian && isFilled && !isUploading && !isPending && !isSuccess;

  const openPicker = () => {
    if (centers) {
      setIsPickerOpen(true);
    } else if (isCentersError) {
      enqueueSnackbar(CENTERS_FAILED_MESSAGE);
      void refetch();
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit || !location) return;
    mutate({
      data: {
        alias: alias.trim(),
        memo: memo.trim() || null,
        lat: location.lat,
        lng: location.lng,
        imageKeys,
      },
    });
  };

  const close = () => (window.history.length > 1 ? router.back() : router.replace('/care-logs'));

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button type="button" className={styles.closeButton} onClick={close} aria-label="닫기">
          <XMarkIcon className={styles.closeIcon} aria-hidden="true" />
        </button>
        <h1 className={styles.title}>밥자리 등록</h1>
      </header>

      <form className={styles.form} onSubmit={handleSubmit}>
        <section className={styles.section}>
          <h2 className={styles.label}>1. 밥자리 사진 (필수 · 1~3장)</h2>
          <p className={styles.description}>첫 번째 사진이 돌봄 탭 카드의 대표 사진이 돼요.</p>
          <PhotoUploader
            maxCount={PHOTO_COUNT.feedingSpot.max}
            purpose="FEEDING_SPOT"
            showRepresentative
            onChange={setImageKeys}
            onUploadingChange={setIsUploading}
            onError={enqueueSnackbar}
            disabled={isPending}
          />
        </section>

        <section className={styles.section}>
          <label htmlFor="spot-alias" className={styles.label}>
            2. 밥자리 별칭 (필수)
          </label>
          <div className={styles.aliasField}>
            <input
              id="spot-alias"
              type="text"
              className={styles.aliasInput}
              placeholder="예) 연남동 화단 뒤편 급식소"
              {...aliasLimit.inputProps}
            />
            <span className={styles.counter}>
              ({aliasLimit.count}/{aliasLimit.max})
            </span>
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.label}>3. 상세 위치 (필수)</h2>
          <p className={styles.description}>
            활동 동네 반경 {DISTANCE.activityRadiusKm}km 안에서만 등록할 수 있어요.
          </p>
          {location ? (
            <StaticMap
              lat={location.lat}
              lng={location.lng}
              className={styles.map}
              ariaLabel="선택한 밥자리 위치"
              onClick={openPicker}
              actionLabel="위치 바꾸기"
            />
          ) : (
            <button type="button" className={styles.emptyMap} onClick={openPicker}>
              <span className={styles.emptyHint}>지도를 눌러 핀을 꽂아 주세요</span>
            </button>
          )}
          <p className={location ? styles.address : styles.addressEmpty}>
            <MapPinIcon className={styles.addressIcon} aria-hidden="true" />
            <span>{location?.label ?? '선택한 위치의 주소가 여기에 표시돼요'}</span>
          </p>
        </section>

        <section className={styles.section}>
          <label htmlFor="spot-memo" className={styles.label}>
            4. 밥자리 메모 (선택)
          </label>
          <div className={styles.memoField}>
            <textarea
              id="spot-memo"
              className={styles.memoInput}
              placeholder="급여 위치, 자주 오는 고양이, 주의사항 등을 적어 주세요"
              {...memoLimit.inputProps}
            />
            <span className={styles.counter}>
              ({memoLimit.count}/{memoLimit.max})
            </span>
          </div>
        </section>

        <div className={styles.footer}>
          {!isFilled && (
            <p className={styles.footerHint}>사진, 별칭, 위치를 입력하면 등록할 수 있어요.</p>
          )}
          <Button type="submit" size="lg" fullWidth disabled={!canSubmit}>
            등록하기
          </Button>
        </div>
      </form>

      {isPickerOpen && centers && (
        <div className={styles.pickerOverlay}>
          <LocationPicker
            title="밥자리 위치"
            radiusKm={DISTANCE.activityRadiusKm}
            centers={centers}
            initial={location ?? centers[0]}
            onConfirm={(picked) => {
              setLocation(picked);
              setIsPickerOpen(false);
            }}
            onClose={() => setIsPickerOpen(false)}
            onPermissionDenied={() => setIsPermissionOpen(true)}
          />
        </div>
      )}
      <LocationPermissionSheet open={isPermissionOpen} onClose={() => setIsPermissionOpen(false)} />
    </div>
  );
}
