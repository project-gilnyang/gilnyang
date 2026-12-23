import { describe, expect, it } from 'vitest';

import {
  LOCATION_CELL_LAT,
  LOCATION_CELL_LNG,
  blurCatLocation,
  expandBoundsToCells,
  isInBounds,
} from './cat-location.js';

/** 칸의 남서쪽 꼭짓점에서 비율만큼 떨어진 실제 위치 */
function pointInCell(row: number, col: number, latRatio: number, lngRatio: number) {
  return {
    lat: (row + latRatio) * LOCATION_CELL_LAT,
    lng: (col + lngRatio) * LOCATION_CELL_LNG,
  };
}

const ROW = 15026;
const COL = 42325;

describe('blurCatLocation', () => {
  it('같은 고양이는 항상 같은 점이다', () => {
    const cat = { id: 81, lat: 37.566296980520846, lng: 126.97789403782667 };
    expect(blurCatLocation(cat)).toEqual(blurCatLocation({ ...cat }));
  });

  it('같은 칸 안에서는 실제 위치가 달라도 결과가 같다', () => {
    const results = [0.05, 0.5, 0.95].flatMap((a) =>
      [0.05, 0.5, 0.95].map((b) => blurCatLocation({ id: 81, ...pointInCell(ROW, COL, a, b) })),
    );
    for (const result of results) expect(result).toEqual(results[0]);
  });

  it('흐린 점은 실제 위치와 같은 칸 안에 있다', () => {
    for (let id = 1; id <= 500; id += 1) {
      const blurred = blurCatLocation({ id, ...pointInCell(ROW, COL, 0.5, 0.5) });
      expect(Math.floor(blurred.lat / LOCATION_CELL_LAT)).toBe(ROW);
      expect(Math.floor(blurred.lng / LOCATION_CELL_LNG)).toBe(COL);
    }
  });

  it('같은 자리의 고양이라도 id가 다르면 다른 점이다', () => {
    const point = pointInCell(ROW, COL, 0.5, 0.5);
    const keys = new Set(
      Array.from({ length: 100 }, (_, i) => {
        const { lat, lng } = blurCatLocation({ id: i + 1, ...point });
        return `${lat},${lng}`;
      }),
    );
    expect(keys.size).toBe(100);
  });
});

describe('expandBoundsToCells', () => {
  it('원래 범위를 포함하고 칸 경계에 맞춘다', () => {
    const sw = pointInCell(ROW, COL, 0.3, 0.3);
    const ne = pointInCell(ROW + 2, COL + 1, 0.6, 0.6);
    const expanded = expandBoundsToCells({
      swLat: sw.lat,
      swLng: sw.lng,
      neLat: ne.lat,
      neLng: ne.lng,
    });
    expect(expanded.swLat).toBeCloseTo(ROW * LOCATION_CELL_LAT, 9);
    expect(expanded.swLng).toBeCloseTo(COL * LOCATION_CELL_LNG, 9);
    expect(expanded.neLat).toBeCloseTo((ROW + 3) * LOCATION_CELL_LAT, 9);
    expect(expanded.neLng).toBeCloseTo((COL + 2) * LOCATION_CELL_LNG, 9);
  });

  it('칸 안에서 범위를 아무리 좁혀도 찾는 범위는 같다', () => {
    const boundsAt = (ratio: number) => {
      const sw = pointInCell(ROW, COL, ratio, ratio);
      const ne = pointInCell(ROW, COL, ratio + 0.01, ratio + 0.01);
      return expandBoundsToCells({ swLat: sw.lat, swLng: sw.lng, neLat: ne.lat, neLng: ne.lng });
    };
    expect(boundsAt(0.1)).toEqual(boundsAt(0.8));
  });
});

describe('isInBounds', () => {
  it('범위 안의 점만 true다', () => {
    const bounds = { swLat: 37, swLng: 126, neLat: 38, neLng: 127 };
    expect(isInBounds({ lat: 37.5, lng: 126.5 }, bounds)).toBe(true);
    expect(isInBounds({ lat: 38.1, lng: 126.5 }, bounds)).toBe(false);
    expect(isInBounds({ lat: 37.5, lng: 125.9 }, bounds)).toBe(false);
  });
});
