'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 승급 B Step 3 · 증빙 제출 (사진 1~5장 + 돌봄 활동 소개 20~200자)
// 📍 이 파일: apps/web/src/features/guardian/components/EvidenceStep.tsx
// 🔨 상태: 구현(2026-12-24) — 사진은 B의 PhotoUploader(비공개 버킷 `GUARDIAN_EVIDENCE`), 글자 수는 E의 useCharLimit.
//    사진 · 소개는 이 컴포넌트가 들고 있어요. 흐름이 Step 2로 돌아가도 이 화면을 숨겨만 두므로 값이 남아요.
// 📚 정책 04 §6.16 · Figma 승급 B 메모 252:362 · `99:75` · `99:110` · `101:2` · `309:401` · `309:452`
// ══════════════════════════════════════════════════════════════
import { useState } from 'react';
import Image from 'next/image';

import { countGraphemes, PHOTO_COUNT, TEXT_LENGTH } from '@gilnyang/shared';
import { enqueueSnackbar, useCharLimit } from '@gilnyang/ui';

import { PhotoUploader } from '@/components/PhotoUploader';

import * as styles from './EvidenceStep.css';
import { StepFooter, StepLayout } from './StepLayout';

const PHOTO_MAX = PHOTO_COUNT.guardianApplication.max;
const PHOTO_MIN = PHOTO_COUNT.guardianApplication.min;
const INTRO = TEXT_LENGTH.guardianApplicationIntro;

/** 참고 사진 (Figma에서 내려받아 480px로 줄임) */
const EXAMPLES = [
  { src: '/images/guardian/example-feeding.jpg', label: '급식하는 모습' },
  { src: '/images/guardian/example-shelter.jpg', label: '쉼터·급식소 관리' },
  { src: '/images/guardian/example-with-cat.jpg', label: '고양이와 함께' },
  { src: '/images/guardian/example-supplies.jpg', label: '돌봄 용품' },
] as const;

export interface EvidenceStepProps {
  title: string;
  progress: { current: number; total: number };
  onClose: () => void;
  onPrev: () => void;
  onSubmit: (data: { intro: string; imageKeys: string[] }) => void;
  submitting: boolean;
}

export function EvidenceStep({
  title,
  progress,
  onClose,
  onPrev,
  onSubmit,
  submitting,
}: EvidenceStepProps) {
  const [imageKeys, setImageKeys] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [intro, setIntro] = useState('');
  const charLimit = useCharLimit<HTMLTextAreaElement>({
    max: INTRO.max,
    value: intro,
    onChange: setIntro,
  });

  // 최소를 채울 때까지 · 올리는 중에는 버튼이 꺼져요(이유 문구 없음, Figma 메모).
  const canSubmit =
    imageKeys.length >= PHOTO_MIN && countGraphemes(intro.trim()) >= INTRO.min && !uploading;

  return (
    <StepLayout
      title={title}
      progress={progress}
      leading={{ icon: 'close', onClick: onClose }}
      flush
      footer={
        <StepFooter
          onPrev={onPrev}
          nextLabel="승급 심사 신청하기"
          nextDisabled={!canSubmit}
          nextLoading={submitting}
          nextLoadingText="신청하는 중"
          onNext={() => onSubmit({ intro: intro.trim(), imageKeys })}
        />
      }
    >
      <div className={styles.content}>
        <h2 className={styles.title}>동네 돌봄 활동 모습을 보여주세요.</h2>

        <section className={styles.section}>
          <div className={styles.label}>
            <h3 className={styles.labelTitle}>1. 돌봄 증빙 사진 (필수 · 1~5장)</h3>
            <p className={styles.labelText}>아래의 이미지를 참고해서 업로드 해주세요.</p>
          </div>
          <ul className={styles.examples}>
            {EXAMPLES.map((example) => (
              <li key={example.src} className={styles.example}>
                <Image
                  src={example.src}
                  alt={`예시: ${example.label}`}
                  fill
                  sizes="(max-width: 440px) 50vw, 200px"
                  className={styles.exampleImage}
                />
                <span className={styles.exampleShade} aria-hidden />
                <span className={styles.exampleLabel}>{example.label}</span>
              </li>
            ))}
          </ul>
          <div className={styles.uploader}>
            <PhotoUploader
              maxCount={PHOTO_MAX}
              purpose="GUARDIAN_EVIDENCE"
              onChange={setImageKeys}
              onUploadingChange={setUploading}
              onError={enqueueSnackbar}
              disabled={submitting}
            />
          </div>
          {imageKeys.length >= PHOTO_MAX && (
            <p className={styles.fullNotice}>최대 5장까지 모두 등록했어요.</p>
          )}
        </section>

        <section className={styles.introSection}>
          <label htmlFor="guardian-intro" className={styles.labelTitle}>
            2. 돌봄 활동 소개 (필수 · 20자 이상)
          </label>
          <div className={styles.introBox}>
            <textarea
              id="guardian-intro"
              className={styles.textarea}
              placeholder="어떤 돌봄 활동을 하고 계신지 간단히 소개해 주세요."
              disabled={submitting}
              {...charLimit.inputProps}
            />
            <p className={styles.counter} aria-live="polite">
              {charLimit.counterText}
            </p>
          </div>
        </section>
      </div>
    </StepLayout>
  );
}
