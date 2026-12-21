// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 고양이 위치 흐리기 (남에게 정확한 좌표를 주지 않는다)
// 📍 이 파일: apps/server/src/cats/cat-location.ts
// 🔗 협력 및 연결 — cats.service.ts(상세), map/map.service.ts(C, 지도 핀).
// 📚 근거 — 02 §5.8, 03 §6.2.
//
// 지도를 약 500m 칸으로 나누고, 실제 위치 대신 같은 칸 안의 다른 점을 준다.
// 점의 자리는 고양이 id로만 정한다. 실제 위치를 섞으면 계산을 거꾸로 해서 알아낼 수 있다.
// ══════════════════════════════════════════════════════════════

import { createHash } from 'node:crypto';

/** 칸의 세로 크기(위도). 약 500m */
export const LOCATION_CELL_LAT = 0.0045;
/** 칸의 가로 크기(경도). 서울 기준 약 500m */
export const LOCATION_CELL_LNG = 0.0057;

export interface LatLng {
  lat: number;
  lng: number;
}

export interface LocationBounds {
  swLat: number;
  swLng: number;
  neLat: number;
  neLng: number;
}

/** id로 0 이상 1 미만의 값 두 개를 만든다. 같은 id는 항상 같은 값이다. */
function ratiosFromId(catId: number): { latRatio: number; lngRatio: number } {
  const hash = createHash('sha256').update(`cat:${catId}`).digest();
  return {
    latRatio: hash.readUInt32BE(0) / 2 ** 32,
    lngRatio: hash.readUInt32BE(4) / 2 ** 32,
  };
}

/** 남에게 보여 줄 흐린 좌표. 실제 위치와 같은 칸 안의 한 점이다. */
export function blurCatLocation(cat: { id: number } & LatLng): LatLng {
  const { latRatio, lngRatio } = ratiosFromId(cat.id);
  return {
    lat: (Math.floor(cat.lat / LOCATION_CELL_LAT) + latRatio) * LOCATION_CELL_LAT,
    lng: (Math.floor(cat.lng / LOCATION_CELL_LNG) + lngRatio) * LOCATION_CELL_LNG,
  };
}

/**
 * 화면 범위를 칸 경계까지 넓힌다.
 * 실제 좌표를 화면 범위 그대로 찾으면, 범위를 조금씩 좁혀 조회해서 정확한 위치를 알아낼 수 있다.
 */
export function expandBoundsToCells(bounds: LocationBounds): LocationBounds {
  return {
    swLat: Math.floor(bounds.swLat / LOCATION_CELL_LAT) * LOCATION_CELL_LAT,
    swLng: Math.floor(bounds.swLng / LOCATION_CELL_LNG) * LOCATION_CELL_LNG,
    neLat: (Math.floor(bounds.neLat / LOCATION_CELL_LAT) + 1) * LOCATION_CELL_LAT,
    neLng: (Math.floor(bounds.neLng / LOCATION_CELL_LNG) + 1) * LOCATION_CELL_LNG,
  };
}

export function isInBounds(point: LatLng, bounds: LocationBounds): boolean {
  return (
    point.lat >= bounds.swLat &&
    point.lat <= bounds.neLat &&
    point.lng >= bounds.swLng &&
    point.lng <= bounds.neLng
  );
}
