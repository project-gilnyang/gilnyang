'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 밥자리 등록 화면
// 📍 이 파일: apps/web/src/features/feeding-spots/components/SpotCreatePage.tsx
// 🔨 상태: 구현(2026-12-28) · 폼을 SpotForm으로 분리(2026-12-28)
// 🔗 협력 및 연결 — SpotForm.tsx, hooks/useSpotCreate.ts
// 📚 근거 — 03 §6.5 · §6.6, Figma ㊷ `178:274` · ㊸ `178:324`
// ══════════════════════════════════════════════════════════════
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { useGetMe } from '@gilnyang/api/user';

import { useSpotCreate } from '../hooks/useSpotCreate';
import { SpotForm } from './SpotForm';

const EMPTY = { alias: '', memo: '', photos: [], location: null };

export function SpotCreatePage() {
  const router = useRouter();
  const me = useGetMe({ query: { staleTime: 60_000 } });
  const isGuardian = me.data?.role === 'GUARDIAN_BUTLER';
  const { mutate, isPending, isSuccess } = useSpotCreate();

  // 수호집사만 등록할 수 있어요. 집사는 승급 안내가 있는 돌봄 탭으로 보내요.
  const isButler = me.data !== undefined && !isGuardian;
  useEffect(() => {
    if (isButler) router.replace('/care-logs');
  }, [isButler, router]);

  return (
    <SpotForm
      title="밥자리 등록"
      submitLabel="등록하기"
      initial={EMPTY}
      footerHint={(isFilled) => (isFilled ? null : '사진, 별칭, 위치를 입력하면 등록할 수 있어요.')}
      enabled={isGuardian}
      busy={isPending || isSuccess}
      onClose={() => (window.history.length > 1 ? router.back() : router.replace('/care-logs'))}
      onSubmit={({ alias, memo, imageKeys, location }) =>
        mutate({
          data: { alias, memo: memo || null, lat: location.lat, lng: location.lng, imageKeys },
        })
      }
    />
  );
}
