// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 밥자리 공유 함수에서 쓰는 타입
// 📍 이 파일: apps/server/src/feeding-spots/feeding-spots.types.ts
// 🔨 상태: canView · nearby 구현에 쓰는 타입(2026-12-22). 상세(2026-12-24) 타입 포함. 등록 타입은 해당 API 구현 때 추가한다.
// 📚 근거 — 03 §6.4(canView), §6.2(지도 밥자리 핀, 최대 300 · truncated), ERD feeding_spots
// ══════════════════════════════════════════════════════════════

/** canView가 판단에 쓰는 밥자리 칸. feeding_spots 테이블 컬럼 중 일부다. */
export interface SpotForView {
  id: number;
  authorId: number;
  lat: number;
  lng: number;
  isHiddenByAdmin: boolean;
  /** 소프트 삭제 시각. 삭제되지 않았으면 null */
  deletedAt: Date | null;
}

/** 상세가 읽는 밥자리 한 줄 */
export interface SpotRow extends SpotForView {
  alias: string;
  memo: string | null;
  regionName: string;
  address: string;
  totalFeedCount: number;
  createdAt: Date;
}

/** 지도에 보이는 화면 범위(남서·북동 모서리). 03 §6.2 '이 지역 재검색'이 넘겨준다. */
export interface MapBounds {
  swLat: number;
  swLng: number;
  neLat: number;
  neLng: number;
}

/** 지도 밥자리 핀 한 개. 이웃도 받는 응답이라 address는 넣지 않는다(03 §6.4). */
export interface SpotPin {
  id: number;
  lat: number;
  lng: number;
  /** 아직 아무도 수락하지 않은 급식 SOS(OPEN, 날짜가 오늘 이후)가 있으면 true */
  hasOpenSos: boolean;
}

/** nearby 결과. 화면 안에 상한보다 많으면 truncated가 true이다. */
export interface NearbySpots {
  pins: SpotPin[];
  truncated: boolean;
}

/** 새로 저장할 밥자리. feeding_spots의 칸과 같아요. */
export interface NewSpot {
  authorId: number;
  alias: string;
  memo: string | null;
  lat: number;
  lng: number;
  regionName: string;
  address: string;
}

/** 위치를 옮길 때 함께 바뀌는 칸 */
export interface SpotLocation {
  lat: number;
  lng: number;
  regionName: string;
  address: string;
}
