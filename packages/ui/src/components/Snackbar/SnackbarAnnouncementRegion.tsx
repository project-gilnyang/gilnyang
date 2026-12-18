// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 오버레이 내부 Snackbar 접근성 안내
// 📍 이 파일: packages/ui/src/components/Snackbar/SnackbarAnnouncementRegion.tsx
// 🔗 협력 및 연결 — Snackbar store, Modal, BottomSheet.
// ══════════════════════════════════════════════════════════════
'use client';

import { useSnackbarStore } from '../../stores/snackbar.store';
import { announcementRegion } from './Snackbar.css';

interface SnackbarAnnouncementRegionProps {
  overlayId: string;
}

/** 활성 Modal 또는 BottomSheet 콘텐츠 안에서만 Snackbar를 안내합니다. */
export function SnackbarAnnouncementRegion({ overlayId }: SnackbarAnnouncementRegionProps) {
  const active = useSnackbarStore(
    (state) => state.activeOverlayIds[state.activeOverlayIds.length - 1] === overlayId,
  );
  const announcement = useSnackbarStore((state) => state.overlayAnnouncement);
  const currentAnnouncement = active ? announcement : null;

  return (
    <div
      className={announcementRegion}
      aria-hidden={!active || undefined}
      {...(active ? { role: 'status', 'aria-live': 'polite' as const, 'aria-atomic': true } : {})}
    >
      {currentAnnouncement && (
        <span key={currentAnnouncement.id}>{currentAnnouncement.message}</span>
      )}
    </div>
  );
}
