'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 수호집사 인증 위저드 (Step 0 로그인 → 1 연대 안내 → 2 활동 동네 → 3 초대 코드 → 4 최종 확인)
// 📍 이 파일: apps/web/src/features/guardian/components/GuardianWizard.tsx
// 🔨 상태: 구현(2026-12-24), Step 0 ✕를 사이트 안 기록 기준으로 수정(2026-12-28) — `/guardian/verify`. 로그인 화면 `⓪`의 `수호집사 인증 시작하기`가 여기로 와요.
//
// 단계와 주소 (Figma 위저드 메모 252:352 "단계 이동은 히스토리에 쌓여 뒤로 가기 = 직전 단계")
//   /guardian/verify          비로그인 → Step 0, 로그인 → Step 1
//   /guardian/verify?step=N   Step 2 ~ 4 (다음 단계는 push, `이전`은 브라우저 뒤로 가기)
//   /guardian/verify?from=login   Step 0에서 로그인하고 돌아온 주소. 수호집사면 스낵바 + 홈, 아니면 Step 1
// 새로고침 · 앞 단계 값이 없는 주소 처리는 useStepRoute(승급 A와 같이 씀)가 해요.
//
// D 결정(정책 · Figma에 없음): Step 2~4의 ✕도 Step 1처럼 확인 없이 홈. 승급 성공 뒤에는 승급 A와 같은 완료 화면 `㉛`.
// 📚 정책 04 §6.13 · §6.14 · §6.15 · Figma Step 0 `722:758` · 1 `79:2` · 2 `94:2` · 3 `80:2` · 4 `79:72`
// ══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

import { useGetMe } from '@gilnyang/api/user';
import { ERROR_DEFINITIONS } from '@gilnyang/shared';
import { enqueueSnackbar, ErrorState } from '@gilnyang/ui';

import { extractApiStatus } from '../api-error';
import { usePromoteByCode } from '../hooks/useGuardian';
import { useStepRoute } from '../hooks/useStepRoute';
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

export function GuardianWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const me = useGetMe({ query: { retry: false, staleTime: 60_000 } });

  const slots = usePromotionStore((state) => state.slots);
  const setSlot = usePromotionStore((state) => state.setSlot);
  const checked = usePromotionStore((state) => state.checked);

  /** 승급에 성공한 동네(완료 화면용). null이면 아직 진행 중 */
  const [doneRegions, setDoneRegions] = useState<PromotionRegion[] | null>(null);

  const fromLogin = searchParams.get('from') === 'login';
  const isGuardian = me.data?.role === 'GUARDIAN_BUTLER';
  const isLoggedOut = me.isError && extractApiStatus(me.error) === 401;

  // 들어올 때마다 처음부터(새로고침 · 재진입하면 Step 1, 입력값 없음) + 단계는 주소로.
  // 로그인 확인 전 · Step 0(비로그인)에서는 단계 낮추기를 하지 않아요.
  const { ready, step, goTo, goPrev, replaceStep } = useStepRoute({
    basePath: WIZARD_PATH,
    lastStep: TOTAL_STEPS,
    enabled: Boolean(me.data),
  });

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

  const { promote, isPending } = usePromoteByCode({
    onPromoted: () => setDoneRegions(selectedRegions(usePromotionStore.getState().slots)),
    onRegionInvalid: () => replaceStep(2),
    onCodeInvalid: () => replaceStep(3),
  });

  const close = () => router.replace(HOME_PATH);

  if (doneRegions) {
    return <PromotionDoneView regions={doneRegions} onGoMap={() => router.replace(HOME_PATH)} />;
  }

  if (!ready || me.isPending || isGuardian) return null;

  if (isLoggedOut) {
    return (
      <WizardLoginStep
        // Step 0의 ✕: 직전 화면(보통 로그인 화면 ⓪), 기록이 없으면 로그인 화면으로 (정책 04 §6.14)
        // 이 사이트 안의 기록만 세는 Navigation API의 canGoBack을 먼저 봐요(로그인 화면 `<`와 같은 방식).
        // 새 탭에 주소를 입력했거나 다른 사이트에서 들어왔을 때 사이트 밖으로 나가지 않게 해요.
        // 지원하지 않는 브라우저는 history.length로 대신 판단해요(다른 사이트 기록도 세어 덜 정확해요).
        onClose={() => {
          const canGoBack =
            typeof window.navigation !== 'undefined'
              ? window.navigation.canGoBack
              : window.history.length > 1;
          if (canGoBack) router.back();
          else router.replace(LOGIN_PATH);
        }}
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
