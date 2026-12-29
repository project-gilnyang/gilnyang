// 담당 E · A7 운영자 초대 코드
import type { AdminInviteCodeItemDto } from '@gilnyang/api/admin';
import { labels } from '../utils/invite-code-status';
import { chips } from './InviteCodesPage.css';
export function InviteCodeStatusChip({ status }: { status: AdminInviteCodeItemDto['status'] }) {
  return <span className={chips[status]}>{labels[status]}</span>;
}
