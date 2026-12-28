// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A3` 상태·역할·초대 코드 배지
// 📍 이 파일: apps/admin/src/features/users/components/UserBadge.tsx
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — UserBadge.css.ts, utils/user-labels.ts
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일: 목록·상세에서 같은 모양의 작은 알약(배지)을 쓰게 해요.
import type { AdminUserInviteCodeDto, AdminUserListItemDto } from '@gilnyang/api/admin';

import { ROLE_LABELS, STATUS_LABELS } from '../utils/user-labels';
import { tone } from './UserBadge.css';

const STATUS_TONE = {
  ACTIVE: 'positive',
  SUSPENDED: 'critical',
  WITHDRAWN: 'neutral',
} as const;

/** `정상`·`정지`·`탈퇴` */
export function UserStatusBadge({ status }: { status: AdminUserListItemDto['status'] }) {
  return <span className={tone[STATUS_TONE[status]]}>{STATUS_LABELS[status]}</span>;
}

/** `집사`·`수호집사`. 탈퇴한 사용자는 역할이 없어서(`null`) 배지 대신 `-`를 보여요. */
export function UserRoleBadge({ role }: { role: AdminUserListItemDto['role'] }) {
  if (role === null) return <span>-</span>;
  return (
    <span className={tone[role === 'GUARDIAN_BUTLER' ? 'brand' : 'neutral']}>
      {ROLE_LABELS[role]}
    </span>
  );
}

const INVITE_CODE_LABELS = { UNUSED: '사용 전', USED: '사용됨', REVOKED: '회수됨' } as const;
const INVITE_CODE_TONE = { UNUSED: 'positive', USED: 'neutral', REVOKED: 'muted' } as const;

/** 초대 코드 상태: `사용 전`·`사용됨`·`회수됨`(회수됨은 시안에 없어 제안값) */
export function InviteCodeStatusBadge({ status }: { status: AdminUserInviteCodeDto['status'] }) {
  return <span className={tone[INVITE_CODE_TONE[status]]}>{INVITE_CODE_LABELS[status]}</span>;
}
