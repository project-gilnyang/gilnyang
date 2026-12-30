import type { GetGuardianApplicationsParams } from '@gilnyang/api/admin';
import { limitGraphemeInput } from '@gilnyang/shared';
export const SEARCH_MAX = 40;
export type ListParams = GetGuardianApplicationsParams & {
  page: number;
  status: NonNullable<GetGuardianApplicationsParams['status']>;
};
export type RawParams = Record<string, string | string[] | undefined>;
export type Navigate = (params: ListParams, method: 'push' | 'replace') => void;
// 담당 E · 목록은 1부터, 신청 ID는 서버와 같은 양의 int4 범위다.
export function parseApplicationPage(value: string | string[] | undefined): number {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) ? page : 1;
}

export function parseApplicationId(value: string): number | null {
  return /^[1-9]\d*$/.test(value) && Number(value) <= 2147483647 ? Number(value) : null;
}

export function parseApplicationParams({ status, page, q }: RawParams): ListParams {
  return {
    page: parseApplicationPage(page),
    status: status === 'APPROVED' || status === 'REJECTED' || status === 'ALL' ? status : 'PENDING',
    q:
      typeof q === 'string'
        ? limitGraphemeInput('', q.trim(), SEARCH_MAX).value.trim() || undefined
        : undefined,
  };
}
export function changeFilter(status: ListParams['status'], text: string) {
  return parseApplicationParams({ status, q: text });
}
export function applicationQuery({ page, status, q }: ListParams) {
  const query = new URLSearchParams();
  if (status !== 'PENDING') query.set('status', status);
  if (q) query.set('q', q);
  if (page > 1) query.set('page', String(page));
  return query;
}
function url(path: string, params: ListParams) {
  const query = applicationQuery(params);
  return query.size ? path + '?' + query.toString() : path;
}
export const applicationListUrl = (params: ListParams) => url('/guardian-applications', params);
export const applicationDetailUrl = (id: number, params: ListParams) =>
  url('/guardian-applications/' + id, params);
export const applicantUrl = (userId: number) => '/users/' + userId;
