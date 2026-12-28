export function parseNoticeId(value: string): number | null {
  return /^[1-9]\d*$/.test(value) && Number(value) <= 2147483647 ? Number(value) : null;
}
export const noticeHref = (id: number) => `/notices/${id}`;
