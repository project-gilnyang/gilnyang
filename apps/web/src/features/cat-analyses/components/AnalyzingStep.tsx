// ══════════════════════════════════════════════════════════════
// 👤 담당: B — ㉜-1 AI 분석 중 (4단계)
// 📍 이 파일: apps/web/src/features/cat-analyses/components/AnalyzingStep.tsx
// 🔨 상태: Figma `147:251` 기준. 위쪽 `<`는 숨기고 아래 `취소하고 돌아가기`만 둔다. `배경 만들기` 단계는 보여 주지 않는다.
//   단계는 서버 응답 `stage`(CHECKING · CUTOUT · COAT · NAMING)를 그대로 따른다.
//   💡 단계 문구는 시안에 한 가지 시제만 있다(1 완료 · 2 진행 중 · 3 · 4 대기). 나머지 시제는 같은 말투로 맞춰 정했다.
// 📚 근거 — 02 §6.3.
// ══════════════════════════════════════════════════════════════
import Image from 'next/image';

import { Button } from '@gilnyang/ui';

import type { AnalysisStage } from '../api';
import { AnalysisPhoto } from './AnalysisPhoto';
import { RegisterHeader } from './RegisterHeader';
import * as styles from './AnalyzingStep.css';

type StepState = 'done' | 'active' | 'todo';

const STEPS: ReadonlyArray<{ stage: AnalysisStage; label: Record<StepState, string> }> = [
  {
    stage: 'CHECKING',
    label: {
      done: '📸 사진을 확인했어요',
      active: '📸 사진을 확인하고 있어요',
      todo: '📸 사진을 확인할게요',
    },
  },
  {
    stage: 'CUTOUT',
    label: {
      done: '🪄 배경을 제거했어요',
      active: '🪄 배경을 제거하고 있어요',
      todo: '🪄 배경을 제거할게요',
    },
  },
  {
    stage: 'COAT',
    label: {
      done: '🐾 모색을 살펴봤어요',
      active: '🐾 모색을 살펴보고 있어요',
      todo: '🐾 모색을 살펴볼게요',
    },
  },
  {
    stage: 'NAMING',
    label: {
      done: '🏷️ 이름과 태그를 지었어요',
      active: '🏷️ 이름과 태그를 짓고 있어요',
      todo: '🏷️ 이름과 태그를 지어요',
    },
  },
];

export interface AnalyzingStepProps {
  /** 고른 사진 미리보기. 변환 중이면 null */
  photoSrc: string | null;
  /** 서버가 알려 준 단계. 아직 모르면 null(첫 단계로 보여 줌) */
  stage: AnalysisStage | null;
  onCancel: () => void;
}

export function AnalyzingStep({ photoSrc, stage, onCancel }: AnalyzingStepProps) {
  const current = Math.max(
    0,
    STEPS.findIndex((step) => step.stage === stage),
  );
  const stateOf = (index: number): StepState =>
    index < current ? 'done' : index === current ? 'active' : 'todo';

  return (
    <div className={styles.screen}>
      <RegisterHeader />

      <div className={styles.intro}>
        <h2 className={styles.heading}>
          냥이를 도감 카드로
          <br />
          만들고 있어요
        </h2>
        <p className={styles.description}>
          보통 10~20초 걸려요.
          <br />
          화면을 닫지 말고 잠시만 기다려 주세요.
        </p>
      </div>

      <AnalysisPhoto src={photoSrc} tone="scanning" />

      <div className={styles.progress}>
        <p className={styles.progressLabel}>
          {current + 1} / {STEPS.length} 단계
        </p>
        <div
          className={styles.track}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={STEPS.length}
          aria-valuenow={current + 1}
        >
          <span
            className={styles.fill}
            style={{ width: `${((current + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      <ol className={styles.steps}>
        {STEPS.map((step, index) => {
          const state = stateOf(index);
          return (
            <li key={step.stage} className={styles.step}>
              {state === 'done' && (
                <span className={styles.doneMark} aria-hidden>
                  ✓
                </span>
              )}
              {state === 'active' && (
                <Image src="/icons/step-active.svg" alt="" width={24} height={24} unoptimized />
              )}
              {state === 'todo' && <span className={styles.todoMark} aria-hidden />}
              <span className={styles.stepLabel({ state })}>{step.label[state]}</span>
              {state === 'done' && <span className={styles.stepBadge({ state })}>완료</span>}
              {state === 'active' && <span className={styles.stepBadge({ state })}>진행 중</span>}
            </li>
          );
        })}
      </ol>

      <p className={styles.notice}>분석이 끝나면 자동으로 다음 화면으로 넘어가요</p>

      <div className={styles.bottom}>
        <Button variant="secondary" fullWidth onClick={onCancel}>
          취소하고 돌아가기
        </Button>
      </div>
    </div>
  );
}
