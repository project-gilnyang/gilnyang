// 담당 E · A7 운영자 초대 코드
import type { AdminInviteCodeItemDto as Item } from '@gilnyang/api/admin';
export const labels = { UNUSED: '사용 전', USED: '사용됨', REVOKED: '폐기' } as const;
export const canRevoke = (status: Item['status']) => status === 'UNUSED';
export function userDisplay(user: Item['usedBy']) {
  if (!user) return { label: '-', href: null };
  if (user.nickname === null) return { label: '탈퇴한 사용자', href: null };
  return { label: user.nickname, href: `/users/${user.userId}` };
}
export const stepCount = (count: number, direction: 1 | -1) =>
  Math.min(10, Math.max(1, count + direction));
export const issueBody = (count: number, memo: string) =>
  memo.trim() ? { count, memo } : { count };
