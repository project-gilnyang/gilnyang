'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A3` 사용자 상세의 "계정 관리" 카드와 정지·해제 확인 창
// 📍 이 파일: apps/admin/src/features/users/components/UserAccountCard.tsx
// 🔨 상태: 구현(2026-12-28) — Figma `A3-1` `645:906`·`A3-2` `645:971`·`A3-3` `650:755`·`A3-4` `650:826`·`A3-5` `653:730`
// 🔗 협력 및 연결 — hooks/useUserSuspension.ts, E 공통 `Modal`·`Button`
// 📚 근거 — 01 §7.2: 정지 = 서비스 이용 불가 + 올린 콘텐츠 숨김 + 진행 중 급식 SOS 자동 마감(기간·사유 없음),
//          해제 = 상태만 되돌림(정지 때 마감된 SOS는 되돌리지 않음)
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일: 상태에 따라 세 가지 카드를 보여 줘요.
//   정상    → 안내 + 빨간 `계정 정지` 버튼 → 확인 창(빨강) → 정지
//   정지    → 안내 + 어두운 `정지 해제` 버튼 → 확인 창(중립) → 해제
//   탈퇴    → "탈퇴 계정 안내"만(할 수 있는 동작이 없어요)
//
// 이 카드는 부모가 `key={status}`를 줘요. 상태가 바뀌면 카드가 새로 만들어져서
// 닫히지 않은 확인 창이 다음 상태의 카드에서 다시 뜨는 일이 없어요.
import { useState } from 'react';

import type { GetAdminUserResponseDto } from '@gilnyang/api/admin';
import { Button, Modal } from '@gilnyang/ui';

import { useUserSuspension } from '../hooks/useUserSuspension';
import * as styles from './UserDetail.css';

export function UserAccountCard({ user }: { user: GetAdminUserResponseDto }) {
  if (user.status === 'WITHDRAWN') return <WithdrawnCard />;
  return user.status === 'SUSPENDED' ? (
    <SuspendedCard userId={user.id} />
  ) : (
    <ActiveCard userId={user.id} />
  );
}

/** 정상 계정: 정지 버튼 + 빨간 확인 창 */
function ActiveCard({ userId }: { userId: number }) {
  const [open, setOpen] = useState(false);
  const { suspend, pending } = useUserSuspension(userId);

  return (
    <section className={styles.panel}>
      <h2 className={styles.panelTitle}>계정 관리</h2>
      <p className={styles.description}>
        정지하면 이 사용자는 서비스를 이용할 수 없고, 올린 냥이 카드 · 밥자리가 모두 보이지 않게
        돼요. 진행 중인 급식 SOS는 자동으로 마감돼요. 정지 기간 · 사유는 따로 두지 않아요.
      </p>
      <Button appearance="admin" size="md" variant="danger" fullWidth onClick={() => setOpen(true)}>
        계정 정지
      </Button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="이 계정을 정지할까요?"
        description="정지하면 이 사용자는 서비스를 이용할 수 없고, 올린 냥이 카드 · 밥자리가 모두 보이지 않게 돼요. 진행 중인 급식 SOS는 자동으로 마감돼요."
        cancelText="취소"
        confirmText="정지하기"
        confirmVariant="danger"
        loading={pending}
        onConfirm={async () => {
          await suspend();
          setOpen(false);
        }}
      />
    </section>
  );
}

/** 정지된 계정: 해제 버튼 + 중립 확인 창 */
function SuspendedCard({ userId }: { userId: number }) {
  const [open, setOpen] = useState(false);
  const { unsuspend, pending } = useUserSuspension(userId);

  return (
    <section className={styles.panel}>
      <h2 className={styles.panelTitle}>계정 관리</h2>
      <p className={styles.description}>
        정지된 계정이에요. 해제하면 이 사용자는 다시 로그인해서 서비스를 쓸 수 있고, 숨겨졌던 냥이
        카드 · 밥자리가 다시 보여요.
      </p>
      <Button
        appearance="admin"
        size="md"
        variant="neutral"
        fullWidth
        onClick={() => setOpen(true)}
      >
        정지 해제
      </Button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="이 계정의 정지를 해제할까요?"
        description="해제하면 이 사용자는 다시 로그인해서 서비스를 쓸 수 있고, 숨겨졌던 냥이 카드 · 밥자리가 다시 보여요."
        cancelText="취소"
        confirmText="해제하기"
        confirmVariant="neutral"
        loading={pending}
        onConfirm={async () => {
          await unsuspend();
          setOpen(false);
        }}
      />
    </section>
  );
}

/** 탈퇴한 계정: 읽기 전용이라 동작 없이 안내만 있어요(`A3-5`). */
function WithdrawnCard() {
  return (
    <section className={styles.panel}>
      <h2 className={styles.panelTitle}>탈퇴 계정 안내</h2>
      <p className={styles.description}>
        탈퇴한 계정이라 할 수 있는 동작이 없어요. 프로필 · 소셜 연동 정보 · 알림은 파기됐고, 냥이
        카드만 ‘탈퇴한 사용자’ 이름으로 남아 있어요. 재가입 가능일 전에는 같은 소셜 계정으로 다시
        가입할 수 없어요.
      </p>
    </section>
  );
}
