'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 수호집사 인증 위저드 (Step 0 로그인 → 1 연대 안내 → 2 활동 동네 → 3 초대 코드 → 4 최종 확인)
// 📍 이 파일: apps/web/src/features/guardian/components/GuardianWizard.tsx
// 🔨 상태: 구현(2026-12-24) — `/guardian/verify`. 로그인 화면 `⓪`의 `수호집사 인증 시작하기`가 여기로 와요.
//
// 단계와 주소 (Figma 위저드 메모 252:352 "단계 이동은 히스토리에 쌓여 뒤로 가기 = 직전 단계")
//   /guardian/verify          비로그인 → Step 0, 로그인 → Step 1
//   /guardian/verify?step=N   Step 2 ~ 4 (다음 단계는 push, `이전`은 브라우저 뒤로 가기)
//   /guardian/verify?from=login   Step 0에서 로그인하고 돌아온 주소. 수호집사면 스낵바 + 홈, 아니면 Step 1
// 새로고침하면 입력값이 사라지고 Step 1로 가요(주소의 step도 지움, 정책 04 §6.14).
// 앞 단계 값이 없는 주소(예: 동네 없이 ?step=3)는 채울 수 있는 단계로 바꿔요.
//
// D 결정(정책 · Figma에 없음): Step 2~4의 ✕도 Step 1처럼 확인 없이 홈. 승급 성공 뒤에는 승급 A와 같은 완료 화면 `㉛`.
// 📚 정책 04 §6.13 · §6.14 · §6.15 · Figma Step 0 `722:758` · 1 `79:2` · 2 `94:2` · 3 `80:2` · 4 `79:72`
// ══════════════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

import { useGetMe } from '@gilnyang/api/user';
import { ERROR_DEFINITIONS } from '@gilnyang/shared';
import { enqueueSnackbar, ErrorState } from '@gilnyang/ui';

import { extractApiStatus } from '../api-error';
import { usePromoteByCode } from '../hooks/useGuardian';
import { selectedRegions, usePromotionStore, type PromotionRegion } from '../promotion-store';
import { ConfirmStep } from './ConfirmStep';
import { InviteCodeStep } from './InviteCodeStep';
import { NeighborhoodStep } from './NeighborhoodStep';
import { PLEDGE_NEXT_LABEL, PledgeStep } from './PledgeStep';
import { PromotionDoneView } from './PromotionDoneView';
import { StepFooter, StepLayout } from './StepLayout';
import { WizardLoginStep } from './WizardLoginStep';

const WIZARD_PATH = '/guardian/verify';
const HOME_PATH = '/';
const LOGIN_PATH = '/login';
const TOTAL_STEPS = 4;
const titleOf = (step: number) => `수호집사 인증 (${step}/${TOTAL_STEPS})`;
const stepPath = (step: number) => (step <= 1 ? WIZARD_PATH : `${WIZARD_PATH}?step=${step}`);

export function GuardianWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const me = useGetMe({ query: { retry: false, staleTime: 60_000 } });

  const slots = usePromotionStore((state) => state.slots);
  const setSlot = usePromotionStore((state) => state.setSlot);
  const checked = usePromotionStore((state) => state.checked);
  const reset = usePromotionStore((state) => state.reset);

  /** 처음 들어올 때 정리를 마쳤는지 (마치기 전에는 그리지 않아요) */
  const [ready, setReady] = useState(false);
  const initializedRef = useRef(false);
  /** 승급에 성공한 동네(완료 화면용). null이면 아직 진행 중 */
  const [doneRegions, setDoneRegions] = useState<PromotionRegion[] | null>(null);

  const fromLogin = searchParams.get('from') === 'login';
  const requestedStep = Number(searchParams.get('step') ?? '1');

  // 처음 들어올 때(새로고침 포함) 한 번: 입력값을 비우고, 주소에 단계가 있으면 Step 1 주소로 바꿔요.
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    reset();
    if (searchParams.has('step')) router.replace(WIZARD_PATH);
    else setReady(true);
  }, [reset, router, searchParams]);

  // 주소에서 단계가 지워지면 그때 그리기 시작해요(지우는 중에 단계 보정이 겹치지 않게).
  useEffect(() => {
    if (initializedRef.current && !ready && !searchParams.has('step')) setReady(true);
  }, [ready, searchParams]);

  const isGuardian = me.data?.role === 'GUARDIAN_BUTLER';
  const isLoggedOut = me.isError && extractApiStatus(me.error) === 401;

  // 이미 수호집사: Step 0에서 로그인하고 왔으면 스낵바 + 홈, 주소로 직접 왔으면 조용히 홈.
  // 승급을 막 마친 경우(완료 화면)는 제외해요.
  useEffect(() => {
    if (!isGuardian || doneRegions) return;
    if (fromLogin) enqueueSnackbar(ERROR_DEFINITIONS.ALREADY_GUARDIAN.message);
    router.replace(HOME_PATH);
  }, [isGuardian, doneRegions, fromLogin, router]);

  // Step 0에서 로그인하고 온 집사: 표시(`from=login`)를 지우고 Step 1로.
  useEffect(() => {
    if (fromLogin && me.data && !isGuardian) router.replace(WIZARD_PATH);
  }, [fromLogin, me.data, isGuardian, router]);

  // 앞 단계 값 없이 뒤 단계 주소로 오면(뒤로 · 앞으로 가기 등) 채울 수 있는 단계로 바꿔요.
  const step = clampStep(requestedStep, {
    hasRegion: slots[0] !== null,
    hasCode: checked !== null,
  });
  useEffect(() => {
    if (ready && me.data && step !== requestedStep) router.replace(stepPath(step));
  }, [ready, me.data, step, requestedStep, router]);

  const { promote, isPending } = usePromoteByCode({
    onPromoted: () => setDoneRegions(selectedRegions(usePromotionStore.getState().slots)),
    onRegionInvalid: () => router.replace(stepPath(2)),
    onCodeInvalid: () => router.replace(stepPath(3)),
  });

  const goTo = (next: number) => router.push(stepPath(next));
  const goPrev = () => router.back();
  const close = () => router.replace(HOME_PATH);

  if (doneRegions) {
    return <PromotionDoneView regions={doneRegions} onGoMap={() => router.replace(HOME_PATH)} />;
  }

  if (!ready || me.isPending || isGuardian) return null;

  if (isLoggedOut) {
    return (
      <WizardLoginStep
        // Step 0의 ✕: 직전 화면(보통 로그인 화면 ⓪), 기록이 없으면 로그인 화면으로 (정책 04 §6.14)
        onClose={() => (window.history.length > 1 ? router.back() : router.replace(LOGIN_PATH))}
      />
    );
  }

  if (me.isError || !me.data) {
    return (
      <StepLayout title="수호집사 인증" leading={{ icon: 'close', onClick: close }}>
        <ErrorState onRetry={() => void me.refetch()} retrying={me.isFetching} />
      </StepLayout>
    );
  }

  // Step 0에서 막 로그인하고 온 집사는 주소를 정리하는 동안 빈 화면
  if (fromLogin) return null;

  if (step === 2) {
    return (
      <NeighborhoodStep
        title={titleOf(2)}
        progress={{ current: 2, total: TOTAL_STEPS }}
        onClose={close}
        onPrev={goPrev}
        onNext={() => goTo(3)}
        nextLabel="다음: 초대 코드 입력"
        slots={slots}
        onChangeSlot={setSlot}
      />
    );
  }

  if (step === 3) {
    return (
      <StepLayout
        title={titleOf(3)}
        progress={{ current: 3, total: TOTAL_STEPS }}
        leading={{ icon: 'close', onClick: close }}
        footer={
          <StepFooter
            onPrev={goPrev}
            nextLabel="다음: 최종 확인"
            nextDisabled={!checked}
            onNext={() => goTo(4)}
          />
        }
      >
        <InviteCodeStep />
      </StepLayout>
    );
  }

  if (step === 4 && checked) {
    return (
      <StepLayout
        title={titleOf(4)}
        progress={{ current: 4, total: TOTAL_STEPS }}
        leading={{ icon: 'close', onClick: close }}
        footer={
          <StepFooter
            onPrev={goPrev}
            nextLabel="🌿 수호집사 승급 완료하기"
            nextLoading={isPending}
            nextLoadingText="승급하는 중"
            onNext={promote}
          />
        }
      >
        <ConfirmStep checked={checked} regions={selectedRegions(slots)} />
      </StepLayout>
    );
  }

  return (
    <StepLayout
      title={titleOf(1)}
      progress={{ current: 1, total: TOTAL_STEPS }}
      leading={{ icon: 'close', onClick: close }}
      footer={<StepFooter nextLabel={PLEDGE_NEXT_LABEL} onNext={() => goTo(2)} />}
    >
      <PledgeStep />
    </StepLayout>
  );
}

/** 주소의 단계를 1~4로 맞추고, 앞 단계 값이 없으면 그 단계로 낮춰요. */
function clampStep(
  requested: number,
  { hasRegion, hasCode }: { hasRegion: boolean; hasCode: boolean },
): number {
  const step = Number.isInteger(requested) && requested >= 1 && requested <= 4 ? requested : 1;
  if (step >= 3 && !hasRegion) return 2;
  if (step === 4 && !hasCode) return 3;
  return step;
}
