// ══════════════════════════════════════════════════════════════
// 👤 담당: A — Orval 훅 조합 및 화면 로직
// 📍 이 파일: apps/web/src/features/maintenance/hooks/useMaintenance.ts
// 🔨 상태: 구현(2026-12-23) — `㊽-1` 점검 중
// 🔗 협력 및 연결 — components/MaintenancePage.tsx가 부르고, 자동 생성 훅 useGetMaintenance(`GET /maintenance`)와
//                   @gilnyang/shared의 formatMaintenancePeriod를 써요.
// 📚 근거 — 01 §6.8(안내 문구 비우면 기본 문구, 시간 상자는 시작 · 종료 둘 다 있을 때만, 앱을 다시 열면 `GET /maintenance`로 다시 확인),
//           07 §4.2(서버 데이터는 TanStack Query가 가짐 — zustand · useState에 복사하지 않음)
// ══════════════════════════════════════════════════════════════
//
// 이 훅이 하는 일
//   점검 화면이 열리면 `GET /maintenance`(가드 없음, 점검 중에도 응답)로 지금 점검 중인지 물어봐요.
//   - 점검 중(`isActive: true`)  → 안내 문구와 점검 시간을 보여 줘요.
//   - 점검이 끝났거나 점검 중이 아님 → 홈(`/`)으로 보내요. (주소를 직접 입력해 들어온 경우, 점검이 끝난 뒤 다시 연 경우)
//   - 응답을 못 받음(네트워크 오류 등) → 기본 문구만 보여 줘요(시간 상자 없음). 점검 화면에 와 있다는 것 자체가
//     503을 받았다는 뜻일 가능성이 높아서, 화면을 비워 두는 것보다 안내를 보여 주는 쪽을 골랐어요.
//   - "앱을 다시 열면 다시 확인"은 QueryProvider의 `refetchOnWindowFocus`(탭 복귀 때 갱신)로 처리돼요.
//
// 반환값 `isChecking`
//   "아직 점검 여부를 모르거나, 점검이 아니라서 홈으로 이동하는 중"이면 true예요.
//   화면은 이 동안 숨겨 두어서, 점검 중이 아닌 사용자에게 점검 화면이 잠깐 번쩍이는 걸 막아요.
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { useGetMaintenance } from '@gilnyang/api/user';
import { formatMaintenancePeriod } from '@gilnyang/shared';

import { HOME_PATH, MAINTENANCE_DEFAULT_MESSAGE } from '../constants';

export interface UseMaintenanceResult {
  /** 점검 여부를 확인하는 중이거나 홈으로 이동하는 중이에요. 이 동안 화면을 숨겨요. */
  isChecking: boolean;
  /** 안내 문구예요. 어드민이 비워 두면 기본 문구예요. */
  message: string;
  /** `12월 3일 (목) 02:00 ~ 05:00` 같은 점검 시간이에요. 시작 · 종료가 둘 다 없으면 `null`이라 상자를 그리지 않아요. */
  period: string | null;
}

export function useMaintenance(): UseMaintenanceResult {
  const router = useRouter();
  // retry를 끈 이유: 기본값(3번 재시도)이면 서버가 응답하지 않을 때 화면이 몇 초 동안 숨겨진 채로 남아요.
  const { data, isPending } = useGetMaintenance({ query: { retry: false } });

  //비교를 잘해야됨
  //isActive = true -> 점검중, isNotUnderMaintenance = false
  //isActive = false -> 정상, isNotUnderMaintenance = true
  const isNotUnderMaintenance = data?.isActive === false;

  //위에서 isNotUnderMaintenance = false (점검중) -> return에 점검중 반환값을 돌려줌
  //위에서 isNotUnderMaintenance = true (정상) -> HOME_PATH로 라우팅 이동 (홈화면)
  useEffect(() => {
    if (isNotUnderMaintenance) router.replace(HOME_PATH);
  }, [isNotUnderMaintenance, router]);

  return {
    isChecking: isPending || isNotUnderMaintenance,
    // 어드민이 보낸 문구가 비어 있거나 공백뿐이면 기본 문구를 써요.
    message: data?.message?.trim() ? data.message : MAINTENANCE_DEFAULT_MESSAGE,
    period: formatMaintenancePeriod(data?.startAt, data?.endAt),
  };
}
