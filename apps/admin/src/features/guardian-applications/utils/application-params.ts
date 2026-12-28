// 담당 E · 목록은 1부터, 신청 ID는 서버와 같은 양의 int4 범위다.
export function parseApplicationPage(value: string | string[] | undefined): number {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) ? page : 1;
}

export function parseApplicationId(value: string): number | null {
  return /^[1-9]\d*$/.test(value) && Number(value) <= 2147483647 ? Number(value) : null;
}

export const applicationListUrl = (page: number) => `/guardian-applications?page=${page}`;
export const applicationDetailUrl = (id: number, page: number) =>
  `/guardian-applications/${id}?page=${page}`;
export const applicantUrl = (userId: number) => `/users/${userId}`;
