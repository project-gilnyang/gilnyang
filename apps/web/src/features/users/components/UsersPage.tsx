// ══════════════════════════════════════════════════════════════
// 👤 담당: A — MY 홈 화면 조합 (`MY1`~`MY4` · 로그아웃 `MY12` · 탈퇴 `MY13`)
// 📍 이 파일: apps/web/src/features/users/components/UsersPage.tsx
// 🔨 상태: 구현(2026-12-29) — API 연결(useMyHome) + 화면(MyHomeView) + 확인 모달(AccountModals). 프로필 수정(`MY5`)은 다음 단계.
// 🔗 협력 및 연결 — hooks/useUsers.ts, MyHomeView.tsx, AccountModals.tsx
// 📚 근거 — 정책 01 §6.4 · §6.7
// ══════════════════════════════════════════════════════════════
'use client';

import { useState } from 'react';

import { enqueueSnackbar } from '@gilnyang/ui';

import { LOGOUT_FAILED_MESSAGE, WITHDRAW_FAILED_MESSAGE } from '../constants';
import { useMyHome } from '../hooks/useUsers';
import type { MyHomeUser } from '../my-home';
import { LogoutModal, WithdrawModal } from './AccountModals';
import { MyHomeView, type MyHomeStatus } from './MyHomeView';

export function UsersPage() {
  const { me, hasUnread, logout, withdraw } = useMyHome();
  const [modal, setModal] = useState<'logout' | 'withdraw' | null>(null);

  // 처음 불러오는 중이면 loading, 데이터가 없는데 오류면 error예요(이미 받은 값이 있으면 다시 불러오다 실패해도 그대로 보여요).
  const status: MyHomeStatus = me.data ? 'ready' : me.isError ? 'error' : 'loading';
  const user: MyHomeUser | undefined = me.data;

  return (
    <>
      <MyHomeView
        status={status}
        user={user}
        hasUnread={hasUnread}
        onRetry={() => void me.refetch()}
        retrying={me.isFetching}
        onLogout={() => setModal('logout')}
        onWithdraw={() => setModal('withdraw')}
      />
      <LogoutModal
        open={modal === 'logout'}
        onOpenChange={(open) => !open && setModal(null)}
        onConfirm={logout}
        onError={() => enqueueSnackbar(LOGOUT_FAILED_MESSAGE)}
      />
      <WithdrawModal
        open={modal === 'withdraw'}
        onOpenChange={(open) => !open && setModal(null)}
        onConfirm={withdraw}
        onError={() => enqueueSnackbar(WITHDRAW_FAILED_MESSAGE)}
      />
    </>
  );
}
