'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 승급 B 흐름 (연대 안내 → 활동 동네 → 증빙 제출 → 접수 완료)
// 📍 이 파일: apps/web/src/features/guardian/components/PromotionBFlow.tsx
// 🔨 상태: 구현(2026-12-24) — `/guardian/apply`. 단계는 주소 `?step=N`(useStepRoute, 승급 A · 위저드와 같음).
//    심사 중인 신청이 있으면 입력 폼 대신 접수 완료 화면(새로고침해도 서버 기준으로 같은 화면).
//    D 결정(정책 · Figma에 없음): ✕는 확인 없이 돌봄 탭으로, 이미 수호집사가 주소로 들어오면 조용히 홈으로,
//    Step 2 다음 버튼은 `다음: 증빙 제출`(Figma 시안은 승급 A 문구 `다음: 초대 코드 입력`이 그대로 남아 있음).
// 📚 정책 04 §6.16 · Figma 승급 B 메모 252:362 · `99:3` · `99:25` · `99:50` · `99:75` · `99:149` · `103:2`
// ══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { useGetMe } from '@gilnyang/api/user';
import { ErrorState } from '@gilnyang/ui';

import { useApplyPromotion, useMyApplication } from '../hooks/useGuardian';
import { useStepRoute } from '../hooks/useStepRoute';
import { usePromotionStore } from '../promotion-store';
import { ApplicationDoneView } from './ApplicationDoneView';
import { EvidenceStep } from './EvidenceStep';
import { NeighborhoodStep } from './NeighborhoodStep';
import { PLEDGE_NEXT_LABEL, PledgeStep } from './PledgeStep';
import { StepFooter, StepLayout } from './StepLayout';

const FLOW_PATH = '/guardian/apply';
const TOTAL_STEPS = 3;
const titleOf = (step: number) => `수호집사 승급 (${step}/${TOTAL_STEPS})`;

/** 흐름을 닫으면 돌아가는 곳(입구 `㉔`가 있는 돌봄 탭) */
const CARE_TAB_HREF = '/care-logs';
const HOME_HREF = '/';

export function PromotionBFlow() {
  const router = useRouter();
  const me = useGetMe({ query: { staleTime: 60_000 } });
  const isGuardian = me.data?.role === 'GUARDIAN_BUTLER';
  const myApplication = useMyApplication(Boolean(me.data) && !isGuardian);
  const application = myApplication.data?.application ?? null;

  const slots = usePromotionStore((state) => state.slots);
  const setSlot = usePromotionStore((state) => state.setSlot);

  const { ready, step, goTo, goPrev, replaceStep } = useStepRoute({
    basePath: FLOW_PATH,
    lastStep: TOTAL_STEPS,
    enabled: Boolean(me.data) && !application,
  });

  // 증빙 단계는 한 번 열면 숨겨만 두고 계속 그려요. Step 2로 돌아갔다 와도 사진 · 소개가 남게요.
  const [evidenceOpened, setEvidenceOpened] = useState(false);
  if (step === 3 && !evidenceOpened) setEvidenceOpened(true);

  // 이미 수호집사면 이 흐름이 필요 없어요.
  useEffect(() => {
    if (isGuardian) router.replace(HOME_HREF);
  }, [isGuardian, router]);

  // 성공하면 내 신청 캐시가 채워져 아래 접수 완료 화면으로 바뀌어요.
  const { apply, isPending } = useApplyPromotion({ onRegionInvalid: () => replaceStep(2) });

  const backToCareTab = () => router.replace(CARE_TAB_HREF);

  if (!ready || me.isPending || isGuardian || myApplication.isPending) return null;

  if (myApplication.isError) {
    return (
      <StepLayout title={titleOf(1)} leading={{ icon: 'close', onClick: backToCareTab }}>
        <ErrorState
          onRetry={() => void myApplication.refetch()}
          retrying={myApplication.isFetching}
        />
      </StepLayout>
    );
  }

  if (application) {
    return <ApplicationDoneView application={application} onBack={backToCareTab} />;
  }

  return (
    <>
      {step === 1 && (
        <StepLayout
          title={titleOf(1)}
          progress={{ current: 1, total: TOTAL_STEPS }}
          leading={{ icon: 'close', onClick: backToCareTab }}
          footer={<StepFooter nextLabel={PLEDGE_NEXT_LABEL} onNext={() => goTo(2)} />}
        >
          <PledgeStep />
        </StepLayout>
      )}
      {step === 2 && (
        <NeighborhoodStep
          title={titleOf(2)}
          progress={{ current: 2, total: TOTAL_STEPS }}
          onClose={backToCareTab}
          onPrev={goPrev}
          onNext={() => goTo(3)}
          nextLabel="다음: 증빙 제출"
          slots={slots}
          onChangeSlot={setSlot}
        />
      )}
      {evidenceOpened && (
        <div hidden={step !== 3}>
          <EvidenceStep
            title={titleOf(3)}
            progress={{ current: 3, total: TOTAL_STEPS }}
            onClose={backToCareTab}
            onPrev={goPrev}
            onSubmit={apply}
            submitting={isPending}
          />
        </div>
      )}
    </>
  );
}
