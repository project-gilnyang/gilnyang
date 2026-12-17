// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 밥자리 화면용 SOS view 판단 (순수 함수)
// 📍 이 파일: apps/server/src/feeding-sos/spot-sos-view.ts
// 🔨 상태: decideSpotSosView 구현(2026-12-17). 리포지토리 읽기·서비스 연결은 미구현.
// 🔗 협력 및 연결 — feeding-sos.service.ts(getSpotSosView가 부름), feeding-sos.types.ts
// 📚 근거 — 04 §6.12 밥자리 화면용 SOS 정보, 03 §6.9 상세 아래쪽 버튼, 04 §6.9 ⑳-2
// ══════════════════════════════════════════════════════════════
//
// DB·날짜 계산 없이, 이미 읽어 온 값만 보고 view를 골라요.
// - "활성 SOS"(OPEN·ACCEPTED)는 밥자리당 최대 1개예요 (DB 부분 유니크 인덱스).
// - "오늘 완료"는 completedAt이 오늘(KST)인 COMPLETED예요. 거르는 건 리포지토리가 해요.
//   완료 뒤 새 SOS를 만들어 그것도 오늘 완료될 수 있어서 배열로 받아요.

import type {
  SosStatus,
  SosTimeSlot,
  SpotSosView,
  SpotSosViewResult,
} from './feeding-sos.types.js';

/** 판단에 필요한 밥자리 칸 (C 테이블, 읽기만 해요) */
export interface SpotForSosView {
  authorId: number;
  isHiddenByAdmin: boolean;
}

/** 판단에 필요한 SOS 칸 */
export interface SosForView {
  id: number;
  status: SosStatus;
  /** 대상일, KST 날짜 'YYYY-MM-DD' */
  targetDate: string;
  timeSlot: SosTimeSlot;
  acceptedByUserId: number | null;
}

/** 정책 04 §6.12 — 밥자리 화면 아래 버튼을 정할 view를 골라요. */
export function decideSpotSosView(
  viewerId: number,
  spot: SpotForSosView,
  activeSos: SosForView | null,
  completedToday: SosForView[],
): SpotSosViewResult {
  // ── 작성자 ─────────────────────────────────────────────
  if (viewerId === spot.authorId) {
    // 숨기면 C가 closeActiveBySpot(ADMIN_ACTION)으로 활성 SOS를 마감하므로 보통 activeSos도 없어요.
    if (spot.isHiddenByAdmin) return result('OWNER_HIDDEN', null);
    if (activeSos === null) return result('OWNER_NO_SOS', null);
    if (activeSos.status === 'OPEN') return result('OWNER_OPEN', activeSos);
    return result('OWNER_ACCEPTED', activeSos);
  }

  // ── 이웃: 활성 SOS를 먼저 봐요 (⑳-2와 같은 우선순위) ────────
  if (activeSos !== null) {
    if (activeSos.status === 'OPEN') return result('NEIGHBOR_OPEN', activeSos);
    if (activeSos.acceptedByUserId === viewerId) {
      return result('NEIGHBOR_MINE_ACCEPTED', activeSos);
    }
    return result('NEIGHBOR_OTHER', activeSos);
  }

  // ── 이웃: 활성 SOS가 없으면 오늘 완료된 것을 봐요 (내 것 먼저) ──
  const mine = completedToday.find((sos) => sos.acceptedByUserId === viewerId);
  if (mine) return result('NEIGHBOR_MINE_COMPLETED', mine);

  const other = completedToday[0];
  if (other) return result('NEIGHBOR_OTHER', other);

  return result('NEIGHBOR_NO_SOS', null);
}

/** 응답에는 4칸만 담아요. 수락자 id(acceptedByUserId)는 화면에 내보내지 않아요. */
function result(view: SpotSosView, sos: SosForView | null): SpotSosViewResult {
  if (sos === null) return { view, sos: null };
  return {
    view,
    sos: { id: sos.id, status: sos.status, targetDate: sos.targetDate, timeSlot: sos.timeSlot },
  };
}
