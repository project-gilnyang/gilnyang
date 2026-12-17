// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 밥자리 공유 함수에서 쓰는 타입
// 📍 이 파일: apps/server/src/feeding-spots/feeding-spots.types.ts
// 🔨 상태: 스텁용 최소 타입. 실제 구현(2주차) 때 필요한 필드를 더하거나 Prisma 타입으로 바꿔요.
// 📚 근거 — 03 §6.4(canView), §6.2(지도 밥자리 핀), ERD feeding_spots
// ══════════════════════════════════════════════════════════════

/** canView가 판단에 쓰는 밥자리 칸. feeding_spots 테이블 컬럼 중 일부예요. */
export interface SpotForView {
  id: number;
  authorId: number;
  lat: number;
  lng: number;
  isHiddenByAdmin: boolean;
  /** 소프트 삭제 시각. 삭제되지 않았으면 null */
  deletedAt: Date | null;
}

/** 지도에 보이는 화면 범위(남서·북동 모서리). 03 §6.2 '이 지역 재검색'이 넘겨요. */
export interface MapBounds {
  swLat: number;
  swLng: number;
  neLat: number;
  neLng: number;
}

/** 지도 밥자리 핀 한 개. 💡 응답에 넣을 필드는 2주차 구현 때 정해요(이웃 응답에는 address 없음). */
export interface SpotPin {
  id: number;
  lat: number;
  lng: number;
}
