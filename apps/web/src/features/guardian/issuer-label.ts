// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 초대 코드 발급자 표시
// 📍 이 파일: apps/web/src/features/guardian/issuer-label.ts
// 🔨 상태: 구현(2026-12-24) — 초대 코드 단계(`㉚`)와 위저드 최종 확인(Step 4)이 같이 써요.
// 📚 정책 04 §6.15 발급자 표시 — USER `@닉네임` · ADMIN `운영자` · WITHDRAWN `탈퇴한 사용자`
// ══════════════════════════════════════════════════════════════
import type { InviteIssuerType } from '@gilnyang/api/user';

export function issuerLabel(type: InviteIssuerType, nickname: string): string {
  if (type === 'ADMIN') return '운영자';
  if (type === 'WITHDRAWN') return '탈퇴한 사용자';
  return `@${nickname}`;
}
