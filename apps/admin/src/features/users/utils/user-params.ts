// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A3` 사용자 관리: 주소(URL) 해석·만들기
// 📍 이 파일: apps/admin/src/features/users/utils/user-params.ts
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — app/(console)/users/page.tsx · [userId]/page.tsx, hooks/useUsers.ts, components/*
// 📚 근거 — 01 §7.2(`A3`), 공지(`A4`)의 notice-params.ts와 같은 방식
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일: 목록의 필터·검색어·페이지를 주소(`?role=&status=&q=&page=`)에 담고 꺼내요.
//   - 주소에 담아 두면 새로고침·뒤로 가기·상세에 다녀온 뒤에도 같은 목록 화면이 돌아와요.
//   - 이상한 값(없는 역할, 숫자가 아닌 페이지 등)은 "안 보낸 것"으로 보고 기본값으로 돌려요.

/** 역할 필터 값(전체는 "안 고름"). 서버 `GET /users`의 `role`과 같아요. */
export const USER_ROLES = ['BUTLER', 'GUARDIAN_BUTLER'] as const;
/** 상태 필터 값(전체는 "안 고름"). 서버 `GET /users`의 `status`와 같아요. */
export const USER_STATUSES = ['ACTIVE', 'SUSPENDED', 'WITHDRAWN'] as const;
/** 닉네임 검색어 최대 길이. 서버 DTO(`@MaxLength(40)`)와 같아요. */
export const USER_SEARCH_MAX_LENGTH = 40;

export type UserRoleFilter = (typeof USER_ROLES)[number];
export type UserStatusFilter = (typeof USER_STATUSES)[number];

export interface UserListParams {
  /** 1부터 시작해요. */
  page: number;
  role?: UserRoleFilter;
  status?: UserStatusFilter;
  /** 앞뒤 공백을 지운 닉네임 검색어. 비면 `undefined`예요. */
  q?: string;
}

type RawSearchParams = Record<string, string | string[] | undefined>;

//쿼리에서 가져오는 값을 하나만 받는 함수, 두개 이상이 되어 배열이 되거나 아예 없어도
//에러를 내지 않고 undefined로 화면이 깨지지않게 무시한다
function single(value: string | string[] | undefined): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/** 주소의 쿼리를 목록 조건으로 바꿔요. 즉, single() 함수 기능을 적용해서 값 하나만 받도록 변수에 재할당
 *  잘못된 값은 기본값(전체·1페이지)이 돼요. */
export function parseUserListParams(raw: RawSearchParams): UserListParams {
  const page = single(raw.page);
  const role = single(raw.role);
  const status = single(raw.status);
  const q = single(raw.q)?.trim().slice(0, USER_SEARCH_MAX_LENGTH);

  return {
    page:
      page !== undefined && /^[1-9]\d*$/.test(page) && Number.isSafeInteger(Number(page))
        ? Number(page)
        : 1,
    role: USER_ROLES.find((item) => item === role),
    status: USER_STATUSES.find((item) => item === status),
    q: q || undefined,
  };
}

/** 쿼리 문자열을 만들어요. 기본값(1페이지·전체·검색어 없음)은 주소에 넣지 않아요. */
function toQuery({ page, role, status, q }: UserListParams): string {
  const query = new URLSearchParams();
  if (role) query.set('role', role);
  if (status) query.set('status', status);
  if (q) query.set('q', q);
  if (page > 1) query.set('page', String(page));
  const text = query.toString();
  return text ? `?${text}` : '';
}

export const userListUrl = (params: UserListParams) => `/users${toQuery(params)}`;

/** 상세 주소예요. 목록 조건을 그대로 달아 두어서 "사용자" 링크로 같은 목록에 돌아와요. */
export const userDetailUrl = (userId: number, list: UserListParams) =>
  `/users/${userId}${toQuery(list)}`;

/** 주소의 `:userId`를 숫자로 바꿔요. 서버 `parseUserId`와 같은 규칙(양의 정수, INT 범위)이에요. */
export function parseUserId(value: string): number | null {
  return /^[1-9]\d*$/.test(value) && Number(value) <= 2147483647 ? Number(value) : null;
}
