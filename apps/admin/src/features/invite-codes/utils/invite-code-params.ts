// 담당 E · A7 운영자 초대 코드
import { limitGraphemeInput } from '@gilnyang/shared';
import type { GetInviteCodesParams } from '@gilnyang/api/admin';

export const SEARCH_MAX = 40;
export type ListParams = GetInviteCodesParams & { page: number };
export const initialParams: ListParams = { page: 1 };
export type RawParams = Record<string, string | string[] | undefined>;

export function parseParams({ page, q, status }: RawParams): ListParams {
  const number = typeof page === 'string' && /^[1-9]\d*$/.test(page) ? Number(page) : 1;
  return {
    page: Number.isSafeInteger(number) ? number : 1,
    status: status === 'UNUSED' || status === 'USED' || status === 'REVOKED' ? status : undefined,
    q:
      typeof q === 'string'
        ? limitGraphemeInput('', q.trim(), SEARCH_MAX).value.trim() || undefined
        : undefined,
  };
}

export function changeFilter(status: ListParams['status'], text: string): ListParams {
  return parseParams({ status, q: text });
}

export function listUrl({ page, status, q }: ListParams) {
  const query = new URLSearchParams();
  if (status) query.set('status', status);
  if (q) query.set('q', q);
  if (page > 1) query.set('page', String(page));
  return '/invite-codes' + (query.size ? '?' + query.toString() : '');
}
