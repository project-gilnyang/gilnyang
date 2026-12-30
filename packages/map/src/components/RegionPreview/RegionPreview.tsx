// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 동네 3km 미리보기 지도
// 📍 이 파일: packages/map/src/components/RegionPreview/RegionPreview.tsx
// 🔗 협력 및 연결 — web NeighborhoodSearch가 사용. KakaoMap 위에 동네 중심과 반경 원을 그린다.
// 📚 근거 — 03 §6.12 (3km 미리보기).
// ══════════════════════════════════════════════════════════════
'use client';

import { Circle, CustomOverlayMap } from 'react-kakao-maps-sdk';
import { colors } from '@gilnyang/theme';

import { KakaoMap } from '../KakaoMap';
import * as styles from './RegionPreview.css';

/** 3km 원 전체가 240px 높이 안에 들어오는 확대 수준 */
const PREVIEW_LEVEL = 8;
/** 위도 1도의 대략적인 거리(m). 원 위쪽에 이름표를 놓는 데만 쓴다. */
const METERS_PER_LAT_DEGREE = 111_320;

export interface RegionPreviewProps {
  /** 동네 중심 */
  center: { lat: number; lng: number };
  radiusKm?: number;
  className?: string;
}

export function RegionPreview({ center, radiusKm = 3, className }: RegionPreviewProps) {
  const radius = radiusKm * 1000;
  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')}>
      <KakaoMap center={center} level={PREVIEW_LEVEL} draggable={false} zoomable={false}>
        <Circle
          center={center}
          radius={radius}
          strokeWeight={2}
          strokeColor={colors.fg.brand}
          strokeOpacity={1}
          fillColor={colors.fg.brand}
          fillOpacity={0.1}
        />
        <CustomOverlayMap position={center}>
          <div className={styles.dot} />
        </CustomOverlayMap>
        <CustomOverlayMap
          position={{ lat: center.lat + radius / METERS_PER_LAT_DEGREE, lng: center.lng }}
        >
          <div className={styles.badge}>반경 {radiusKm}km</div>
        </CustomOverlayMap>
      </KakaoMap>
    </div>
  );
}
