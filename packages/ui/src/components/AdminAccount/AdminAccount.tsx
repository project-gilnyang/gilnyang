// 담당 E · 운영자 정보 표시만 담당한다. 인증과 화면 이동은 앱이 처리한다.
import clsx from 'clsx';

import * as styles from './AdminAccount.css';

export type AdminAccountState =
  | { status: 'loading' }
  | { status: 'ready'; email: string }
  | { status: 'error'; onRetry: () => void; retrying?: boolean };

export interface AdminAccountProps {
  state: AdminAccountState;
  onLogout?: () => void;
  loggingOut?: boolean;
  className?: string;
}

export function AdminAccount({
  state,
  onLogout,
  loggingOut = false,
  className,
}: AdminAccountProps) {
  return (
    <section className={clsx(styles.box, className)} aria-label="운영자 계정">
      <div>
        <p className={styles.label}>운영자</p>
        {state.status === 'ready' && <p className={styles.value}>{state.email}</p>}
        {state.status === 'loading' && (
          <p role="status" className={styles.value}>
            계정 정보 대기 중…
          </p>
        )}
        {state.status === 'error' && (
          <p role="alert" className={styles.value}>
            불러오지 못했어요
          </p>
        )}
      </div>
      {state.status === 'error' && (
        <button
          type="button"
          className={styles.action}
          disabled={state.retrying}
          onClick={state.onRetry}
        >
          {state.retrying ? '다시 시도 중…' : '다시 시도'}
        </button>
      )}
      {onLogout && (
        <button type="button" className={styles.action} disabled={loggingOut} onClick={onLogout}>
          {loggingOut ? '로그아웃 중…' : '로그아웃'}
        </button>
      )}
    </section>
  );
}
