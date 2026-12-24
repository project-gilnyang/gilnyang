// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A5` 점검 설정 조회(Orval 훅 조합)
// 📍 이 파일: apps/admin/src/features/maintenance/hooks/useMaintenance.ts
// 🔨 상태: 구현(2026-12-24)
// 🔗 협력 및 연결 — components/MaintenancePage.tsx(화면 조합), hooks/useMaintenanceForm.ts(폼·저장)
// 📚 근거 — 01 §7.3(`A5`), 07 §4(서버 상태는 TanStack Query)
//
// 이 파일이 하는 일
//   `GET /api/admin/v1/maintenance`로 현재 점검 설정을 불러와요(폼의 초기값, 맨 위 "점검 중" 안내에 써요).
//   저장에 성공하면 useMaintenanceForm이 같은 캐시를 새 값으로 바꿔서 이 값도 함께 바뀌어요.
'use client';

import { useGetMaintenance } from '@gilnyang/api/admin';

export function useMaintenance() {
  // retry를 끈 이유: 기본값(3번 재시도)이면 서버가 응답하지 않을 때 화면이 한참 "불러오는 중"으로 남아요.
  //여기서 data는 현재 서버의 상태를 조회한 값
  const { data, isPending, isError, isFetching, refetch } = useGetMaintenance({
    query: { retry: false },
  });

  return {
    saved: data ?? null,
    isLoading: isPending,
    isError: isError && !data,
    isRetrying: isFetching,
    retry: () => void refetch(),
  };
}
