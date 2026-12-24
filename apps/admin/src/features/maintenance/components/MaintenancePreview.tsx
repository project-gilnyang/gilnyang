// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A5` 오른쪽 "미리보기 · 점검 화면"
// 📍 이 파일: apps/admin/src/features/maintenance/components/MaintenancePreview.tsx
// 🔨 상태: 구현(2026-12-24) — Figma `A5` `646:811`의 `㊽-1` 축소판
// 🔗 협력 및 연결 — MaintenanceForm.tsx(입력 중인 값을 넘겨 줌), @gilnyang/shared(문구·시간 규칙은 사용자 화면과 같은 것)
// 📚 근거 — 01 §7.3(`A5`) "미리보기: 사용자 ㊽-1과 같은 규칙", 01 §6.8
//
// 이 파일이 하는 일
//   운영자가 저장하기 전에 사용자에게 어떻게 보일지 미리 보여 줘요(저장·API 호출은 하지 않아요).
//   - 제목은 고정, 본문은 비면 기본 문구, 시간 상자는 시작·종료가 둘 다 있을 때만 보여요.
//   - 문구와 시간 규칙은 사용자 화면과 같은 값(@gilnyang/shared)을 써서 미리보기와 실제 화면이 어긋나지 않아요.
import { MAINTENANCE_EMOJI, MAINTENANCE_TIME_LABEL, MAINTENANCE_TITLE } from '@gilnyang/shared';

import * as styles from './MaintenancePage.css';

interface MaintenancePreviewProps {
  /** 보여 줄 안내 문구예요(비어 있으면 호출하는 쪽에서 기본 문구로 바꿔서 넘겨요). */
  message: string;
  /** `12월 3일 (목) 02:00 ~ 05:00` 같은 시간 문구예요. 없으면 시간 상자를 숨겨요. */
  period: string | null;
}

export function MaintenancePreview({ message, period }: MaintenancePreviewProps) {
  return (
    <section className={styles.previewPanel} aria-labelledby="maintenance-preview-title">
      <h2 id="maintenance-preview-title" className={styles.panelTitle}>
        미리보기 · 점검 화면
      </h2>
      <div className={styles.previewStage}>
        <div className={styles.phone}>
          <div className={styles.previewEmoji} aria-hidden="true">
            {MAINTENANCE_EMOJI}
          </div>
          <p className={styles.previewTitle}>{MAINTENANCE_TITLE}</p>
          <p className={styles.previewMessage}>{message}</p>
          {period ? (
            <div className={styles.previewTimeBox}>
              <p className={styles.previewTimeLabel}>{MAINTENANCE_TIME_LABEL}</p>
              <p className={styles.previewTimeValue}>{period}</p>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
