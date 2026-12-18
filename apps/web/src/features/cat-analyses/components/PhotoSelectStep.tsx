'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — ㉜ 사진 선택 · 촬영 (+ ㉜-4 잘못된 파일 안내)
// 📍 이 파일: apps/web/src/features/cat-analyses/components/PhotoSelectStep.tsx
// 🔨 상태: Figma `125:213` · `271:332` 기준.
//   - `지금 바로 촬영하기`는 `capture` 속성으로 카메라를 바로 열고, 이 경로로 고른 사진만 현장인증이다(02 §6.2).
//   - 카메라 권한 화면은 없다(브라우저 기본 파일 선택 · 촬영 창).
//   - 형식 · 용량 검사는 부모가 하고, 실패 문구(`message`)를 받아 아래에 띄운다.
//   TODO(E): `Snackbar`가 `@gilnyang/ui`에서 export되면 그것으로 바꾼다. 지금은 같은 모양의 임시 안내.
// 📚 근거 — 02 §6.2, 00 §4.2(스낵바).
// ══════════════════════════════════════════════════════════════
import { useRef, type ChangeEvent } from 'react';
import Image from 'next/image';

import { CameraIcon } from '@heroicons/react/24/solid';
import { PhotoIcon } from '@heroicons/react/24/outline';

import { RegisterHeader } from './RegisterHeader';
import * as styles from './PhotoSelectStep.css';

export interface PhotoSelectStepProps {
  /** `isFieldVerified`: 카메라로 바로 찍었으면 true */
  onSelect: (file: File, isFieldVerified: boolean) => void;
  onBack: () => void;
  /** ㉜-4 같은 안내 문구. 없으면 숨김 */
  message: string | null;
}

/** Figma 오른쪽 화살표(`Navigation/ChevronRight`)는 heroicons와 모양이 달라 시안 SVG를 그대로 쓴다. */
const CHEVRON_RIGHT_SRC = '/icons/chevron-right.svg';

export function PhotoSelectStep({ onSelect, onBack, message }: PhotoSelectStepProps) {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const albumInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (isFieldVerified: boolean) => (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // 같은 파일을 다시 골라도 change가 일어나도록 매번 비운다(잘못된 파일이면 선택 초기화, 02 §6.2).
    event.target.value = '';
    if (file) onSelect(file, isFieldVerified);
  };

  return (
    <div className={styles.screen}>
      <RegisterHeader onBack={onBack} />

      <div className={styles.content}>
        <h2 className={styles.heading}>어떻게 기록할까요?</h2>

        <div className={styles.options}>
          <button
            type="button"
            className={styles.option}
            onClick={() => cameraInputRef.current?.click()}
          >
            <span className={styles.iconBox({ tone: 'brand' })}>
              <CameraIcon className={styles.cameraIcon} aria-hidden />
            </span>
            <span className={styles.texts}>
              <span className={styles.optionTitle}>지금 바로 촬영하기</span>
              <span className={styles.optionDesc}>
                현장인증 카드 · <strong className={styles.optionEmphasis}>레어 확률 UP</strong>
              </span>
            </span>
            <Image src={CHEVRON_RIGHT_SRC} alt="" width={24} height={24} unoptimized />
          </button>

          <button
            type="button"
            className={styles.option}
            onClick={() => albumInputRef.current?.click()}
          >
            <span className={styles.iconBox({ tone: 'neutral' })}>
              <PhotoIcon className={styles.photoIcon} aria-hidden />
            </span>
            <span className={styles.texts}>
              <span className={styles.optionTitle}>앨범에서 사진 선택</span>
              <span className={styles.optionDesc}>냥이 사진을 골라 주세요</span>
            </span>
            <Image src={CHEVRON_RIGHT_SRC} alt="" width={24} height={24} unoptimized />
          </button>
        </div>
      </div>

      <input
        ref={cameraInputRef}
        className={styles.hiddenInput}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleChange(true)}
      />
      <input
        ref={albumInputRef}
        className={styles.hiddenInput}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,.heic"
        onChange={handleChange(false)}
      />

      {message && (
        <p className={styles.snackbar} role="status">
          {message}
        </p>
      )}
    </div>
  );
}
