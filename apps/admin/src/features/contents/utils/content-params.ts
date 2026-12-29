// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` 콘텐츠: 주소(URL) 해석·만들기
// 📍 이 파일: apps/admin/src/features/contents/utils/content-params.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — app/(console)/contents/**/page.tsx, hooks/useContents.ts, components/*
// ══════════════════════════════════════════════════════════════
//
// 목록의 상태 필터·검색어·작성자·페이지를 주소(`?status=&q=&userId=&page=`)에 담고 꺼낸다(`A3`와 같은 방식).
// `userId`는 `A3` 사용자 상세의 `콘텐츠에서 보기`가 넘긴다. 잘못된 값은 안 보낸 것으로 본다.
import type { GetContentsTypeStatus } from '@gilnyang/api/admin';

export type ContentType = 'cats' | 'feeding-spots';

/** 검색어 최대 길이. 서버 DTO와 같다. */
export const CONTENT_SEARCH_MAX_LENGTH = 40;

/** `삭제됨`은 밥자리에만 있다. */
export const CONTENT_STATUS_FILTERS: Record<ContentType, readonly GetContentsTypeStatus[]> = {
  cats: ['VISIBLE', 'HIDDEN', 'SUSPENDED_HIDDEN'],
  'feeding-spots': ['VISIBLE', 'HIDDEN', 'SUSPENDED_HIDDEN', 'DELETED'],
};

export interface ContentListParams {
  /** 1부터 시작한다. */
  page: number;
  status?: GetContentsTypeStatus;
  q?: string;
  userId?: number;
}

type RawSearchParams = Record<string, string | string[] | undefined>;

function single(value: string | string[] | undefined): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/** 주소의 `:catId`·`:spotId`·`userId`를 숫자로 바꾼다(양의 정수, INT 범위). */
export function parseContentId(value: string | undefined): number | null {
  return value !== undefined && /^[1-9]\d*$/.test(value) && Number(value) <= 2147483647
    ? Number(value)
    : null;
}

export function parseContentListParams(type: ContentType, raw: RawSearchParams): ContentListParams {
  const page = single(raw.page);
  const status = single(raw.status);
  const q = single(raw.q)?.trim().slice(0, CONTENT_SEARCH_MAX_LENGTH);

  return {
    page:
      page !== undefined && /^[1-9]\d*$/.test(page) && Number.isSafeInteger(Number(page))
        ? Number(page)
        : 1,
    status: CONTENT_STATUS_FILTERS[type].find((item) => item === status),
    q: q || undefined,
    userId: parseContentId(single(raw.userId)) ?? undefined,
  };
}

/** 기본값(1페이지·전체·검색어 없음)은 주소에 넣지 않는다. */
function toQuery({ page, status, q, userId }: ContentListParams): string {
  const query = new URLSearchParams();
  if (status) query.set('status', status);
  if (q) query.set('q', q);
  if (userId) query.set('userId', String(userId));
  if (page > 1) query.set('page', String(page));
  const text = query.toString();
  return text ? `?${text}` : '';
}

export const contentListUrl = (type: ContentType, params: ContentListParams) =>
  `/contents/${type}${toQuery(params)}`;

/** 목록 조건을 달아 두어서 이동 경로 링크로 같은 목록에 돌아온다. */
export const contentDetailUrl = (type: ContentType, id: number, list: ContentListParams) =>
  `/contents/${type}/${id}${toQuery(list)}`;
