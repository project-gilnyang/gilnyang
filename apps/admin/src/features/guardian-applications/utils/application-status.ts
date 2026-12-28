import type { GetAdminGuardianApplicationResponseDto as Application } from '@gilnyang/api/admin';

export type ApplicationStatus = Application['status'];
export const statusLabel = {
  PENDING: '심사 중',
  APPROVED: '승인',
  REJECTED: '반려',
} satisfies Record<ApplicationStatus, string>;

export const previousCountLabel = (count: number) =>
  count > 0 ? `${count.toLocaleString('ko-KR')}건` : null;

// 이미 수호집사인 경우도 심사 중이면 두 버튼을 유지한다. 승인 가능 여부는 D가 판단한다.
export function applicationState({
  status,
  isAlreadyGuardian,
}: Pick<Application, 'status' | 'isAlreadyGuardian'>) {
  return {
    showActions: status === 'PENDING',
    guardianLabel: isAlreadyGuardian ? '이미 수호집사' : null,
    role: isAlreadyGuardian ? '수호집사' : '집사',
  };
}
