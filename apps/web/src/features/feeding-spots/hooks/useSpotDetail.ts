'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 밥자리 상세 조회 훅
// 📍 이 파일: apps/web/src/features/feeding-spots/hooks/useSpotDetail.ts
// 🔨 상태: 구현(2026-12-24)
// 📚 근거 — 03 §6.4 · §6.9, Figma ⑥ ~ ⑩-2 · ㉞ (83:2 · 83:29 · 83:56 · 83:106 · 156:230 · 662:720)
// ══════════════════════════════════════════════════════════════
import { useGetFeedingSosSosId, useGetFeedingSpotsSpotId } from '@gilnyang/api/user';

import { extractApiStatus } from '../api-error';

export function useSpotDetail(spotId: number, refetchOnMount?: 'always') {
  // 404(㉟)는 다시 물어도 같아서 재시도하지 않고 바로 보여 줘요.
  return useGetFeedingSpotsSpotId(spotId, {
    query: {
      refetchOnMount,
      retry: (count, error) => extractApiStatus(error) !== 404 && count < 1,
    },
  });
}

/** ⑧ 상태 칸의 수락자 닉네임. 작성자만 필요해서 그때만 SOS 상세(D)를 읽어요. */
export function useAcceptorNickname(sosId: number | null): string | null {
  const { data } = useGetFeedingSosSosId(sosId ?? 0, { query: { enabled: sosId !== null } });
  return data?.acceptorNickname ?? null;
}
