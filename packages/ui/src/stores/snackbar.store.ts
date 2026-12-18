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

interface SnackbarAnnouncement {
  id: number;
  message: string;
}

interface SnackbarState {
  queue: SnackbarItem[];
  activeOverlayIds: string[];
  globalAnnouncement: SnackbarAnnouncement | null;
  overlayAnnouncement: SnackbarAnnouncement | null;
  lastAnnouncedId: number;
  enqueue: (message: string) => void;
  removeCurrent: (id: number) => void;
  registerOverlay: (id: string) => void;
  unregisterOverlay: (id: string) => void;
  announceCurrent: (announcement: SnackbarAnnouncement) => void;
}

let nextSnackbarId = 0;

export const useSnackbarStore = create<SnackbarState>()((set) => ({
  queue: [],
  activeOverlayIds: [],
  globalAnnouncement: null,
  overlayAnnouncement: null,
  lastAnnouncedId: 0,
  enqueue: (message) => {
    const item: SnackbarItem = { id: ++nextSnackbarId, message };
    set((state) => ({ queue: [...state.queue, item] }));
  },
  removeCurrent: (id) =>
    set((state) => {
      if (state.queue[0]?.id !== id) return state;

      return {
        queue: state.queue.slice(1),
        globalAnnouncement: state.globalAnnouncement?.id === id ? null : state.globalAnnouncement,
        overlayAnnouncement:
          state.overlayAnnouncement?.id === id ? null : state.overlayAnnouncement,
      };
    }),
  registerOverlay: (id) =>
    set((state) => {
      const activeId = state.activeOverlayIds[state.activeOverlayIds.length - 1];
      if (activeId === id) return state;

      return {
        activeOverlayIds: [...state.activeOverlayIds.filter((overlayId) => overlayId !== id), id],
        globalAnnouncement: null,
        overlayAnnouncement: null,
      };
    }),
  unregisterOverlay: (id) =>
    set((state) => {
      if (!state.activeOverlayIds.includes(id)) return state;

      const activeId = state.activeOverlayIds[state.activeOverlayIds.length - 1];
      const activeOverlayIds = state.activeOverlayIds.filter((overlayId) => overlayId !== id);
      const nextActiveId = activeOverlayIds[activeOverlayIds.length - 1];

      return {
        activeOverlayIds,
        ...(activeId === nextActiveId
          ? {}
          : { globalAnnouncement: null, overlayAnnouncement: null }),
      };
    }),
  announceCurrent: (announcement) =>
    set((state) => {
      if (state.queue[0]?.id !== announcement.id || announcement.id <= state.lastAnnouncedId) {
        return state;
      }

      const hasActiveOverlay = state.activeOverlayIds.length > 0;
      return {
        lastAnnouncedId: announcement.id,
        globalAnnouncement: hasActiveOverlay ? null : announcement,
        overlayAnnouncement: hasActiveOverlay ? announcement : null,
      };
    }),
}));

/** 공백뿐인 문구는 무시하고 나머지는 FIFO로 표시 대기열에 추가합니다. */
export function enqueueSnackbar(message: string): void {
  if (message.trim().length === 0) return;
  useSnackbarStore.getState().enqueue(message);
}
