// 담당 E · 정책 05 §6.7. 서버 요청과 페이지 계산에서 같은 크기를 쓴다.
export const ADMIN_PAGE_SIZE = 20;

type PageItem = number | 'before' | 'after';

/** 페이지는 1부터 시작한다. 양끝에서는 연속 5개, 중간에서는 현재 번호와 양옆 번호를 표시한다. */
export function getPagination(totalCount: number, page: number) {
  const pageCount = Math.max(0, Math.ceil(totalCount / ADMIN_PAGE_SIZE));
  const current = Math.max(1, Math.min(pageCount, page));
  let items: PageItem[];
  // 생략 부호 하나가 최소 두 페이지를 대신해야 한다.
  if (pageCount <= 7) {
    items = Array.from({ length: pageCount }, (_, i) => i + 1);
  } else if (current <= 4) {
    items = [1, 2, 3, 4, 5, 'after', pageCount];
  } else if (current >= pageCount - 3) {
    items = [1, 'before', pageCount - 4, pageCount - 3, pageCount - 2, pageCount - 1, pageCount];
  } else {
    items = [1, 'before', current - 1, current, current + 1, 'after', pageCount];
  }

  return { pageCount, current, items };
}
