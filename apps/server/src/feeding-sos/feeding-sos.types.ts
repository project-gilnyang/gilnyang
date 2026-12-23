/** SOS 마감 이유. contract.prisma SosCloseReason과 같은 값 */
export type SosCloseReason = 'OWNER_CLOSED' | 'SPOT_DELETED' | 'ADMIN_ACTION';

export type SpotSosView =
  | 'OWNER_HIDDEN'
  | 'OWNER_NO_SOS'
  | 'OWNER_OPEN'
  | 'OWNER_ACCEPTED'
  | 'NEIGHBOR_OPEN'
  | 'NEIGHBOR_MINE_ACCEPTED'
  | 'NEIGHBOR_MINE_COMPLETED'
  | 'NEIGHBOR_OTHER'
  | 'NEIGHBOR_NO_SOS';

export type SosStatus = 'OPEN' | 'ACCEPTED' | 'COMPLETED' | 'CLOSED' | 'EXPIRED';

export type SosTimeSlot = 'MORNING' | 'AFTERNOON' | 'EVENING' | 'ANY';

export interface SpotSosViewResult {
  view: SpotSosView;
  sos: {
    id: number;
    status: SosStatus;
    /** 대상일, KST 날짜 'YYYY-MM-DD' */
    targetDate: string;
    timeSlot: SosTimeSlot;
  } | null;
}

/** SOS 상세를 보는 사람이 이 SOS에서 누구인가요? (정책 04 §6.11 화면 분기) */
export type SosViewerRole = 'REQUESTER' | 'ACCEPTOR' | 'NEIGHBOR';

/** SOS API 7개가 공통으로 돌려주는 SOS 상세. 시각은 KST(+09:00). */
/** SOS 상세의 밥자리 카드에 쓰는 DB 값 (삭제된 밥자리도 읽음) */
export interface SpotForSosDetail {
  alias: string;
  authorId: number;
  regionName: string;
  address: string;
  lat: number;
  lng: number;
  isHiddenByAdmin: boolean;
  deletedAt: Date | null;
}

/**
 * 밥자리 카드 상태 (Figma ⑦-1 · ⑰ 카드 / ㊱ `삭제된 밥자리` / ㊱-1 `볼 수 없는 밥자리`)
 * - DELETED: 삭제됨 / HIDDEN: 운영자 숨김(작성자 본인은 VISIBLE로 봐요)
 */
export type SosSpotState = 'VISIBLE' | 'DELETED' | 'HIDDEN';

export interface SosDetailSpot {
  id: number;
  alias: string;
  state: SosSpotState;
  /** 구+동. VISIBLE일 때만, 아니면 null */
  regionName: string | null;
  /** 상세 주소. 정책 03 §6.4: 작성자(요청자)에게만, 이웃 · 수락자는 null */
  address: string | null;
  /** 정확한 좌표. 정책 03 §6.4: canView 통과한 이웃에게도 줌. VISIBLE일 때만 */
  lat: number | null;
  lng: number | null;
  /** 첫 번째 사진의 5분 서명 URL. VISIBLE이 아니거나 사진이 없으면 null */
  imageUrl: string | null;
}

export interface SosDetail {
  id: number;
  spot: SosDetailSpot;
  /** 제목 줄 `닉네임 님의 급식 SOS 요청`. 닉네임이 없으면 빈 문자열 */
  requesterNickname: string;
  /** 수락자 닉네임 (⑧-2 · ⑱ · ⑲). 수락자가 없으면 null, 닉네임이 없으면 빈 문자열 */
  acceptorNickname: string | null;
  /** 대상일, KST 날짜 'YYYY-MM-DD' */
  targetDate: string;
  timeSlot: SosTimeSlot;
  memo: string;
  status: SosStatus;
  closeReason: SosCloseReason | null;
  viewerRole: SosViewerRole;
  acceptedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}
