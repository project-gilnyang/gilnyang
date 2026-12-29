// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 로그아웃 확인(`MY12`) · 탈퇴 확인(`MY13`) 모달
// 📍 이 파일: apps/web/src/features/users/components/AccountModals.tsx
// 🔨 상태: 구현(2026-12-29) — 공통 `Modal`(E)에 문구와 확인 버튼 색만 정해서 써요. API는 부르지 않고 `onConfirm`으로 받아요.
// 📚 근거 — 정책 01 §6.7, Figma `MY12` 351:625(확인 버튼 Neutral) · `MY13` 351:673(확인 버튼 Danger, AlertDialog 명세)
// ══════════════════════════════════════════════════════════════
//
// `onConfirm`이 실패하면 공통 Modal이 `onError`로 알려 줘요. 모달은 열린 채로 남고(다시 누를 수 있어요)
// 실패 스낵바는 부르는 쪽이 `onError`에서 띄워요. 성공하면 부르는 쪽이 홈으로 이동해요.
'use client';

import { Modal } from '@gilnyang/ui';

import { LOGOUT_MODAL, WITHDRAW_MODAL } from '../constants';
import * as styles from './UsersPage.css';

interface AccountModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 확인을 누르면 부릅니다. 던지면 `onError`로 가요. */
  onConfirm: () => Promise<void>;
  onError: (error: unknown) => void;
}

/** `MY12` 로그아웃 확인 */
export function LogoutModal({ open, onOpenChange, onConfirm, onError }: AccountModalProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={LOGOUT_MODAL.title}
      description={LOGOUT_MODAL.description}
      cancelText={LOGOUT_MODAL.cancel}
      confirmText={LOGOUT_MODAL.confirm}
      confirmVariant="neutral"
      onConfirm={onConfirm}
      onError={onError}
    />
  );
}

/** `MY13` 탈퇴 확인 — 되돌릴 수 없어서 확인 버튼이 빨강(danger)이에요. */
export function WithdrawModal({ open, onOpenChange, onConfirm, onError }: AccountModalProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={WITHDRAW_MODAL.title}
      cancelText={WITHDRAW_MODAL.cancel}
      confirmText={WITHDRAW_MODAL.confirm}
      confirmVariant="danger"
      onConfirm={onConfirm}
      onError={onError}
    >
      <div className={styles.withdrawLines}>
        {WITHDRAW_MODAL.lines.map((line) => (
          <p key={line} className={styles.withdrawLine}>
            {line}
          </p>
        ))}
      </div>
    </Modal>
  );
}
