import type { ListParams } from './application-params';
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

export function providerLabel(provider: string | null) {
  switch (provider) {
    case 'kakao':
      return '카카오';
    case 'naver':
      return '네이버';
    case 'dev':
      return '개발용';
    default:
      return provider ?? '-';
  }
}
export function listLabels({ status, q }: ListParams) {
  return {
    empty:
      status === 'PENDING' && !q
        ? '심사 중인 승급 신청이 없어요.'
        : '조건에 맞는 승급 신청이 없어요.',
    order:
      status === 'PENDING'
        ? '먼저 들어온 신청이 위에 있어요.'
        : status === 'ALL'
          ? '최근 들어온 신청이 위에 있어요.'
          : '최근 처리한 신청이 위에 있어요.',
  };
}
export function showGuardianChip(row: Pick<Application, 'status' | 'isAlreadyGuardian'>) {
  return row.status === 'PENDING' && row.isAlreadyGuardian;
}
