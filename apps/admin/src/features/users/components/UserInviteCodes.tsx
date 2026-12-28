// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A3` 사용자 상세의 "초대 코드" 카드
// 📍 이 파일: apps/admin/src/features/users/components/UserInviteCodes.tsx
// 🔨 상태: 구현(2026-12-28) — Figma 상세 `645:906`
// 🔗 협력 및 연결 — UserBadge.tsx, UserDetail.css.ts
// 📚 근거 — 01 §7.2: 수호집사만, 보유 코드를 읽기 전용으로 보여 줘요(E의 `invite_codes`를 서버가 읽어서 내려줘요).
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일: `발급 n/3`과 코드 목록(코드 · 발급일 · 사용일 · 상태)을 보여 줘요.
//   코드를 쓴 사람은 서버가 아예 내려주지 않아서 화면에도 없어요(안내 문구와 같아요).
import type { AdminUserInviteCodesDto } from '@gilnyang/api/admin';
import { COUNT_LIMIT } from '@gilnyang/shared';

import { formatDate } from '../utils/user-labels';
import { InviteCodeStatusBadge } from './UserBadge';
import * as styles from './UserDetail.css';

export function UserInviteCodes({ inviteCodes }: { inviteCodes: AdminUserInviteCodesDto }) {
  const { issuedCount, codes } = inviteCodes;

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <h2 className={styles.panelTitle}>초대 코드</h2>
        <span className={styles.panelMeta}>
          발급 {issuedCount}/{COUNT_LIMIT.guardianInviteCodes}
        </span>
      </div>
      {codes.length > 0 && (
        <ul className={styles.codeList}>
          {codes.map(({ code, status, issuedAt, usedAt }) => (
            <li key={code} className={styles.codeItem}>
              <div className={styles.codeText}>
                <span className={styles.code}>{code}</span>
                <span className={styles.codeDates}>
                  발급 {formatDate(issuedAt)}
                  {usedAt && ` · 사용 ${formatDate(usedAt)}`}
                </span>
              </div>
              <InviteCodeStatusBadge status={status} />
            </li>
          ))}
        </ul>
      )}
      <p className={styles.footnote}>
        사용한 사람은 사용자 앱과 같이 보여 주지 않아요. 운영자는 코드 상태만 확인해요.
      </p>
    </section>
  );
}
