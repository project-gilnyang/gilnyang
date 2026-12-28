// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A3` 사용자 관리: 화면에 보여 줄 글자 만들기
// 📍 이 파일: apps/admin/src/features/users/utils/user-labels.ts
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — components/UsersPage.tsx, components/UserDetail.tsx
// 📚 근거 — 01 §7.2(`A3`), Figma 목록 `645:757`·상세 `645:906`·탈퇴 상세 `653:730`
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일: 서버가 준 코드값(`naver`, `GUARDIAN_BUTLER` …)을 시안의 글자로 바꿔요.
import type { AdminUserPromotionDto } from '@gilnyang/api/admin';
import { toKst } from '@gilnyang/shared';

/** 로그인 수단 코드 → 글자. 서버는 DB에 저장된 코드값을 그대로 줘요(ERD는 대문자, 실제는 소문자). */
const PROVIDER_LABELS: Record<string, string> = {
  naver: '네이버',
  kakao: '카카오',
  dev: '개발용',
};

/** 탈퇴한 사용자는 `null`이라 `-`예요. 모르는 코드는 그대로 보여 줘서 숨기지 않아요. */
export function providerLabel(provider: string | null): string {
  if (provider === null) return '-';
  return PROVIDER_LABELS[provider] ?? provider;
}

export const ROLE_LABELS = { BUTLER: '집사', GUARDIAN_BUTLER: '수호집사' } as const;
export const STATUS_LABELS = { ACTIVE: '정상', SUSPENDED: '정지', WITHDRAWN: '탈퇴' } as const;

/** 2026.11.21 */
export const formatDate = (value: string) => toKst(value).format('YYYY.MM.DD');
/** 2026.11.25 09:12 */
export const formatDateTime = (value: string) => toKst(value).format('YYYY.MM.DD HH:mm');

/**
 * 상세의 `승급` 행 글자예요(정책 01 §7.2).
 * 수호집사: `수호집사 · 2026.10.05 승급(초대 코드)` / 집사: `신청 없음` · `심사 중 (… 신청)` · `반려 (…)`
 */
export function promotionText({ kind, date, type }: AdminUserPromotionDto): string {
  switch (kind) {
    case 'PROMOTED': {
      const how = type === 'EVIDENCE' ? '활동 증빙' : '초대 코드';
      return date ? `수호집사 · ${formatDate(date)} 승급(${how})` : `수호집사 · 승급(${how})`;
    }
    case 'PENDING':
      return date ? `심사 중 (${formatDate(date)} 신청)` : '심사 중';
    case 'REJECTED':
      return date ? `반려 (${formatDate(date)})` : '반려';
    default:
      return '신청 없음';
  }
}
