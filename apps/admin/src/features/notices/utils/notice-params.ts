// 담당 E · 페이지 번호는 1부터, 공지 ID는 서버의 parseNoticeId와 같은 양의 int4 범위다.
export function parseNoticePage(value: string | string[] | undefined): number {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) ? page : 1;
}

export function parseNoticeId(value: string): number | null {
  return /^[1-9]\d*$/.test(value) && Number(value) <= 2147483647 ? Number(value) : null;
}

export const noticeListUrl = (page: number) => `/notices?page=${page}`;
export const noticeCreateUrl = (page: number) => `/notices/new?page=${page}`;
export const noticeDetailUrl = (id: number, page: number) => `/notices/${id}?page=${page}`;
export const noticeEditUrl = (id: number, page: number) => `/notices/${id}/edit?page=${page}`;
