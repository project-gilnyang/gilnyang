'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 고양이 상세 · 수정 로딩 스켈레톤 (㊻)
// 📍 이 파일: apps/web/src/features/cats/components/CatDetailSkeleton.tsx
// ══════════════════════════════════════════════════════════════
import { Skeleton } from '@gilnyang/ui';

export function CatDetailSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="고양이 정보를 불러오는 중이에요"
      style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingBottom: 32 }}
    >
      <Skeleton width="100%" height={360} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingInline: 16 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <Skeleton width={64} height={24} radius="full" />
          <Skeleton width={76} height={24} radius="full" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Skeleton variant="text" width="45%" height={28} />
          <Skeleton variant="text" width="60%" height={18} />
        </div>
        <Skeleton width="100%" height={68} radius="r3" />
        <Skeleton width="100%" height={84} radius="r3" />
        <Skeleton width="100%" height={160} radius="r3" />
      </div>
    </div>
  );
}
