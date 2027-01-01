// 어드민 접속기록 한 줄을 만드는 순수 함수 모음 (D21, 개인정보 안전성 확보조치 기준 제8조)
// - 네트워크·DB 없이 입력 → 출력만 있는 함수. 무엇을 기록하고 무엇을 기록하지 않는지가 이 파일에 모임.
// - ESM이므로 상대 경로 import에는 .js 확장자를 붙일 것.
// - KST 시각은 직접 계산하지 말고 @gilnyang/shared의 toKst를 사용할 것.

import { toKst } from '@gilnyang/shared';

// 기록 한 줄의 모양을 타입으로 정의하고 export
// 줄에 들어가는 항목을 타입으로 고정할 것. body·email 같은 항목을 추가하려 하면 타입 오류로 발견됨.
export type AdminAccessLogEvent = 'LOGIN_SUCCESS' | 'LOGIN_FAILED' | 'LOGIN_BLOCKED' | 'REQUEST';
export type AdminAccessLogEntry = {
  time: string; // KST ISO 형식. 예: "2026-12-31T14:20:05+09:00"
  event: AdminAccessLogEvent;
  adminId: number | null; // 로그인하지 않은 요청(401 등)과 로그인 실패·제한은 null
  ip: string;
  method: string;
  path: string; // 쿼리스트링(? 뒤)을 제외한 주소
  status: number;
  targetIds: number[]; // 주소 안의 숫자 구간
};

// stripQuery: 주소에서 쿼리스트링(? 뒤)을 제거
// - 예: '/api/admin/v1/users?q=홍길동&page=2' → '/api/admin/v1/users'
// - 이유: 검색어에 닉네임 같은 개인정보가 포함될 수 있으므로 주소만 남김.
// - 주의: indexOf는 '?'가 없으면 -1을 반환하므로 === -1로 비교할 것 (!indexNum은 오류).
export function stripQuery(originalUrl: string): string {
  const indexNum = originalUrl.indexOf('?');
  if (indexNum === -1) {
    return originalUrl;
  }
  return originalUrl.slice(0, indexNum);
}

// extractTargetIds: 주소 안에서 숫자로만 된 구간을 숫자 배열로 추출
// - 예: '/api/admin/v1/users/123/suspend' → [123], '/api/admin/v1/users' → []
// - '123abc' 같은 구간과 빈 구간은 제외할 것.
// - 이유: 어느 대상의 데이터를 조작했는지 추적하기 위함 (접속기록의 목적).
export function extractTargetIds(path: string): number[] {
  const newArray = path.split('/');
  const pieces = newArray.filter((p) => /^\d+$/.test(p));
  const numArr = pieces.map((n) => Number(n));
  return numArr;
}

// buildAccessLogEntry: 요청 한 건을 접속기록 한 줄로 변환. 모든 요청을 기록하므로 항상 한 줄을 반환
// 규칙
// (a) POST /api/admin/v1/auth/login 은 상태에 따라 사건 종류를 구분하여 기록 (D21: 로그인 성공·실패 기록).
//     200 → 'LOGIN_SUCCESS', 401 → 'LOGIN_FAILED', 429(요청 제한) → 'LOGIN_BLOCKED'.
//     시도한 이메일과 비밀번호는 입력으로 받지 않으므로 기록되지 않음.
//     그 밖의 상태(400 검증 실패, 500 등)는 로그인 성패가 아니므로 'REQUEST'로 기록.
// (b) 그 외 모든 요청은 'REQUEST'로 기록. 가드가 거절한 401, 없는 주소의 404도 포함.
// (c) time은 toKst(now)의 ISO 형식(+09:00), ip가 없으면 'unknown'.
// (d) 입력에 body·email·cookie를 포함하지 않음. 받지 않는 값은 기록에 들어갈 수 없음.

// 로그인 요청의 주소. 이 주소로 온 POST만 로그인으로 취급.
// 앞의 /api/admin/v1 은 app.module.ts의 RouterModule이 붙이는 어드민 공통 앞부분.
const ADMIN_LOGIN_PATH = '/api/admin/v1/auth/login';

// 주소가 로그인 주소인지 확인.
// Express는 대소문자를 구분하지 않고 끝의 '/'도 허용하며 %6C 같은 인코딩도 풀어서 라우팅하므로,
// '/API/admin/v1/auth/login/'이나 '/api/admin/v1/auth/%6Cogin'도 같은 로그인으로 동작함.
// 글자가 정확히 같을 때만 로그인으로 보면 이런 주소로 시도한 로그인 실패가 일반 요청으로 분류되어
// 월 1회 점검(로그인 실패 확인)에서 빠지므로, 라우팅과 같은 기준으로 맞춰서 비교.
// 비교용으로만 정리하며, 기록하는 path는 요청된 그대로 둠.
function isAdminLoginPath(path: string): boolean {
  let decoded = path;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    // 잘못된 인코딩(예: %E0%A4%A)은 Express도 라우팅하지 못하므로 로그인이 아님. 원본 그대로 비교.
  }
  return decoded.toLowerCase().replace(/\/+$/, '') === ADMIN_LOGIN_PATH;
}

// 함수가 받는 값. body·email·cookie 필드가 없다는 점이 핵심 (규칙 d).
export type BuildAccessLogEntryInput = {
  now: Date; // 응답이 끝난 시각. 밖에서 받아야 시험에서 고정 가능.
  adminId: number | null; // 로그인한 운영자 id. 로그인하지 않은 요청이면 null.
  ip: string | undefined; // 요청자 IP. Express가 구하지 못하면 undefined.
  method: string; // GET, POST 등
  originalUrl: string; // 쿼리스트링이 붙은 원본 주소. 예: /api/admin/v1/users?q=홍
  status: number; // 응답 상태 코드
};

// 로그인 요청의 상태 코드별 사건 종류 (규칙 a). 표에 없는 상태는 REQUEST로 처리.
const LOGIN_EVENT_BY_STATUS: Record<number, AdminAccessLogEvent> = {
  200: 'LOGIN_SUCCESS',
  401: 'LOGIN_FAILED',
  429: 'LOGIN_BLOCKED',
};

export function buildAccessLogEntry(input: BuildAccessLogEntryInput): AdminAccessLogEntry {
  // 1) 쿼리스트링부터 제거. 이후에는 path만 사용하고 originalUrl은 사용하지 않음.
  const path = stripQuery(input.originalUrl);

  // 2) 로그인 시도 여부 확인 (대소문자·끝의 '/'·인코딩 차이를 허용, isAdminLoginPath 참고)
  const isLogin = input.method === 'POST' && isAdminLoginPath(path);

  // 3) 사건 종류 결정 (규칙 a·b). isLogin이 로그인 경로(true) ->  상태별 종류, 그 밖의 모든 요청은 REQUEST.
  const event: AdminAccessLogEvent = (isLogin && LOGIN_EVENT_BY_STATUS[input.status]) || 'REQUEST';

  // 4) 한 줄 생성
  return {
    // 서버의 시간대와 무관하게 항상 한국 시간으로 기록 (규칙 c)
    time: toKst(input.now).format(),
    event,
    adminId: input.adminId,
    // IP를 구하지 못하면 빈 값 대신 'unknown'을 기록 (규칙 c)
    ip: input.ip ?? 'unknown',
    method: input.method,
    path,
    status: input.status,
    targetIds: extractTargetIds(path),
  };
}
