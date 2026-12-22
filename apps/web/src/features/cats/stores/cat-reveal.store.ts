'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — ㊺ 카드 발급 오버레이 전달용 임시 메모리 스토어
// 📍 이 파일: apps/web/src/features/cats/stores/cat-reveal.store.ts
// 🔨 상태: `/cats/new` 등록 성공 → `/cats` 안부 탭 이동 후 오버레이를 1회 띄운다.
//   새로고침하면 메모리가 비워져 일반 안부 탭으로 열린다.
// ══════════════════════════════════════════════════════════════
import { useSyncExternalStore } from 'react';

import type { CreatedCat } from '../api';

export interface PendingRevealCat {
  cat: CreatedCat;
  authorNickname?: string;
}

let pending: PendingRevealCat | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

export function setPendingRevealCat(target: PendingRevealCat): void {
  pending = target;
  notify();
}

export function clearPendingRevealCat(): void {
  if (!pending) return;
  pending = null;
  notify();
}

export function usePendingRevealCat(): PendingRevealCat | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => pending,
    () => null,
  );
}
