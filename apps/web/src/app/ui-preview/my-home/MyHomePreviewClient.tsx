// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 개발 전용 MY 홈 미리보기
// 📍 이 파일: apps/web/src/app/ui-preview/my-home/MyHomePreviewClient.tsx
// 🔨 상태: development 전용. 시드 계정에는 승급 신청이 없어서 `심사 중`·`반려` 화면을 이 가짜 값으로 확인해요.
// 🔗 협력 및 연결 — features/users의 MyHomeView · LogoutModal · WithdrawModal(실제 화면과 같은 부품)
// ══════════════════════════════════════════════════════════════
'use client';

import { useState } from 'react';

import { AppLayout, SnackbarHost, enqueueSnackbar } from '@gilnyang/ui';

import {
  LogoutModal,
  MyHomeView,
  WithdrawModal,
  type MyHomeStatus,
  type MyHomeUser,
} from '@/features/users';

import * as styles from './MyHomePreview.css';

type Scenario = 'apply' | 'pending' | 'rejected' | 'guardian';

const BASE_USER: MyHomeUser = {
  nickname: '연남_초보집사',
  profileImageUrl: null,
  provider: 'kakao',
  role: 'BUTLER',
  latestApplication: null,
};

const SCENARIOS: Record<Scenario, { label: string; user: MyHomeUser }> = {
  apply: { label: 'MY1 · 신청 없음', user: BASE_USER },
  pending: {
    label: 'MY2 · 심사 중',
    user: { ...BASE_USER, latestApplication: { status: 'PENDING' } },
  },
  rejected: {
    label: 'MY3 · 반려',
    user: { ...BASE_USER, latestApplication: { status: 'REJECTED' } },
  },
  guardian: {
    label: 'MY4 · 수호집사',
    user: { ...BASE_USER, role: 'GUARDIAN_BUTLER' },
  },
};

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function MyHomePreviewClient() {
  const [scenario, setScenario] = useState<Scenario>('apply');
  const [status, setStatus] = useState<MyHomeStatus>('ready');
  const [hasUnread, setHasUnread] = useState(true);
  const [failConfirm, setFailConfirm] = useState(false);
  const [modal, setModal] = useState<'logout' | 'withdraw' | null>(null);

  /** 가짜 확인: 0.8초 뒤 성공하거나(실패 켜짐이면) 오류를 던져요. */
  const fakeConfirm = async () => {
    await wait(800);
    if (failConfirm) throw new Error('preview failure');
    setModal(null);
    enqueueSnackbar('(미리보기) 성공하면 여기서 홈으로 이동해요.');
  };

  return (
    <>
      <div className={styles.controls}>
        <p className={styles.note}>
          개발 전용 화면이에요. 실제 API를 부르지 않고 가짜 값으로 그려요.
        </p>
        <div className={styles.group}>
          {(Object.keys(SCENARIOS) as Scenario[]).map((key) => (
            <button
              key={key}
              type="button"
              className={styles.chip({ active: status === 'ready' && scenario === key })}
              onClick={() => {
                setScenario(key);
                setStatus('ready');
              }}
            >
              {SCENARIOS[key].label}
            </button>
          ))}
          <button
            type="button"
            className={styles.chip({ active: status === 'loading' })}
            onClick={() => setStatus('loading')}
          >
            로딩
          </button>
          <button
            type="button"
            className={styles.chip({ active: status === 'error' })}
            onClick={() => setStatus('error')}
          >
            오류
          </button>
        </div>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={hasUnread}
            onChange={(event) => setHasUnread(event.target.checked)}
          />
          벨 빨간 점
        </label>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={failConfirm}
            onChange={(event) => setFailConfirm(event.target.checked)}
          />
          모달 확인을 실패시키기
        </label>
      </div>

      <AppLayout>
        <MyHomeView
          status={status}
          user={SCENARIOS[scenario].user}
          hasUnread={hasUnread}
          onRetry={() => setStatus('ready')}
          onLogout={() => setModal('logout')}
          onWithdraw={() => setModal('withdraw')}
        />
      </AppLayout>

      <LogoutModal
        open={modal === 'logout'}
        onOpenChange={(open) => !open && setModal(null)}
        onConfirm={fakeConfirm}
        onError={() => enqueueSnackbar('(미리보기) 로그아웃 실패 스낵바')}
      />
      <WithdrawModal
        open={modal === 'withdraw'}
        onOpenChange={(open) => !open && setModal(null)}
        onConfirm={fakeConfirm}
        onError={() => enqueueSnackbar('(미리보기) 탈퇴 실패 스낵바')}
      />
      <SnackbarHost />
    </>
  );
}
