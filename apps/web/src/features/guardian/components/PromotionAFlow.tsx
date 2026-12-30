'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 승급 A 흐름 (연대 안내 → 활동 동네 → 초대 코드 → 완료)
// 📍 이 파일: apps/web/src/features/guardian/components/PromotionAFlow.tsx
// 🔨 상태: 구현(2026-12-24) — `/guardian/invite-code`. 단계는 주소 `?step=N`으로 기록에 쌓여 뒤로 가기 = 직전 단계,
//    새로고침하면 Step 1로 돌아가고 입력값은 사라져요(Figma 승급 A 메모 252:357, useStepRoute).
//    D 결정(정책에 없음): 단계 중 ✕는 확인 없이 돌봄 탭으로, 이미 수호집사가 주소로 들어오면 조용히 홈으로.
// 📚 정책 04 §6.14 · §6.15 · Figma `㉕`~`㉛` · 메모 252:357
// ══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { useGetMe } from '@gilnyang/api/user';

import { usePromoteByCode } from '../hooks/useGuardian';
import { useStepRoute } from '../hooks/useStepRoute';
import { selectedRegions, usePromotionStore, type PromotionRegion } from '../promotion-store';
import { InviteCodeStep } from './InviteCodeStep';
import { NeighborhoodStep } from './NeighborhoodStep';
import { PLEDGE_NEXT_LABEL, PledgeStep } from './PledgeStep';
import { PromotionDoneView } from './PromotionDoneView';
import { StepFooter, StepLayout } from './StepLayout';

const FLOW_PATH = '/guardian/invite-code';
const TOTAL_STEPS = 3;
const titleOf = (step: number) => `수호집사 승급 (${step}/${TOTAL_STEPS})`;

/** 흐름을 닫으면 돌아가는 곳(입구 `㉔`가 있는 돌봄 탭) */
const CLOSE_HREF = '/care-logs';
const MAP_HREF = '/';

export function PromotionAFlow() {
  const router = useRouter();
  const me = useGetMe({ query: { staleTime: 60_000 } });

  const slots = usePromotionStore((state) => state.slots);
  const setSlot = usePromotionStore((state) => state.setSlot);
  const checked = usePromotionStore((state) => state.checked);

  /** 승급에 성공한 동네(완료 화면용). null이면 아직 진행 중 */
  const [doneRegions, setDoneRegions] = useState<PromotionRegion[] | null>(null);

  // 들어올 때마다 처음부터(새로고침 · 재진입하면 Step 1, 입력값 없음) + 단계는 주소로.
  const { ready, step, goTo, goPrev, replaceStep } = useStepRoute({
    basePath: FLOW_PATH,
    lastStep: TOTAL_STEPS,
  });

  // 이미 수호집사면 이 흐름이 필요 없어요. 승급을 막 마친 경우(완료 화면)는 제외.
  const isGuardian = me.data?.role === 'GUARDIAN_BUTLER';
  useEffect(() => {
    if (isGuardian && !doneRegions) router.replace(MAP_HREF);
  }, [isGuardian, doneRegions, router]);

  const { promote, isPending } = usePromoteByCode({
    onPromoted: () => setDoneRegions(selectedRegions(usePromotionStore.getState().slots)),
    onRegionInvalid: () => replaceStep(2),
    onCodeInvalid: () => replaceStep(3),
  });

  const close = () => router.replace(CLOSE_HREF);

  if (doneRegions) {
    return <PromotionDoneView regions={doneRegions} onGoMap={() => router.replace(MAP_HREF)} />;
  }

  // 처음 정리하는 동안 · 내 정보를 읽는 동안 · 수호집사라 나가는 중에는 빈 화면
  if (!ready || me.isPending || isGuardian) return null;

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
            nextLabel="수호집사 승급 완료하기"
            nextDisabled={!checked}
            nextLoading={isPending}
            nextLoadingText="승급하는 중"
            onNext={promote}
          />
        }
      >
        <InviteCodeStep />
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
