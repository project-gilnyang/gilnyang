// ══════════════════════════════════════════════════════════════
// 👤 담당: E — src/constants/policy.constants.ts (파일 관리는 E, 각 값의 주인은 표시된 정책 담당)
// 📍 이 파일: packages/shared/src/constants/policy.constants.ts
// 🔨 상태: 정책 문서의 확정 값 작성(2026-12-15). 각 담당자 확인 필요.
// 🔗 협력 및 연결 — web·admin(입력 검사·카운터·안내), server(요청 검사·Cron). index.ts가 내보낸다.
// 📚 근거 — 00 §1·§5.3·§5.4·§5.5·§9, 01, 02, 03, 04, 05, ERD. 각 값 옆에 절을 적었다.
//
// 프론트와 서버가 "같은 값"을 알아야 하는 정책 숫자만 모았다.
// 한쪽에서만 값을 바꾸면 "화면은 통과했는데 서버가 거절" 같은 버그가 생기므로 반드시 여기 값을 가져다 쓴다.
//
// 넣지 않는 것
// - 서버만 쓰는 값(토큰 만료, Cron 일정, 서명 URL 5분, 분석 작업 1시간 등): 각 담당이 server 안에 둔다.
// - 상태·역할 이름 목록(enum): 서버는 Prisma, 프론트는 orval 생성 타입을 쓴다.
// - 화면 수치(430px, 모달 382px 등): packages/theme·ui.
// - 정책 00 §9 "제안 — 확인 필요" 값(폴링 1.5초·60초, 동네 검색어 30자, 안부 탭 20개씩, 어드민 로그인 제한,
//   모색 13종): 팀 확정 후 추가한다.
//
// 값을 바꿀 때
// - 정책 문서가 먼저다. 정책이 바뀌면 값의 주인(A~E)과 확인한 뒤 여기를 고친다.
// - `as const`라서 값이 타입으로 고정된다. 실수로 다른 곳에서 값을 바꾸면 타입 오류가 난다.
//
// ⚠️ 이 패키지는 브라우저와 Node 양쪽에서 돈다. React·NestJS·Node 전용 코드를 import하지 않는다.

/** 글자 수 범위. 이모지 1개 = 1자이므로 반드시 `countGraphemes`로 센다(00 §5.4). */
export const TEXT_LENGTH = {
  /** 닉네임 2~10자. 한글·영문·숫자·밑줄만 (A, 01) */
  nickname: { min: 2, max: 10 },
  /** 점검 문구 (A) */
  maintenanceMessage: { min: 0, max: 100 },
  /** 고양이 이름 (B) */
  catName: { min: 1, max: 12 },
  /** 한 줄 안부 (B) */
  catGreeting: { min: 0, max: 100 },
  /** 밥자리 별칭 (C) */
  spotAlias: { min: 1, max: 20 },
  /** 밥자리 소개 메모 (C) */
  spotMemo: { min: 0, max: 200 },
  /** 돌봄 메모. 0자로 저장하면 삭제 (D) */
  careMemo: { min: 0, max: 200 },
  /** 급식 SOS 메모 (D) */
  sosMemo: { min: 10, max: 200 },
  /** 승급 B 돌봄 활동 소개 (D) */
  guardianApplicationIntro: { min: 20, max: 200 },
  /** 공지 제목 (E) */
  noticeTitle: { min: 1, max: 40 },
  /** 공지 본문 (E) */
  noticeBody: { min: 1, max: 2000 },
  /** 운영자 초대 코드 메모 (E) */
  inviteCodeMemo: { min: 0, max: 30 },
} as const;

/** 거리 (00 §1, 03) */
export const DISTANCE = {
  /** 활동 동네 중심에서 이 반경 안이 활동 범위. 밥자리 열람·이웃 수호집사 찾기·위치 선택 경고에 쓴다 (C) */
  activityRadiusKm: 3,
  /** 같은 값의 미터 단위. PostGIS `ST_DWithin(…, 3000)`에 쓴다 (C, 03) */
  activityRadiusM: 3000,
} as const;

/** 기간(일) — "오늘"·"N일 뒤"는 모두 KST 기준 (00 §5.3) */
export const PERIOD_DAYS = {
  /** 활동 동네를 설정·변경하면 이 기간 동안 못 바꾼다 (C, 03) */
  neighborhoodChangeLock: 14,
  /** 탈퇴 후 같은 소셜 계정 재가입 차단 기간 (A, 01) */
  rejoinBlockAfterWithdrawal: 14,
} as const;

/** 서비스 기준 시간대. 서버는 UTC로 저장하고 날짜 계산은 항상 이 시간대로 한다 (00 §5.3) */
export const SERVICE_TIME_ZONE = 'Asia/Seoul';

/**
 * 급식 SOS 희망 시간대의 시각 범위(KST, 시 단위, end는 포함하지 않음) (D, 04).
 * `ANY`(상관없음)는 범위가 없어 넣지 않는다.
 * Cron ①은 `MORNING`이 12시, `AFTERNOON`이 18시를 지나면 알린다 (00 §7).
 */
export const SOS_TIME_SLOT_HOURS = {
  MORNING: { start: 6, end: 12 },
  AFTERNOON: { start: 12, end: 18 },
  EVENING: { start: 18, end: 24 },
} as const;

/** 개수 제한 */
export const COUNT_LIMIT = {
  /** 수호집사 활동 동네 1~2곳 (C, 03) */
  neighborhoods: { min: 1, max: 2 },
  /** 수호집사 초대 코드 평생 발급 수. 운영자는 제한 없음 (E, 05 / users.invite_code_issued_count) */
  guardianInviteCodes: 3,
  /** 안부 챙김 수가 이 값 이상이면 `🔥 동네 인기냥` 배지 (B, 02) */
  popularCatCareCount: 5,
  /** 지도 고양이 핀 최대 개수. 넘으면 응답에 `truncated: true` (C, 03) */
  mapPins: 300,
} as const;

/** 사진 장수 (00 §5.5) */
export const PHOTO_COUNT = {
  /** 프로필 사진 (A) */
  profile: { min: 0, max: 1 },
  /** 도감 등록 사진 (B) */
  catAnalysis: { min: 1, max: 1 },
  /** 밥자리 사진. 첫 장이 대표 (C) */
  feedingSpot: { min: 1, max: 3 },
  /** 승급 B 증빙 사진 (D) */
  guardianApplication: { min: 1, max: 5 },
} as const;

/** 이미지 업로드 (B, 00 §5.5) */
export const IMAGE_UPLOAD = {
  /**
   * 받는 형식(JPG·PNG·WebP·HEIC). HEIC는 JPG로 바꿔 저장한다.
   * MIME 문자열은 정책에 없어 E가 형식 이름을 옮긴 것이다. 일부 브라우저는 HEIC 파일의 type을
   * 비우거나 다르게 주므로 확장자 확인을 함께 할지는 `PhotoUploader` 담당(B)이 정한다.
   */
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/heic'],
  /** 원본 파일 최대 크기(바이트). 20MB 초과는 차단. 1MB = 1024×1024바이트로 계산했다(정책에 단위 정의 없음) */
  maxOriginalBytes: 20 * 1024 * 1024,
  /** 업로드 전 리사이즈 기준: 긴 변 약 이 길이(px) */
  resizeLongEdgePx: 2048,
} as const;

/** 초대 코드 (E·D, 05·04) */
export const INVITE_CODE = {
  /**
   * `GN-XXXX-XXXX`, X는 영문 대문자 또는 숫자. 수호집사 코드와 운영자 코드는 형식이 같다.
   * 입력 검사용 형식이다. 만들 때는 헷갈리는 글자(0 · O · 1 · I · L)를 빼고 나머지 31자에서 뽑는다(05 §6.8).
   * 입력은 앞뒤 공백 제거 · 대문자 변환 · 하이픈 없이 8자면 하이픈을 넣은 뒤 이 형식으로 검사한다.
   */
  pattern: /^GN-[A-Z0-9]{4}-[A-Z0-9]{4}$/,
  /** 예시(화면 placeholder 등) */
  example: 'GN-5JRV-3MKC',
} as const;
