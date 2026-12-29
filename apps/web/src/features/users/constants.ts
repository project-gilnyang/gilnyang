// ══════════════════════════════════════════════════════════════
// 👤 담당: A — MY 홈(`MY1`~`MY4`) · 로그아웃(`MY12`) · 탈퇴(`MY13`) 상수
// 📍 이 파일: apps/web/src/features/users/constants.ts
// 🔨 상태: 구현(2026-12-29) — 문구는 Figma 그대로. 시안에 없는 오류 문구는 제안값(정책 미개정).
// 📚 근거 — 정책 01 §6.4(MY 홈 항목 · 승급 콜아웃 4종), §6.7(로그아웃 · 탈퇴), Figma `MY1`~`MY4`(350:466~350:625) · `MY12` 351:625 · `MY13` 351:673
// ══════════════════════════════════════════════════════════════

/** MY 홈에서 이동하는 주소예요. 다른 담당 화면은 주소로만 연결해요(features끼리 import하지 않음). */
export const MY_HREF = {
  home: '/',
  /** MY 홈(`MY1`~`MY4`). 프로필 수정에서 돌아갈 때 써요. */
  me: '/me',
  /** 프로필 수정 `MY5`~`MY6`(A) */
  profile: '/me/profile',
  /** 알림함 `MY9`(A) */
  notifications: '/notifications',
  /** 알림 설정 `MY11`(A) */
  notificationSettings: '/me/notification-settings',
  /** 활동 동네 `MY7`(C) */
  neighborhoods: '/me/neighborhoods',
  /** 초대 코드 `MY14`(E) */
  inviteCodes: '/me/invite-codes',
  /** 이용약관 `MY24`(E) */
  terms: '/terms',
  /** 개인정보 처리방침 `MY25`(E) */
  privacy: '/privacy',
  /** 승급 안내 `㉔`가 있는 돌봄 탭(D) */
  careTab: '/care-logs',
  /** 승급 B 접수 완료 화면(D). 심사 중이면 이 주소가 접수 완료를 바로 보여 줘요. */
  guardianApply: '/guardian/apply',
} as const;

/** `카카오로 로그인 중` 줄이에요. 모르는 제공사면 줄을 그리지 않아요. `dev`는 개발용 시드 계정이에요. */
export const PROVIDER_LINES: Readonly<Record<string, string>> = {
  kakao: '카카오로 로그인 중',
  naver: '네이버로 로그인 중',
  dev: '개발용 계정으로 로그인 중',
};

export const ROLE_LABEL = {
  BUTLER: '집사',
  GUARDIAN_BUTLER: '🌿 수호집사',
} as const;

export type CalloutKind = 'apply' | 'pending' | 'rejected';
export type CalloutTone = 'positive' | 'warning' | 'neutral';

export interface CalloutContent {
  emoji: string;
  title: string;
  description: string;
  tone: CalloutTone;
  href: string;
}

/** 승급 콜아웃 3종이에요(수호집사는 콜아웃이 없어요). */
export const CALLOUTS: Readonly<Record<CalloutKind, CalloutContent>> = {
  apply: {
    emoji: '🌿',
    title: '수호집사가 되어 동네 냥이를 지켜요',
    description: '승급 신청하기',
    tone: 'positive',
    href: MY_HREF.careTab,
  },
  pending: {
    emoji: '⏳',
    title: '수호집사 승급 심사 중',
    description: '결과는 알림으로 알려 드려요',
    tone: 'warning',
    href: MY_HREF.guardianApply,
  },
  rejected: {
    emoji: '📝',
    title: '승급 신청이 반려됐어요',
    description: '언제든 다시 신청할 수 있어요',
    tone: 'neutral',
    href: MY_HREF.careTab,
  },
};

/** `MY12` 로그아웃 확인 */
export const LOGOUT_MODAL = {
  title: '로그아웃할까요?',
  description: '로그아웃해도 내 활동 기록은 그대로 남아 있어요.',
  cancel: '취소',
  confirm: '로그아웃',
} as const;

/** `MY13` 탈퇴 확인 */
export const WITHDRAW_MODAL = {
  title: '정말 탈퇴할까요?',
  lines: [
    '진행 중인 급식 SOS는 자동으로 마감돼요.',
    '밥자리와 급식 기록은 삭제되고 되돌릴 수 없어요.',
    '냥이 카드는 ‘탈퇴한 사용자’ 이름으로 남아요.',
    '탈퇴 후 14일 동안은 다시 가입할 수 없어요.',
  ],
  cancel: '취소',
  confirm: '탈퇴하기',
} as const;

/** 시안에 없는 실패 문구예요(제안값, 정책 미개정). */
export const LOGOUT_FAILED_MESSAGE = '로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.';
export const WITHDRAW_FAILED_MESSAGE = '탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요.';
export const PROFILE_LOAD_FAILED = '내 정보를 불러오지 못했어요';

/** 프로필 수정(`MY5`~`MY6`) 문구예요. 시안(Figma `351:508` · `360:590` · `351:520` · `402:617`) 그대로예요. */
export const PROFILE_EDIT = {
  title: '프로필 수정',
  photoLabel: '프로필 사진',
  nicknameLabel: '닉네임',
  helper: '한글·영문·숫자·밑줄(_)로 2~10자까지 쓸 수 있어요.',
  /** 서버가 400 `NICKNAME_UNAVAILABLE`로 거절했을 때(중복 · 금칙어) */
  unavailable: '이미 사용 중이거나 쓸 수 없는 닉네임이에요.',
  save: '저장',
  /** 네트워크 오류 등 그 밖의 저장 실패(`MY5-3`) */
  saveFailed: '저장하지 못했어요. 다시 시도해 주세요.',
} as const;
