'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — SOS 발송 완료 화면 (⑮)
// 📍 이 파일: apps/web/src/features/feeding-sos/components/SosSentView.tsx
// 🔨 상태: 구현(2026-12-22) — 작성 응답(SOS 상세)으로 그려요. `확인`은 밥자리 상세 ⑥으로(replace, 뒤로 가기로 폼에 돌아오지 않게).
// 📚 정책 04 §6.6 · Figma `⑮` 86:2
// ══════════════════════════════════════════════════════════════
import type { SosDetailResponseDto } from '@gilnyang/api/user';
import { Button } from '@gilnyang/ui';

import { formatSchedule } from '../sos-form';
import * as formStyles from './SosCreatePage.css';
import * as styles from './SosSentView.css';

export interface SosSentViewProps {
  sos: SosDetailResponseDto;
  onConfirm: () => void;
}

export function SosSentView({ sos, onConfirm }: SosSentViewProps) {
  return (
    <div className={styles.page}>
      <div className={styles.illustration} aria-hidden>
        <span className={styles.sirenCircle}>🚨</span>
        <span className={styles.checkCircle}>✓</span>
      </div>

      <h1 className={styles.title}>🚨 SOS 요청을 보냈어요</h1>
      <p className={styles.description}>
        {'반경 3km 이내 수호집사님들께 알림이 전달됐어요.\n누군가 수락하면 바로 알려드릴게요.'}
      </p>

      <dl className={styles.infoBox}>
        <div className={styles.infoRow}>
          <dt className={styles.infoLabel}>대상 밥자리</dt>
          <dd className={styles.infoValue}>{sos.spot.alias}</dd>
        </div>
        <div className={styles.infoRow}>
          <dt className={styles.infoLabel}>요청 일정</dt>
          <dd className={styles.infoValue}>{formatSchedule(sos.targetDate, sos.timeSlot)}</dd>
        </div>
        <div className={styles.infoRow}>
          <dt className={styles.infoLabel}>현재 상태</dt>
          <dd className={styles.infoValue}>반경 3km 수호집사 응답 대기 중</dd>
        </div>
      </dl>

      <p className={styles.footnote}>
        사정이 해결되면 밥자리 상세에서 언제든 요청을 마감할 수 있어요.
      </p>

      <div className={formStyles.ctaDock}>
        <div className={formStyles.ctaInner}>
          <Button variant="primary" size="lg" fullWidth onClick={onConfirm}>
            확인
          </Button>
        </div>
      </div>
    </div>
  );
}
