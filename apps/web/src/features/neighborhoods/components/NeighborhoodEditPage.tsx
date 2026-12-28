'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 동네 바꾸기 · 추가하기 화면
// 📍 이 파일: apps/web/src/features/neighborhoods/components/NeighborhoodEditPage.tsx
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — components/NeighborhoodSearch, hooks/useNeighborhoods.ts
// 📚 근거 — 03 §6.11 · §6.12, Figma MY16~MY22-1 (`358:543`~`358:706` · `376:603`)
// ══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { ErrorState, enqueueSnackbar, Modal, Skeleton } from '@gilnyang/ui';

import { NeighborhoodSearch, type NeighborhoodRegion } from '@/components/NeighborhoodSearch';

import {
  daysUntilUnlock,
  lockedMessage,
  NEIGHBORHOODS_PATH,
  useMyNeighborhoods,
  useSaveNeighborhood,
} from '../hooks/useNeighborhoods';
import { dongName, objectParticle, towardParticle } from '../region-text';
import { NeighborhoodHeader } from './NeighborhoodHeader';
import * as styles from './NeighborhoodsPage.css';

export function NeighborhoodEditPage({ slot }: { slot: 1 | 2 }) {
  const router = useRouter();
  const { neighborhoods, isError, isRetrying, retry } = useMyNeighborhoods();
  const [region, setRegion] = useState<NeighborhoodRegion | null>(null);
  const [open, setOpen] = useState(false);
  const { add, change, isSaving, goBack } = useSaveNeighborhood(() => setOpen(false));

  const current = neighborhoods?.find((item) => item.slot === slot);
  const lockedDays = current ? daysUntilUnlock(current.lockedUntil) : 0;

  // 주소로 바로 들어온 잠긴 동네는 목록으로 돌려보내요. 저장 직후의 새 잠금은 제외해요.
  useEffect(() => {
    if (lockedDays > 0 && !isSaving && !region) {
      enqueueSnackbar(lockedMessage(lockedDays));
      router.replace(NEIGHBORHOODS_PATH);
    }
  }, [lockedDays, isSaving, region, router]);

  const title = current ? '동네 바꾸기' : '동네 추가하기';
  const next = region ? dongName(region.regionName) : '';

  const save = () => {
    if (!region) return;
    const data = { regionCode: region.regionCode, regionName: region.regionName };
    if (current) change({ slot, data });
    else add({ data });
  };

  return (
    <div className={styles.page}>
      <NeighborhoodHeader title={neighborhoods ? title : '활동 동네'} onBack={goBack} />
      {isError && <ErrorState onRetry={retry} retrying={isRetrying} />}
      {!isError && !neighborhoods && (
        <div className={styles.body}>
          <Skeleton className={styles.skeleton} />
        </div>
      )}
      {!isError && neighborhoods && (
        <NeighborhoodSearch
          mode={current ? 'change-one' : 'add-second'}
          existing={neighborhoods.map((item) => ({
            regionCode: item.regionCode,
            slot: item.slot === 1 ? 1 : 2,
          }))}
          submitting={isSaving}
          onConfirm={([selected]) => {
            if (!selected) return;
            setRegion(selected);
            setOpen(true);
          }}
        />
      )}
      <Modal
        open={open}
        onOpenChange={setOpen}
        title={current ? '활동 동네를 바꿀까요?' : '이 동네로 추가할까요?'}
        description={
          current
            ? `활동 동네 ${slot}${slot === 1 ? '을' : '를'} ${dongName(current.regionName)}에서 ${next}${towardParticle(next)} 바꿔요. 바꾼 뒤에는 14일 동안 다시 바꿀 수 없어요.`
            : `활동 동네 ${slot}에 ${next}${objectParticle(next)} 추가해요. 추가한 뒤에는 14일 동안 바꿀 수 없어요.`
        }
        cancelText="취소"
        confirmText={current ? '바꾸기' : '추가하기'}
        confirmVariant="primary"
        loading={isSaving}
        onConfirm={save}
      />
    </div>
  );
}
