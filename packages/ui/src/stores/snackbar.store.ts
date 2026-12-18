// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 공용 Snackbar Zustand 대기열
// 📍 이 파일: packages/ui/src/stores/snackbar.store.ts
// 🔗 협력 및 연결 — components/Snackbar/Snackbar.tsx.
// 📚 근거 — 정책 07 §3.3·§4.2 (화면 상태, persist 금지).
// ══════════════════════════════════════════════════════════════
'use client';

import { create } from 'zustand';

interface SnackbarItem {
  id: number;
  message: string;
}

interface SnackbarState {
  queue: SnackbarItem[];
  enqueue: (message: string) => void;
  removeCurrent: (id: number) => void;
}

let nextSnackbarId = 0;

export const useSnackbarStore = create<SnackbarState>()((set) => ({
  queue: [],
  enqueue: (message) => {
    const item: SnackbarItem = { id: ++nextSnackbarId, message };
    set((state) => ({ queue: [...state.queue, item] }));
  },
  removeCurrent: (id) =>
    set((state) => (state.queue[0]?.id === id ? { queue: state.queue.slice(1) } : state)),
}));

/** 공백뿐인 문구는 무시하고 나머지는 FIFO로 표시 대기열에 추가합니다. */
export function enqueueSnackbar(message: string): void {
  if (message.trim().length === 0) return;
  useSnackbarStore.getState().enqueue(message);
}
