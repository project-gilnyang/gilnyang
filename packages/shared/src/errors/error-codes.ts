// ══════════════════════════════════════════════════════════════
// 👤 담당: E — src/errors/error-codes.ts (틀은 E, 각 code는 표시된 정책 담당이 추가·관리)
// 📍 이 파일: packages/shared/src/errors/error-codes.ts
// 🔨 상태: 정책 문서에 이미 있는 오류 code 14개 작성(2026-12-15) · D SOS code 6개 추가(2026-12-21, 정책 문구만 있던 것에 이름 붙임) · D 승급 code 2개 추가(2026-12-23, 04 §3.2 오류 표에 반영). 각 담당자 확인 필요.
// 🔗 협력 및 연결 — server(예외를 던질 때 code·status·message), web·admin(전역 인터셉터·화면별 문구 분기).
// 📚 근거 — 06 §1.2·§1.3(오류 응답 형식), 00 §5.2, 01·02·03·04·05 요청·응답 예시, 00 §12 X2(공통 목록 제안),
//          Figma '예외 케이스 체크리스트'(서버 거절 문구).
//
// 서버가 오류를 돌려줄 때의 모양(06 §1.3):
//   { "code": "STATE_CHANGED", "message": "상태가 바뀌었어요. 다시 확인해 주세요." }
// - `code`: 프론트가 "어떤 오류인지" 구분하는 값. 문구 대신 이 값으로 분기한다(문구는 바뀔 수 있음).
// - `message`: 사용자에게 보여 줄 문구. 400은 서버 문구를 그대로 스낵바로 보여 준다(06 §1.3).
//
// 사용법
// - server: throw new BadRequestException({ code: ERROR_CODE.TIME_SLOT_PASSED, message: ERROR_DEFINITIONS.TIME_SLOT_PASSED.message })
// - 프론트: if (body.code === ERROR_CODE.ALREADY_ACCEPTED) { … }
//
// code를 추가할 때
// - 정책 문서(요청·응답 예시)에 먼저 적고, 담당이 여기에 추가한다. 이름은 영문 대문자 + 밑줄.
// - 401(로그인 필요)·404(없음·권한 밖)·가드 403(수호집사 아님)은 정책상 code 없이 상태 코드만 쓴다.
//
// 체크리스트에 서버 거절이 있지만 정책에 code 이름이 아직 없는 것(담당이 이름을 정해 추가):
// - (C) 활성 SOS가 있는 밥자리의 위치 변경(㊹-1 잠금 안내 문구), 활동 동네 3km 밖 좌표
// - (A) 탈퇴 후 14일 안 재가입 → `탈퇴 후 14일 동안은 다시 가입할 수 없어요.` (⓪-2, 소셜 로그인 복귀 흐름이라 JSON 응답인지 A 확인)

/** 오류 code 값 목록. 문자열 대신 이 상수를 써서 오타를 막는다. */
export const ERROR_CODE = {
  // ── 공통 (A, 가드) ──
  MAINTENANCE: 'MAINTENANCE',
  USER_SUSPENDED: 'USER_SUSPENDED',
  // ── A 인증·회원·운영 어드민 ──
  NICKNAME_UNAVAILABLE: 'NICKNAME_UNAVAILABLE',
  ALREADY_WITHDRAWN: 'ALREADY_WITHDRAWN',
  // ── B 도감·AI ──
  ANALYSIS_EXPIRED: 'ANALYSIS_EXPIRED',
  ANALYSIS_ALREADY_USED: 'ANALYSIS_ALREADY_USED',
  // ── C 지도·밥자리·위치 ──
  STATE_CHANGED: 'STATE_CHANGED',
  NEIGHBORHOOD_LOCKED: 'NEIGHBORHOOD_LOCKED',
  NEIGHBORHOOD_DUPLICATE: 'NEIGHBORHOOD_DUPLICATE',
  NEIGHBORHOOD_NOT_ADDABLE: 'NEIGHBORHOOD_NOT_ADDABLE',
  SPOT_OUT_OF_RANGE: 'SPOT_OUT_OF_RANGE',
  SPOT_ADDRESS_NOT_FOUND: 'SPOT_ADDRESS_NOT_FOUND',
  SPOT_LOCATION_LOCKED: 'SPOT_LOCATION_LOCKED',
  CONTENT_DELETED: 'CONTENT_DELETED',
  // ── D SOS·돌봄 일지·승급 ──
  TIME_SLOT_PASSED: 'TIME_SLOT_PASSED',
  ALREADY_ACCEPTED: 'ALREADY_ACCEPTED',
  SOS_ALREADY_ACTIVE: 'SOS_ALREADY_ACTIVE',
  SOS_DATE_OUT_OF_RANGE: 'SOS_DATE_OUT_OF_RANGE',
  SOS_ENDED: 'SOS_ENDED',
  SOS_SPOT_DELETED: 'SOS_SPOT_DELETED',
  SOS_NOT_TARGET_DATE: 'SOS_NOT_TARGET_DATE',
  NEW_SOS_EXISTS: 'NEW_SOS_EXISTS',
  DATE_CHANGED: 'DATE_CHANGED',
  INVALID_INVITE_CODE: 'INVALID_INVITE_CODE',
  APPLICATION_STATE_CHANGED: 'APPLICATION_STATE_CHANGED',
  ALREADY_GUARDIAN: 'ALREADY_GUARDIAN',
  APPLICATION_ALREADY_PENDING: 'APPLICATION_ALREADY_PENDING',
  // ── E 초대 코드 ──
  INVITE_CODE_ALREADY_USED: 'INVITE_CODE_ALREADY_USED',
  INVITE_LIMIT_REACHED: 'INVITE_LIMIT_REACHED',
} as const;

export type ErrorCode = (typeof ERROR_CODE)[keyof typeof ERROR_CODE];

type ErrorDefinition = {
  /** HTTP 상태 코드 */
  status: 400 | 403 | 409 | 503;
  /** 사용자 문구. 정책에 정해진 것만 적었다. 없으면 화면이 정한 방식으로 처리한다 */
  message?: string;
  /** 값의 주인(정책 담당) */
  owner: 'A' | 'B' | 'C' | 'D' | 'E';
  /** 프론트 처리 방법·근거 */
  note: string;
};

/** code별 HTTP 상태·문구·담당. 서버는 던질 때, 프론트는 분기할 때 참고한다. */
export const ERROR_DEFINITIONS = {
  MAINTENANCE: {
    status: 503,
    owner: 'A',
    note: '점검 중. 응답에 startAt·endAt·message(운영자 입력)가 함께 온다. 전역 인터셉터 → ㊽-1 (00 §5.2)',
  },
  USER_SUSPENDED: {
    status: 403,
    owner: 'A',
    note: '정지 계정. 전역 인터셉터 → ㊽-2, 기간·사유 표시 없음 (00 §5.2, 체크리스트)',
  },
  NICKNAME_UNAVAILABLE: {
    status: 400,
    message: '이미 사용 중이거나 쓸 수 없는 닉네임이에요.',
    owner: 'A',
    note: '프로필 저장 시 중복·금칙어. 입력창 빨강 + 문구, 입력값 유지 (01, MY6)',
  },
  ALREADY_WITHDRAWN: {
    status: 409,
    message: '이미 탈퇴한 계정이에요.',
    owner: 'A',
    note: '어드민 사용자 정지 시 이미 탈퇴 (01)',
  },
  ANALYSIS_EXPIRED: {
    status: 400,
    owner: 'B',
    note: '분석 작업 1시간 지남. 프론트는 ㉜(사진 선택)으로 보낸다 (02)',
  },
  ANALYSIS_ALREADY_USED: {
    status: 409,
    owner: 'B',
    note: '이미 카드 등록에 쓴 분석 작업 (02)',
  },
  STATE_CHANGED: {
    status: 409,
    message: '상태가 바뀌었어요. 다시 확인해 주세요.',
    owner: 'C',
    note: '모달을 연 사이 SOS 상태가 바뀜. 처리하지 않고 모달 닫기 + 화면 갱신 + 스낵바. 밥자리 삭제(C)·SOS 마감 ⑯·⑯-1(D) 공통 (03, 06 §1.3, 체크리스트)',
  },
  NEIGHBORHOOD_LOCKED: {
    status: 400,
    message: '동네는 14일에 한 번만 바꿀 수 있어요.',
    owner: 'C',
    note: '활동 동네 14일 변경 제한. 스낵바 (03, MY8)',
  },
  NEIGHBORHOOD_DUPLICATE: {
    status: 409,
    message: '이미 설정한 동네예요. 다른 동네를 선택해 주세요.',
    owner: 'C',
    note: '이미 가진 동네를 추가 · 변경 (03 §6.11, MY21). code는 C가 정함 (2026-12-24, 정책 미개정)',
  },
  NEIGHBORHOOD_NOT_ADDABLE: {
    status: 409,
    message: '동네를 추가할 수 없어요.',
    owner: 'C',
    note: '이미 2곳이거나 첫 동네가 없음(첫 동네는 승급 때만). 목록 새로고침. code · 문구는 C가 정함 (2026-12-24, 정책 미개정)',
  },
  SPOT_OUT_OF_RANGE: {
    status: 400,
    message: '활동 동네 3km 안에서만 고를 수 있어요',
    owner: 'C',
    note: '밥자리 위치가 3km 밖 (03 §6.5, 문구는 Figma ㊿-2). code는 C가 정함 (2026-12-28, 정책 미개정)',
  },
  SPOT_ADDRESS_NOT_FOUND: {
    status: 400,
    message: '위치를 다시 선택해 주세요',
    owner: 'C',
    note: '좌표에 카카오 주소가 없음. code · 문구는 C가 정함 (2026-12-28, 정책 미개정)',
  },
  CONTENT_DELETED: {
    status: 409,
    message: '이미 삭제된 콘텐츠예요.',
    owner: 'C',
    note: '어드민 A6 숨김·해제 직전에 작성자가 삭제함. 문구는 03 §7, code는 C가 정함 (2026-12-29, 정책 미개정)',
  },
  SPOT_LOCATION_LOCKED: {
    status: 400,
    message: '진행 중인 SOS가 있어 위치는 바꿀 수 없어요.',
    owner: 'C',
    note: '진행 중 SOS(OPEN · ACCEPTED)가 있는 밥자리의 위치 변경 (03 §6.7). code · 문구는 C가 정함 (2026-12-28, 정책 미개정)',
  },
  TIME_SLOT_PASSED: {
    status: 400,
    message: '이미 지난 시간대예요.',
    owner: 'D',
    note: 'SOS 작성 시 오늘 이미 지난 시간대 선택. 스낵바 (04, ⑪-2)',
  },
  ALREADY_ACCEPTED: {
    status: 409,
    owner: 'D',
    note: '다른 이웃이 먼저 수락. message 대신 최신 sos가 온다 → ACCEPTED 화면으로 새로고침 (04, ㉑)',
  },
  SOS_ALREADY_ACTIVE: {
    status: 409,
    message: '이미 진행 중인 SOS가 있어요.',
    owner: 'D',
    note: 'SOS 작성 시 그 밥자리에 활성 SOS(OPEN·ACCEPTED)가 이미 있음. 밥자리당 1개 (04 §6.6)',
  },
  SOS_DATE_OUT_OF_RANGE: {
    status: 400,
    message: '선택할 수 없는 날짜예요. 날짜를 다시 골라 주세요.',
    owner: 'D',
    note: 'SOS 대상일이 오늘(KST) ~ 다음 주 일요일 밖. 폼을 연 채 자정이 지나면 생길 수 있음. 스낵바 후 날짜 다시 선택 (04 §6.6, 2026-12-21 D 결정)',
  },
  SOS_ENDED: {
    status: 400,
    message: '이미 마감된 요청이에요.',
    owner: 'D',
    note: '마감·만료된 SOS 수락(㉑-1), 대상일 자정이 지난 포기·완료·완료 취소. 스낵바 후 화면 갱신 (04 §3.2 · §6.8 · §6.9)',
  },
  SOS_SPOT_DELETED: {
    status: 400,
    message: '밥자리가 삭제되어 마감된 요청이에요.',
    owner: 'D',
    note: '밥자리 삭제로 마감된 SOS 수락. 스낵바 후 화면 갱신 (04 §6.8, ㉑-1)',
  },
  SOS_NOT_TARGET_DATE: {
    status: 400,
    message: '아직 급식 날짜가 아니에요.',
    owner: 'D',
    note: '대상일 전에 급식 완료. 완료는 대상일 당일에만 (04 §6.9 · §14 #3, 2026-12-17 확정)',
  },
  NEW_SOS_EXISTS: {
    status: 409,
    message: '이미 새 SOS가 등록되어 취소할 수 없어요.',
    owner: 'D',
    note: '완료 취소 시 같은 밥자리에 새 활성 SOS가 있음 (04 §6.9, ⑳-2)',
  },
  DATE_CHANGED: {
    status: 400,
    message: '날짜가 바뀌었어요. 오늘 기록을 다시 확인해 주세요.',
    owner: 'D',
    note: '자정 지난 화면에서 급식 기록·돌봄 메모 저장. 스낵바 후 새 오늘로 갱신 (04, 체크리스트)',
  },
  INVALID_INVITE_CODE: {
    status: 400,
    message: '유효하지 않은 코드예요. 다시 확인해 주세요.',
    owner: 'D',
    note: '틀림·이미 사용·폐기를 구분하지 않는 한 가지 문구. 입력값은 그대로 둔다 (04, ㉙·Step 3)',
  },
  APPLICATION_STATE_CHANGED: {
    status: 409,
    message: '이미 처리되었거나 상태가 바뀐 신청이에요.',
    owner: 'D',
    note: '어드민 승급 심사 경합. D 함수의 오류를 E 어드민 API가 그대로 전달 (05)',
  },
  ALREADY_GUARDIAN: {
    status: 409,
    message: '이미 수호집사로 활동 중이에요.',
    owner: 'D',
    note: '이미 수호집사의 승급 요청(코드 확인 · 코드 승급 · 승급 B 신청) 거절. 문구는 Figma 06 구역 Step 0 스낵바. 화면은 홈 이동 (2026-12-23, 04 §3.2 오류 표)',
  },
  APPLICATION_ALREADY_PENDING: {
    status: 409,
    message: '이미 심사 중인 신청이 있어요.',
    owner: 'D',
    note: '승급 B 심사 중에 또 신청(동시에 두 번 누름 등). 정상 흐름은 접수 완료 화면이라 거의 없음. 문구는 D가 정함 (2026-12-23, 04 §3.2 오류 표)',
  },
  INVITE_CODE_ALREADY_USED: {
    status: 409,
    message: '이미 사용된 코드예요.',
    owner: 'E',
    note: '운영자 초대 코드 폐기 전에 사용된 경우 (05, A7)',
  },
  INVITE_LIMIT_REACHED: {
    status: 400,
    message: '더 이상 발급할 수 없어요.',
    owner: 'E',
    note: '평생 3개 초과 발급. 목록 새로고침 + 스낵바 (05, MY15)',
  },
} as const satisfies Record<ErrorCode, ErrorDefinition>;

/** 서버 오류 응답 본문 모양 (06 §1.3). 오류마다 다른 필드(예: sos, startAt)가 더 붙을 수 있다. */
export type ApiErrorBody = {
  code: ErrorCode;
  message?: string;
};

const ERROR_CODE_VALUES: ReadonlySet<string> = new Set(Object.values(ERROR_CODE));

/** 알 수 없는 값이 우리 오류 code인지 확인한다. 프론트에서 응답 본문을 다룰 때 쓴다. */
export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && ERROR_CODE_VALUES.has(value);
}
