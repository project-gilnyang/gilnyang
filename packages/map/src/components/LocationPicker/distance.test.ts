// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 위치 선택 거리 계산 테스트 (Vitest)
// 📍 이 파일: packages/map/src/components/LocationPicker/distance.test.ts
// 📚 근거 — 03 §6.5(활동 동네 3km), 03 §6.6(LocationPicker).
//
// 실행: pnpm --filter @gilnyang/map test  (CI는 turbo run test로 함께 실행)
// 화면 안내용 검사만 다룬다. 저장 때의 서버(PostGIS) 검사와의 경계 차이는 확인하지 않는다.
import { describe, expect, it } from 'vitest';

import { distanceKm, isWithinRange, type LatLng } from './distance';

/** 반지름 6371km 구에서 위도 1도의 길이(km). */
const KM_PER_LAT_DEGREE = (6371 * Math.PI) / 180;

const SEOUL: LatLng = { lat: 37.5665, lng: 126.978 };
const BUSAN: LatLng = { lat: 35.1796, lng: 129.0756 };

/** 기준점에서 정북으로 km만큼 떨어진 점. */
const north = (from: LatLng, km: number): LatLng => ({
  lat: from.lat + km / KM_PER_LAT_DEGREE,
  lng: from.lng,
});

describe('distanceKm', () => {
  it('같은 점은 0이다', () => {
    expect(distanceKm(SEOUL, SEOUL)).toBe(0);
  });

  it('위도 1도 차이는 약 111.2km다', () => {
    expect(distanceKm({ lat: 37, lng: 127 }, { lat: 38, lng: 127 })).toBeCloseTo(111.2, 1);
  });

  it('경도 1도 차이는 위도가 높을수록 짧다', () => {
    // 위도 60도에서는 적도의 약 절반(cos 60°)
    const atEquator = distanceKm({ lat: 0, lng: 0 }, { lat: 0, lng: 1 });
    const at60 = distanceKm({ lat: 60, lng: 0 }, { lat: 60, lng: 1 });
    expect(at60 / atEquator).toBeCloseTo(0.5, 3);
  });

  it('두 점의 순서를 바꿔도 같다', () => {
    expect(distanceKm(SEOUL, BUSAN)).toBeCloseTo(distanceKm(BUSAN, SEOUL), 10);
  });
});

describe('isWithinRange', () => {
  it('반경이 없으면 동네와 상관없이 통과한다', () => {
    expect(isWithinRange(SEOUL)).toBe(true);
    expect(isWithinRange(SEOUL, undefined, [BUSAN])).toBe(true);
  });

  it('반경은 있는데 동네가 없으면 거절한다', () => {
    expect(isWithinRange(SEOUL, 3)).toBe(false);
    expect(isWithinRange(SEOUL, 3, [])).toBe(false);
  });

  it('2.99km는 통과하고 3.01km는 거절한다', () => {
    expect(isWithinRange(north(SEOUL, 2.99), 3, [SEOUL])).toBe(true);
    expect(isWithinRange(north(SEOUL, 3.01), 3, [SEOUL])).toBe(false);
  });

  it('거리와 반경이 같으면 통과한다', () => {
    // 소수 오차를 피하려고 계산한 거리를 그대로 반경으로 쓴다
    const point = north(SEOUL, 3);
    expect(isWithinRange(point, distanceKm(point, SEOUL), [SEOUL])).toBe(true);
  });

  it('동네 2곳 중 한 곳만 반경 안이어도 통과한다', () => {
    const point = north(SEOUL, 1);
    expect(isWithinRange(point, 3, [BUSAN, SEOUL])).toBe(true);
    expect(isWithinRange(point, 3, [SEOUL, BUSAN])).toBe(true);
  });

  it('동네 2곳 모두 반경 밖이면 거절한다', () => {
    expect(isWithinRange(north(SEOUL, 5), 3, [SEOUL, BUSAN])).toBe(false);
  });
});
