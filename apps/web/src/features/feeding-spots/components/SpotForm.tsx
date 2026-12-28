'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 밥자리 등록 · 수정 공용 폼
// 📍 이 파일: apps/web/src/features/feeding-spots/components/SpotForm.tsx
// 🔨 상태: 구현(2026-12-28) — 등록 화면에서 분리
// 🔗 협력 및 연결 — SpotCreatePage.tsx · SpotEditPage.tsx, B PhotoUploader, E useCharLimit, @gilnyang/map
// 📚 근거 — 03 §6.5 ~ §6.7, Figma ㊷ `178:274` · ㊸ `178:324` · ㊹ `178:383` · ㊹-1 `180:303`
// ══════════════════════════════════════════════════════════════
import { useState, type FormEvent } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { MapPinIcon } from '@heroicons/react/24/solid';

import {
  LocationPermissionSheet,
  LocationPicker,
  StaticMap,
  type LocationPickerResult,
} from '@gilnyang/map';
import { DISTANCE, PHOTO_COUNT, TEXT_LENGTH } from '@gilnyang/shared';
import { Button, enqueueSnackbar, useCharLimit } from '@gilnyang/ui';

import { PhotoUploader, type PhotoUploaderProps } from '@/components/PhotoUploader';

import { useActivityCenters } from '../hooks/useSpotCreate';
import * as styles from './SpotForm.css';

const CENTERS_FAILED_MESSAGE = '활동 동네를 불러오지 못했어요. 다시 눌러 주세요.';

export interface SpotFormValues {
  alias: string;
  memo: string;
  imageKeys: string[];
  location: LocationPickerResult;
  /** 위치를 새로 골랐는지(수정 화면은 옮겼을 때만 좌표를 보내요) */
  moved: boolean;
}

export interface SpotFormProps {
  title: string;
  submitLabel: string;
  /** 처음 채울 값. 처음 한 번만 읽어요. */
  initial: {
    alias: string;
    memo: string;
    photos: NonNullable<PhotoUploaderProps['initialPhotos']>;
    location: LocationPickerResult | null;
  };
  /** 버튼 위 안내. null이면 보이지 않아요. */
  footerHint: (isFilled: boolean) => string | null;
  /** ㊹-1 진행 중 SOS가 있으면 위치를 바꿀 수 없어요. */
  locationLocked?: boolean;
  /** 수호집사인지 확인되기 전에는 false */
  enabled: boolean;
  busy: boolean;
  onSubmit: (values: SpotFormValues) => void;
  onClose: () => void;
}

export function SpotForm({
  title,
  submitLabel,
  initial,
  footerHint,
  locationLocked = false,
  enabled,
  busy,
  onSubmit,
  onClose,
}: SpotFormProps) {
  const { centers, isError: isCentersError, refetch } = useActivityCenters(enabled);

  const [imageKeys, setImageKeys] = useState<string[]>(() => initial.photos.map(({ key }) => key));
  const [isUploading, setIsUploading] = useState(false);
  const [alias, setAlias] = useState(initial.alias);
  const [memo, setMemo] = useState(initial.memo);
  const [picked, setPicked] = useState<LocationPickerResult | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isPermissionOpen, setIsPermissionOpen] = useState(false);

  const moved = locationLocked ? null : picked;
  const location = moved ?? initial.location;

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

  const isFilled = imageKeys.length > 0 && alias.trim().length > 0 && location !== null;
  const canSubmit = enabled && isFilled && !isUploading && !busy;
  const hint = footerHint(isFilled);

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
    onSubmit({
      alias: alias.trim(),
      memo: memo.trim(),
      imageKeys,
      location,
      moved: moved !== null,
    });
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button type="button" className={styles.closeButton} onClick={onClose} aria-label="닫기">
          <XMarkIcon className={styles.closeIcon} aria-hidden="true" />
        </button>
        <h1 className={styles.title}>{title}</h1>
      </header>

      <form className={styles.form} onSubmit={handleSubmit}>
        <section className={styles.section}>
          <h2 className={styles.label}>1. 밥자리 사진 (필수 · 1~3장)</h2>
          <p className={styles.description}>첫 번째 사진이 돌봄 탭 카드의 대표 사진이 돼요.</p>
          <PhotoUploader
            maxCount={PHOTO_COUNT.feedingSpot.max}
            purpose="FEEDING_SPOT"
            showRepresentative
            initialPhotos={initial.photos}
            onChange={setImageKeys}
            onUploadingChange={setIsUploading}
            onError={enqueueSnackbar}
            disabled={busy}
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
            {locationLocked
              ? '진행 중인 SOS가 있어 위치는 바꿀 수 없어요.'
              : `활동 동네 반경 ${DISTANCE.activityRadiusKm}km 안에서만 등록할 수 있어요.`}
          </p>
          {location ? (
            <StaticMap
              lat={location.lat}
              lng={location.lng}
              className={locationLocked ? styles.lockedMap : styles.map}
              ariaLabel="선택한 밥자리 위치"
              {...(locationLocked ? {} : { onClick: openPicker, actionLabel: '위치 바꾸기' })}
            />
          ) : (
            <button type="button" className={styles.emptyMap} onClick={openPicker}>
              <span className={styles.emptyHint}>지도를 눌러 핀을 꽂아 주세요</span>
            </button>
          )}
          <p
            className={
              locationLocked
                ? styles.lockedAddress
                : location
                  ? styles.address
                  : styles.addressEmpty
            }
          >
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
          {hint && <p className={styles.footerHint}>{hint}</p>}
          <Button type="submit" size="lg" fullWidth disabled={!canSubmit}>
            {submitLabel}
          </Button>
        </div>
      </form>

      {isPickerOpen && centers && !locationLocked && (
        <div className={styles.pickerOverlay}>
          <LocationPicker
            title="밥자리 위치"
            radiusKm={DISTANCE.activityRadiusKm}
            centers={centers}
            initial={location ?? centers[0]}
            onConfirm={(result) => {
              setPicked(result);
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
