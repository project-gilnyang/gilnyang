// 👤 담당: C — 위치 선택 (정책 03 §6.6)
// 📍 이 파일: packages/map/src/components/LocationPicker/distance.ts
//
// 두 좌표 사이 거리(km)와 "기준점 중 하나라도 반경 안인가" 판단. 내부용(index.ts에서 내보내지 않음).
// ⚠️ 프론트 검사는 안내용이다. 저장할 때 서버도 3km를 다시 검사한다. (정책 03 §6.5)
// 💡 서버는 PostGIS(geography)로 재므로 구 · 지구 모델 차이로 경계에서 수십 m 달라질 수 있다.

export interface LatLng {
  lat: number;
  lng: number;
}

const EARTH_RADIUS_KM = 6371;

const toRad = (deg: number) => (deg * Math.PI) / 180;

/** 두 좌표 사이의 거리(km). Haversine 공식. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/**
 * 선택한 좌표가 허용 범위 안인지.
 * - radiusKm이 없으면 제한 없음(true). B `㊿-3` 마주친 위치
 * - radiusKm이 있으면 centers 중 하나라도 radiusKm 이하여야 한다. centers가 비어 있으면 false.
 */
export function isWithinRange(point: LatLng, radiusKm?: number, centers: LatLng[] = []): boolean {
  if (radiusKm === undefined) return true;
  return centers.some((center) => distanceKm(point, center) <= radiusKm);
}
