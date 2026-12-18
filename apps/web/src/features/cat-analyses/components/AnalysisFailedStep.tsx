// ══════════════════════════════════════════════════════════════
// 👤 담당: B — ㉜-2 인식 실패 · ㉜-3 분석 오류
// 📍 이 파일: apps/web/src/features/cat-analyses/components/AnalysisFailedStep.tsx
// 🔨 상태: Figma `267:332` · `267:384` 기준.
//   - ㉜-2: 원인(없음 · 여러 마리 · 흐림 · 사람이 보임)을 나눠 안내하지 않고 공통 문구 하나만 보여 준다.
//   - ㉜-3: `다시 시도하기`는 횟수 제한 없이 같은 사진으로 다시 분석한다. AI 없이 직접 입력하는 길은 없다.
// 📚 근거 — 02 §6.4 실패 화면 표.
// ══════════════════════════════════════════════════════════════
import { Button } from '@gilnyang/ui';

import { AnalysisPhoto } from './AnalysisPhoto';
import { RegisterHeader } from './RegisterHeader';
import * as styles from './AnalysisFailedStep.css';

export interface AnalysisFailedStepProps {
  kind: 'recognition' | 'error';
  photoSrc: string | null;
  /** ㉜-2 `다른 사진 고르기` / ㉜-3 `다시 시도하기` */
  onPrimary: () => void;
  onClose: () => void;
}

export function AnalysisFailedStep({
  kind,
  photoSrc,
  onPrimary,
  onClose,
}: AnalysisFailedStepProps) {
  return (
    <div className={styles.screen}>
      <RegisterHeader />

      <div className={styles.intro}>
        {kind === 'recognition' ? (
          <>
            <h2 className={styles.heading}>
              이 사진으로는 카드를
              <br />
              만들지 못했어요
            </h2>
            <p className={styles.description}>
              고양이 한 마리만 또렷하게 나온 사진이면
              <br />잘 만들어져요.
              <br />
              고양이만 화면에 담기도록 찍어 주세요.
            </p>
          </>
        ) : (
          <>
            <h2 className={styles.heading}>
              분석 중 문제가
              <br />
              생겼어요
            </h2>
            <p className={styles.description}>잠시 후 다시 시도해 주세요.</p>
          </>
        )}
      </div>

      <div className={styles.photo({ kind })}>
        <AnalysisPhoto src={photoSrc} tone="muted" />
      </div>

      <div className={styles.bottom}>
        <Button fullWidth onClick={onPrimary}>
          {kind === 'recognition' ? '다른 사진 고르기' : '다시 시도하기'}
        </Button>
        <Button variant="secondary" fullWidth onClick={onClose}>
          닫기
        </Button>
      </div>
    </div>
  );
}
