'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 승급 완료 화면 (승급 A · 위저드 공용)
// 📍 이 파일: apps/web/src/features/guardian/components/PromotionDoneView.tsx
// 🔨 상태: 구현(2026-12-24) — 동네 1곳 · 2곳 문구. ✕와 하단 버튼 모두 홈(지도)으로 가요(D 결정).
// 📚 정책 04 §6.14 · Figma `㉛` 98:142 · 104:2
// ══════════════════════════════════════════════════════════════
import { Button } from '@gilnyang/ui';

import type { PromotionRegion } from '../promotion-store';
import * as styles from './PromotionDoneView.css';
import { StepLayout } from './StepLayout';

export interface PromotionDoneViewProps {
  regions: PromotionRegion[];
  /** ✕ · `우리 동네 비밀 밥자리 지도 보기` */
  onGoMap: () => void;
}

export function PromotionDoneView({ regions, onGoMap }: PromotionDoneViewProps) {
  const [first, second] = regions;

  return (
    <StepLayout
      leading={{ icon: 'close', onClick: onGoMap }}
      footer={
        <Button variant="primary" size="lg" fullWidth onClick={onGoMap}>
          우리 동네 비밀 밥자리 지도 보기
        </Button>
      }
      flush
    >
      <div className={styles.body}>
        <div className={styles.illustration} aria-hidden>
          <span className={styles.shield}>🛡️</span>
          <span className={styles.check}>✓</span>
        </div>
        <h2 className={styles.title}>🌿 수호집사 승급이 완료되었어요!</h2>
        {second ? (
          <p className={styles.text}>
            이제{' '}
            <strong className={styles.strong}>
              {first?.regionName} / {second.regionName}
            </strong>
            <br />
            각각 <strong className={styles.strong}>반경 3km</strong> 이내의 비밀 밥자리와
            <br />
            긴급 제보를 확인할 수 있어요.
          </p>
        ) : (
          <p className={styles.text}>
            이제 <strong className={styles.strong}>{first?.regionName} 반경 3km</strong> 이내의
            <br />
            비밀 밥자리와 긴급 제보를
            <br />
            확인할 수 있어요.
          </p>
        )}
      </div>
    </StepLayout>
  );
}
