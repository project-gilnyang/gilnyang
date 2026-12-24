// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 위저드 Step 4 · 최종 확인 본문
// 📍 이 파일: apps/web/src/features/guardian/components/ConfirmStep.tsx
// 🔨 상태: 구현(2026-12-24) — Step 1~3에서 고른 값을 보여 줘요. 동네 2곳은 `A · B`로 이어 써요(D 결정, Figma는 1곳만).
// 📚 정책 04 §6.14 · Figma Step 4 `79:72`
// ══════════════════════════════════════════════════════════════
import { issuerLabel } from '../issuer-label';
import type { CheckedInviteCode, PromotionRegion } from '../promotion-store';
import * as styles from './ConfirmStep.css';
import { StepIntro } from './StepLayout';

export interface ConfirmStepProps {
  checked: CheckedInviteCode;
  regions: PromotionRegion[];
}

export function ConfirmStep({ checked, regions }: ConfirmStepProps) {
  return (
    <>
      <StepIntro
        title="🎉 수호집사 인증 준비 완료!"
        text="아래 설정 내용을 확인하고 승급을 완료하면 바로 수호집사 활동이 시작돼요."
      />
      <ul className={styles.summary}>
        <li className={styles.row}>
          <span className={styles.rowLabel}>{'•  초대 수호집사: '}</span>
          <span className={styles.nickname}>
            {issuerLabel(checked.issuerType, checked.issuerNickname)}
          </span>
        </li>
        <li>
          {`•  활동 거점 (${regions.length}): ${regions.map((region) => region.regionName).join(' · ')}`}
        </li>
        <li>{'•  열람 및 쿨타임: 반경 3km · 변경 14일'}</li>
      </ul>
    </>
  );
}
