'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 승급 흐름의 단계를 주소(`?step=N`)로 관리하는 훅
// 📍 이 파일: apps/web/src/features/guardian/hooks/useStepRoute.ts
// 🔨 상태: 구현(2026-12-24) — 인증 위저드(`/guardian/verify`)와 승급 A(`/guardian/invite-code`)가 같이 써요.
// 📚 Figma 위저드 메모 252:352 · 승급 A 메모 252:357 "단계 이동은 히스토리에 쌓여 뒤로 가기는 직전 단계,
//    새로고침하면 첫 단계로 돌아가고 입력값은 사라짐" · 정책 04 §6.14
//
// 단계와 주소
//   기본 주소            → Step 1
//   기본 주소?step=N     → Step N (2 ~ lastStep)
// - 다음 단계(goTo)는 기록을 쌓고(push), `이전`(goPrev)은 브라우저 뒤로 가기와 같아요(back).
// - 들어올 때 · 나갈 때 입력값을 비우고, 단계가 있는 주소로 들어오면(새로고침 등) Step 1 주소로 바꿔요.
// - 앞 단계 값 없이 뒤 단계 주소로 오면(뒤로 · 앞으로 가기 등) 채울 수 있는 단계로 낮춰요.
// ══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

import { usePromotionStore } from '../promotion-store';

interface UseStepRouteOptions {
  /** 흐름의 기본 주소 (예: `/guardian/verify`) */
  basePath: string;
  /** 마지막 단계 번호 (위저드 4, 승급 A 3) */
  lastStep: number;
  /** false면 단계 낮추기(주소 바꾸기)를 하지 않아요(예: 위저드 Step 0 로그인 화면). 기본 true */
  enabled?: boolean;
}

export function useStepRoute({ basePath, lastStep, enabled = true }: UseStepRouteOptions) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reset = usePromotionStore((state) => state.reset);
  const hasRegion = usePromotionStore((state) => state.slots[0] !== null);
  const hasCode = usePromotionStore((state) => state.checked !== null);

  // 들어올 때 · 나갈 때 입력값을 비워요(다른 흐름에서 남은 값이 섞이지 않게).
  // 새로고침하면 메모리가 비어 있으니 자연히 처음부터예요.
  useEffect(() => {
    reset();
    return reset;
  }, [reset]);

  // 주소에 단계가 있는 채로 들어오면(새로고침 · 주소 직접 입력) Step 1 주소로 바꾸고, 바뀔 때까지 그리지 않아요.
  // `stripping` → `ready`는 렌더 중에 조정해요(effect 안 setState를 피하는 React 권장 방식).
  const [phase, setPhase] = useState<'stripping' | 'ready'>(() =>
    searchParams.has('step') ? 'stripping' : 'ready',
  );
  if (phase === 'stripping' && !searchParams.has('step')) setPhase('ready');
  const ready = phase === 'ready';

  useEffect(() => {
    if (phase === 'stripping') router.replace(basePath);
  }, [phase, router, basePath]);

  const requestedStep = Number(searchParams.get('step') ?? '1');
  const step = clampStep(requestedStep, lastStep, { hasRegion, hasCode });

  useEffect(() => {
    if (ready && enabled && step !== requestedStep) router.replace(stepPath(basePath, step));
  }, [ready, enabled, step, requestedStep, router, basePath]);

  return {
    ready,
    step,
    /** 다음 단계로 (기록을 쌓아요) */
    goTo: (next: number) => router.push(stepPath(basePath, next)),
    /** `이전` = 브라우저 뒤로 가기 */
    goPrev: () => router.back(),
    /** 승급 실패로 고칠 단계로 돌려보낼 때 (기록을 쌓지 않아요) */
    replaceStep: (next: number) => router.replace(stepPath(basePath, next)),
  };
}

function stepPath(basePath: string, step: number): string {
  return step <= 1 ? basePath : `${basePath}?step=${step}`;
}

/**
 * 주소의 단계를 1 ~ lastStep으로 맞추고, 앞 단계 값이 없으면 그 단계로 낮춰요.
 * - Step 3 이상: 활동 동네(거점 1)가 있어야 해요.
 * - Step 4(위저드 최종 확인): 확인된 초대 코드가 있어야 해요.
 */
function clampStep(
  requested: number,
  lastStep: number,
  { hasRegion, hasCode }: { hasRegion: boolean; hasCode: boolean },
): number {
  const step =
    Number.isInteger(requested) && requested >= 1 && requested <= lastStep ? requested : 1;
  if (step >= 3 && !hasRegion) return 2;
  if (step >= 4 && !hasCode) return 3;
  return step;
}
