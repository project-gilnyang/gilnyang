'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 도감 등록 앞부분 흐름: ㉜ 사진 선택 → ㉜-1 분석 중 → (㉜-2 · ㉜-3 실패) → 성공
// 📍 이 파일: apps/web/src/features/cat-analyses/components/CatAnalysisFlow.tsx
// 🔨 상태:
//   - 사진 검사(형식 → 20MB) → HEIC 변환 · 긴 변 2048px JPG(lib/image-preprocess) → `POST /cat-analyses` → 1.5초 폴링.
//   - 잘못된 파일이면 선택을 초기화하고 스낵바 문구를 띄운다(㉜-4).
//   - `취소하고 돌아가기`: 폴링을 멈추고 `cancel`을 부른 뒤 ㉜로 돌아간다. 화면을 떠나도 같은 방식으로 취소한다.
//   - 성공하면 `onSucceeded`로 결과를 넘긴다(㉝은 페이지가 이어서 보여 준다).
//   화면 상태는 이 컴포넌트 안에만 있어서 새로고침하면 ㉜부터 다시 시작한다(02 §3.6).
// 📚 근거 — 02 §6.2 · §6.3 · §6.4.
// ══════════════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react';
import { isAxiosError } from 'axios';

import { checkImageFile, preprocessImage } from '@/lib/image-preprocess';

import { cancelCatAnalysis, startCatAnalysis, type CatAnalysis } from '../api';
import { useCatAnalysis } from '../hooks/useCatAnalyses';
import { AnalysisFailedStep } from './AnalysisFailedStep';
import { AnalyzingStep } from './AnalyzingStep';
import { PhotoSelectStep } from './PhotoSelectStep';

const MESSAGE_UNSUPPORTED = '지원하지 않는 사진 형식이에요. 다른 사진을 골라 주세요.';
const MESSAGE_TOO_LARGE = '사진 용량이 너무 커요. 다른 사진을 골라 주세요.';
/** 💡 스낵바가 떠 있는 시간. 정책에 값이 없어 정했다(E `Snackbar`가 나오면 그 기본값을 따른다). */
const MESSAGE_DURATION_MS = 3000;

export interface CatAnalysisFlowProps {
  /** 분석 성공. 현장인증 여부는 서버가 분석 작업에 저장해 두므로 넘기지 않는다(02 §6.2 ⚠️). */
  onSucceeded: (analysis: CatAnalysis) => void;
  /** ㉜ `<` · ㉜-2 · ㉜-3 `닫기` */
  onClose: () => void;
}

type Phase = 'select' | 'running' | 'startFailed';

export function CatAnalysisFlow({ onSucceeded, onClose }: CatAnalysisFlowProps) {
  const [phase, setPhase] = useState<Phase>('select');
  const [message, setMessage] = useState<string | null>(null);
  const [photoSrc, setPhotoSrc] = useState<string | null>(null);
  const [analysisId, setAnalysisId] = useState<string | null>(null);

  /** 다시 시도할 때 쓰는 변환된 사진과 현장인증 여부 */
  const preparedRef = useRef<{ file: File; isFieldVerified: boolean } | null>(null);
  /** 취소 · 새 선택 뒤에 늦게 끝난 요청을 버리기 위한 번호 */
  const runTokenRef = useRef(0);
  const messageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** 화면을 떠날 때 진행 중인 작업을 취소하려고 최신 값을 둔다 */
  const runningIdRef = useRef<string | null>(null);

  const analysis = useCatAnalysis(analysisId);
  const status = analysis.data?.status;

  const showMessage = (text: string) => {
    if (messageTimerRef.current) clearTimeout(messageTimerRef.current);
    setMessage(text);
    messageTimerRef.current = setTimeout(() => setMessage(null), MESSAGE_DURATION_MS);
  };

  /** 이전 주소는 아래 `photoSrc` 정리 effect가 해제한다. */
  const replacePhoto = (file: File | null) => {
    setPhotoSrc(file ? URL.createObjectURL(file) : null);
  };

  const resetToSelect = (text?: string) => {
    runTokenRef.current += 1;
    runningIdRef.current = null;
    preparedRef.current = null;
    setAnalysisId(null);
    replacePhoto(null);
    setPhase('select');
    if (text) showMessage(text);
  };

  const start = async (file: File, isFieldVerified: boolean, token: number) => {
    try {
      const id = await startCatAnalysis(file, isFieldVerified);
      if (token !== runTokenRef.current) {
        // 기다리는 사이에 취소했으면 서버 작업도 취소한다.
        void cancelCatAnalysis(id).catch(() => undefined);
        return;
      }
      runningIdRef.current = id;
      setAnalysisId(id);
    } catch (error) {
      if (token !== runTokenRef.current) return;
      const code = isAxiosError(error) ? error.response?.status : undefined;
      if (code === 413) resetToSelect(MESSAGE_TOO_LARGE);
      else if (code === 400) resetToSelect(MESSAGE_UNSUPPORTED);
      else setPhase('startFailed');
    }
  };

  const handleSelect = async (file: File, isFieldVerified: boolean) => {
    const check = checkImageFile(file);
    if (check !== 'ok') {
      showMessage(check === 'tooLarge' ? MESSAGE_TOO_LARGE : MESSAGE_UNSUPPORTED);
      return;
    }

    runTokenRef.current += 1;
    const token = runTokenRef.current;
    setMessage(null);
    setAnalysisId(null);
    replacePhoto(null);
    setPhase('running');

    let converted: File;
    try {
      converted = await preprocessImage(file);
    } catch {
      // HEIC 변환 실패 등: 받을 수 없는 사진으로 보고 선택을 초기화한다.
      if (token === runTokenRef.current) resetToSelect(MESSAGE_UNSUPPORTED);
      return;
    }
    if (token !== runTokenRef.current) return;

    preparedRef.current = { file: converted, isFieldVerified };
    replacePhoto(converted);
    await start(converted, isFieldVerified, token);
  };

  const handleRetry = () => {
    const current = preparedRef.current;
    if (!current) {
      resetToSelect();
      return;
    }
    runTokenRef.current += 1;
    const token = runTokenRef.current;
    runningIdRef.current = null;
    setAnalysisId(null);
    setPhase('running');
    void start(current.file, current.isFieldVerified, token);
  };

  const handleCancel = () => {
    const id = runningIdRef.current;
    if (id) void cancelCatAnalysis(id).catch(() => undefined);
    resetToSelect();
  };

  // 성공하면 결과를 넘긴다. 실패 상태는 아래 화면 고르기에서 바로 보여 준다.
  useEffect(() => {
    if (analysis.data?.status === 'SUCCEEDED') {
      runningIdRef.current = null;
      onSucceeded(analysis.data);
    }
  }, [analysis.data, onSucceeded]);

  // 화면을 떠날 때: 진행 중인 작업 취소, 미리보기 주소 · 타이머 정리.
  useEffect(
    () => () => {
      if (runningIdRef.current) void cancelCatAnalysis(runningIdRef.current).catch(() => undefined);
      if (messageTimerRef.current) clearTimeout(messageTimerRef.current);
    },
    [],
  );
  useEffect(
    () => () => {
      if (photoSrc) URL.revokeObjectURL(photoSrc);
    },
    [photoSrc],
  );

  if (phase === 'select') {
    return <PhotoSelectStep onSelect={handleSelect} onBack={onClose} message={message} />;
  }

  if (status === 'FAILED_RECOGNITION') {
    return (
      <AnalysisFailedStep
        kind="recognition"
        photoSrc={photoSrc}
        onPrimary={() => resetToSelect()}
        onClose={onClose}
      />
    );
  }

  if (phase === 'startFailed' || status === 'FAILED_ERROR' || analysis.isError) {
    return (
      <AnalysisFailedStep
        kind="error"
        photoSrc={photoSrc}
        onPrimary={handleRetry}
        onClose={onClose}
      />
    );
  }

  return (
    <AnalyzingStep
      photoSrc={photoSrc}
      stage={analysis.data?.stage ?? null}
      onCancel={handleCancel}
    />
  );
}
