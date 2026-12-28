'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 위치 선택 (정책 03 §6.6)
// 📍 이 파일: packages/map/src/components/LocationPicker/LocationPicker.tsx
// 🔨 상태: 초안. Figma ㊿-1 `346:453` · ㊿-2 `346:494` · ㊿-3 `346:537`.
// 🔗 쓰는 곳: C 밥자리 등록·수정(radiusKm=3), B 마주친 위치 `㊿-3`(radiusKm 없음).
//
// 지도 가운데에 📍을 고정하고 지도를 움직여 위치를 고른다. 주소 검색은 없다.
// radiusKm이 있으면 centers(활동 동네 중심들) 중 하나라도 그 반경 안일 때만 확인할 수 있다(㊿-2는 배너 + 버튼 비활성).
//
// ⚠️ 클러스터 모듈 금지(KakaoMap과 같음).
// ⚠️ 프론트 3km 검사는 안내용이다. 서버가 저장할 때 다시 검사한다. (정책 03 §6.5)
//
// 💡 크기는 부모가 정한다. 화면 전체 높이를 주고 쓰는 것을 가정한다(부모에 height가 없으면 0).
// 💡 정책 props 표(radiusKm·centers·initial·onConfirm) 밖에 title·onClose·onPermissionDenied를 더했다. 팀 확인 필요.
// 💡 주소 변환(좌표 → 구+동)은 카카오 services 라이브러리가 필요하다. MapGate의 libraries에 'services'가
//    들어가기 전에는 주소를 못 가져와 확인 버튼이 계속 비활성이다. (승인 대기)
import { useCallback, useEffect, useRef, useState } from 'react';
import { Circle } from 'react-kakao-maps-sdk';
import { Button } from '@gilnyang/ui';
import { colors } from '@gilnyang/theme';

import { KakaoMap } from '../KakaoMap';
import { isWithinRange, type LatLng } from './distance';
import * as styles from './LocationPicker.css';

// 💡 처음 위치가 없을 때 쓰는 임시 기본 중심(서울시청). 정책에 값이 없어 제안한 값이다.
const FALLBACK_CENTER: LatLng = { lat: 37.5663, lng: 126.9779 };
// 💡 확대 수준(숫자가 클수록 멀리). 반경 3km 원이 화면 폭에 들어오게 7, 제한 없을 때는 동네가 보이게 3. 팀 확인 필요.
const RANGE_LEVEL = 7;
const FREE_LEVEL = 3;
const NOT_IN_RANGE_MESSAGE = '활동 동네 3km 안에서만 고를 수 있어요'; // ㊿-2 Figma 문구

export interface LocationPickerResult {
  lat: number;
  lng: number;
  /** `구 + 동` (시·도 제외). 예: `마포구 연남동` */
  regionName: string;
  /** 시트에 보여 준 주소 문구. 예: `서울 마포구 연남동 224-12 인근` */
  label: string;
}

export interface LocationPickerProps {
  /** 위쪽 제목. 밥자리는 `밥자리 위치`, 도감은 `마주친 위치`. */
  title: string;
  /** 없으면 제한 없음(B `㊿-3`). */
  radiusKm?: number;
  /** 반경 기준점(활동 동네 중심들). radiusKm이 있는데 비어 있으면 어디도 고를 수 없다. */
  centers?: LatLng[];
  /** 처음 위치. 없으면 임시 기본 중심. */
  initial?: LatLng;
  onConfirm: (result: LocationPickerResult) => void;
  /** 왼쪽 위 ✕. */
  onClose: () => void;
  /** `내 위치`를 눌렀는데 권한이 거부돼 있을 때. 부모가 `LocationPermissionSheet`(㊿)를 연다. */
  onPermissionDenied?: () => void;
  className?: string;
}

interface Resolved {
  /** 시트에 보여 줄 문구 (예: `서울 마포구 연남동 224-12 인근`) */
  label: string;
  regionName: string;
}

/** 좌표 → 지번 주소. services 라이브러리가 없거나 실패하면 null. */
function reverseGeocode(point: LatLng): Promise<Resolved | null> {
  // 💡 MapGate가 libraries: ['services']를 넘기기 전에는 kakao.maps.services가 없다.
  if (typeof kakao === 'undefined' || typeof kakao.maps.services === 'undefined') {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    new kakao.maps.services.Geocoder().coord2Address(point.lng, point.lat, (result, status) => {
      const first = result[0];
      if (status !== kakao.maps.services.Status.OK || !first) {
        resolve(null);
        return;
      }
      const { address_name, region_2depth_name, region_3depth_name } = first.address;
      // 💡 Figma: 번지가 있으면 `… 인근`, 동까지만 알 수 있으면 `… 일대`로 짐작한 것. 팀 확인 필요.
      const regionName = `${region_2depth_name} ${region_3depth_name}`.trim();
      resolve({ label: `${address_name} 인근`, regionName });
    });
  });
}

function CloseIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function MyLocationIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 9V6a2 2 0 012-2h3M15 4h3a2 2 0 012 2v3M20 15v3a2 2 0 01-2 2h-3M9 20H6a2 2 0 01-2-2v-3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function LocationPicker({
  title,
  radiusKm,
  centers,
  initial,
  onConfirm,
  onClose,
  onPermissionDenied,
  className,
}: LocationPickerProps) {
  // 지도의 center prop은 처음 한 번만 쓴다. 이후 이동은 map.panTo로 해서 prop과 싸우지 않는다.
  const [startCenter] = useState<LatLng>(initial ?? FALLBACK_CENTER);
  const mapRef = useRef<kakao.maps.Map | null>(null);
  // 카카오 스크립트는 MapGate가 불러온다. 지도가 만들어지기 전에는 kakao 전역이 없어 주소를 구하지 않는다.
  const [mapReady, setMapReady] = useState(false);

  // 지금 📍이 가리키는 좌표 (지도 움직임이 멈출 때마다 갱신)
  const [picked, setPicked] = useState<LatLng>(startCenter);
  // 주소 변환 결과. 어느 좌표에 대한 결과인지 함께 담아, picked와 다르면 "찾는 중"으로 본다.
  const [resolution, setResolution] = useState<{ point: LatLng; value: Resolved | null } | null>(
    null,
  );

  const readCenter = useCallback((map: kakao.maps.Map) => {
    const c = map.getCenter();
    const next = { lat: c.getLat(), lng: c.getLng() };
    // 같은 좌표면 상태를 바꾸지 않는다(불필요한 주소 요청·재렌더링 방지).
    setPicked((prev) => (prev.lat === next.lat && prev.lng === next.lng ? prev : next));
  }, []);

  // 💡 지도 SDK 래퍼는 콜백 모양이 바뀔 때마다 다시 연결하므로 useCallback으로 고정한다.
  const handleCreate = useCallback(
    (map: kakao.maps.Map) => {
      mapRef.current = map;
      setMapReady(true);
      readCenter(map);
    },
    [readCenter],
  );

  // 좌표가 바뀌면 주소를 다시 구한다. 늦게 온 이전 응답은 버린다.
  useEffect(() => {
    if (!mapReady) return;
    let cancelled = false;
    void reverseGeocode(picked).then((value) => {
      if (!cancelled) setResolution({ point: picked, value });
    });
    return () => {
      cancelled = true;
    };
  }, [mapReady, picked]);

  const resolving = resolution?.point !== picked;
  const resolved = resolving ? null : resolution.value;

  const inRange = isWithinRange(picked, radiusKm, centers);
  const canConfirm = inRange && !resolving && resolved !== null;

  const handleMyLocation = () => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        mapRef.current?.panTo(new kakao.maps.LatLng(coords.latitude, coords.longitude));
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) onPermissionDenied?.();
        // 💡 그 밖의 실패(시간 초과 등)는 안내 문구가 정책에 없어 아무것도 하지 않는다.
      },
    );
  };

  const handleConfirm = () => {
    if (!canConfirm || !resolved) return;
    onConfirm({ ...picked, regionName: resolved.regionName, label: resolved.label });
  };

  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')}>
      <div className={styles.mapArea}>
        <KakaoMap
          center={startCenter}
          level={radiusKm === undefined ? FREE_LEVEL : RANGE_LEVEL}
          onCreate={handleCreate}
          onIdle={readCenter}
        >
          {radiusKm !== undefined &&
            centers?.map((center) => (
              <Circle
                key={`${center.lat},${center.lng}`}
                center={center}
                radius={radiusKm * 1000}
                strokeWeight={2}
                strokeColor={colors.fg.brand}
                strokeOpacity={1}
                strokeStyle="dash"
                fillColor={colors.fg.brand}
                fillOpacity={0.1}
              />
            ))}
        </KakaoMap>

        <button type="button" className={styles.closeButton} onClick={onClose} aria-label="닫기">
          <CloseIcon />
        </button>
        <h2 className={styles.titleChip}>{title}</h2>
        {!inRange && (
          <p className={styles.banner} role="alert">
            {NOT_IN_RANGE_MESSAGE}
          </p>
        )}

        <div className={styles.pin} aria-hidden="true">
          <div className={styles.pinHead}>📍</div>
          <div className={styles.pinShadow} />
        </div>

        <button
          type="button"
          className={styles.myLocationButton}
          onClick={handleMyLocation}
          aria-label="내 위치로 이동"
        >
          <MyLocationIcon />
        </button>
      </div>

      <div className={styles.sheet}>
        <span className={styles.sheetLabel}>선택한 위치</span>
        <p
          className={[styles.sheetAddress, !resolved && styles.sheetAddressMuted]
            .filter(Boolean)
            .join(' ')}
          aria-live="polite"
        >
          {resolving ? '주소를 찾는 중…' : (resolved?.label ?? '주소를 불러오지 못했어요')}
        </p>
        <Button fullWidth disabled={!canConfirm} onClick={handleConfirm}>
          이 위치로 선택
        </Button>
      </div>
    </div>
  );
}
