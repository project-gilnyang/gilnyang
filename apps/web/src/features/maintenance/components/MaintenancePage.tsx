// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 화면 조합
// 📍 이 파일: apps/web/src/features/maintenance/components/MaintenancePage.tsx
// 🔨 상태: 구현(2026-12-23) — `㊽-1` 점검 중(서비스 일시 중단 안내)
// 🔗 협력 및 연결 — MaintenancePage.css.ts, hooks/useMaintenance.ts, constants.ts, app/(app)/maintenance/page.tsx
// 📚 근거 — 01 §6.8, Figma `㊽-1` `620:674`
//
// 화면 구성(위에서 아래): 이모지 원 → 제목(고정) → 안내 문구(비우면 기본 문구) → 점검 시간 상자(시작 · 종료 둘 다 있을 때만)
// 점검 중에는 갈 곳이 없어서 버튼이 없어요(Figma도 없음). 탭 바도 없어요((app) 그룹의 탭 레이아웃 밖).
'use client';

import { MAINTENANCE_EMOJI, MAINTENANCE_TIME_LABEL, MAINTENANCE_TITLE } from '../constants';
import { useMaintenance } from '../hooks/useMaintenance';
import * as styles from './MaintenancePage.css';

export function MaintenancePage() {
  const { isChecking, message, period } = useMaintenance();

  return (
    <main className={isChecking ? styles.rootChecking : styles.root} aria-hidden={isChecking}>
      <div className={styles.emojiCircle} aria-hidden="true">
        {MAINTENANCE_EMOJI}
      </div>
      <h1 className={styles.title}>{MAINTENANCE_TITLE}</h1>
      <p className={styles.description}>{message}</p>
      {period ? (
        <section className={styles.timeBox}>
          <p className={styles.timeLabel}>{MAINTENANCE_TIME_LABEL}</p>
          <p className={styles.timeValue}>{period}</p>
        </section>
      ) : null}
    </main>
  );
}
