// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 화면 조합
// 📍 이 파일: apps/web/src/features/suspended/components/SuspendedPage.tsx
// 🔨 상태: 구현(2026-12-23) — `㊽-2` 정지된 계정 안내
// 🔗 협력 및 연결 — SuspendedPage.css.ts, hooks/useSuspended.ts, constants.ts, app/(app)/suspended/page.tsx, @gilnyang/ui(Button)
// 📚 근거 — 01 §6.8, Figma `㊽-2` `623:674`
//
// 화면 구성(위에서 아래): 이모지 원 → 제목 → 안내 문구 → `로그아웃` 버튼
// 정지 사유는 보여 주지 않아요(정책). 갈 곳이 로그아웃뿐이라 다른 버튼·탭 바는 없어요.
'use client';

import { Button } from '@gilnyang/ui';

import {
  LOGOUT_LABEL,
  SUSPENDED_DESCRIPTION,
  SUSPENDED_EMOJI,
  SUSPENDED_TITLE,
} from '../constants';
import { useSuspended } from '../hooks/useSuspended';
import * as styles from './SuspendedPage.css';

export function SuspendedPage() {
  const { isChecking, isLoggingOut, logout } = useSuspended();

  return (
    <main className={isChecking ? styles.rootChecking : styles.root} aria-hidden={isChecking}>
      <div className={styles.emojiCircle} aria-hidden="true">
        {SUSPENDED_EMOJI}
      </div>
      <h1 className={styles.title}>{SUSPENDED_TITLE}</h1>
      <p className={styles.description}>{SUSPENDED_DESCRIPTION}</p>
      <div className={styles.action}>
        <Button
          variant="neutral"
          size="lg"
          fullWidth
          loading={isLoggingOut}
          onClick={logout}
          className={styles.logoutButton}
        >
          {LOGOUT_LABEL}
        </Button>
      </div>
    </main>
  );
}
