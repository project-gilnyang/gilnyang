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
