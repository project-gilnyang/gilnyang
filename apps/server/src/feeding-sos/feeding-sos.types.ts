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
export interface SosDetail {
  id: number;
  spot: { id: number; alias: string };
  /** 제목 줄 `닉네임 님의 급식 SOS 요청`. 닉네임이 없으면 빈 문자열 */
  requesterNickname: string;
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
