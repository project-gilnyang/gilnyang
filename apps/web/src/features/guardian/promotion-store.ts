// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 승급 흐름 입력값 (zustand, 메모리만)
// 📍 이 파일: apps/web/src/features/guardian/promotion-store.ts
// 🔨 상태: 구현(2026-12-24) — 승급 A에서 사용. 위저드 · 승급 B도 같은 저장소를 쓸 예정.
// 📚 정책 04 §6.14 — 입력값은 zustand에 두되 persist 금지. 새로고침하면 처음 단계로, 입력값은 모두 사라져요.
// ══════════════════════════════════════════════════════════════
import { create } from 'zustand';

import type { InviteIssuerType } from '@gilnyang/api/user';

/** 고른 동네. 서버에는 이 두 값만 보내요(좌표는 서버가 카카오로 다시 확인). */
export interface PromotionRegion {
  regionCode: string;
  regionName: string;
}

/** 거점 1(필수) · 거점 2(선택) */
export type PromotionSlots = [PromotionRegion | null, PromotionRegion | null];

/** `인증하기`(코드 확인)에 성공한 결과. 이 코드로 승급 완료를 요청해요. */
export interface CheckedInviteCode {
  /** 정리된 코드 `GN-XXXX-XXXX` */
  code: string;
  issuerType: InviteIssuerType;
  issuerNickname: string;
}

interface PromotionState {
  step: number;
  slots: PromotionSlots;
  codeInput: string;
  checked: CheckedInviteCode | null;
  /** 코드 칸 아래 빨간 문구. 없으면 null */
  codeError: string | null;
  setStep: (step: number) => void;
  setSlot: (index: 0 | 1, region: PromotionRegion | null) => void;
  setCodeInput: (value: string) => void;
  setChecked: (checked: CheckedInviteCode | null) => void;
  setCodeError: (message: string | null) => void;
  /** 흐름에 들어올 때마다 불러요. 다른 흐름에서 남은 값이 섞이지 않게. */
  reset: () => void;
}

const INITIAL = {
  step: 1,
  slots: [null, null] as PromotionSlots,
  codeInput: '',
  checked: null,
  codeError: null,
};

export const usePromotionStore = create<PromotionState>((set) => ({
  ...INITIAL,
  setStep: (step) => set({ step }),
  setSlot: (index, region) =>
    set((state) => {
      const slots: PromotionSlots = [...state.slots];
      slots[index] = region;
      // 거점 1을 비우면 거점 2를 앞으로 당겨요(거점 1은 필수).
      if (!slots[0] && slots[1]) return { slots: [slots[1], null] };
      return { slots };
    }),
  // 코드를 다시 입력하면 확인 결과와 오류 문구를 지워요.
  setCodeInput: (codeInput) => set({ codeInput, checked: null, codeError: null }),
  setChecked: (checked) => set({ checked, codeError: null }),
  setCodeError: (codeError) => set({ codeError, checked: null }),
  reset: () => set(INITIAL),
}));

/** 서버에 보낼 동네 목록 (거점 순서 = slot 1, 2) */
export function selectedRegions(slots: PromotionSlots): PromotionRegion[] {
  return slots.filter((region): region is PromotionRegion => region !== null);
}
