'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 안부 탭 타일 클릭 시 뜨는 카드 오버레이
// 📍 이 파일: apps/web/src/features/cats/components/CatTileOverlay.tsx
// 🔨 상태: 구현 — GET /cats/:catId 조회 후 CatCard 표시, 카드 탭 시 상세 이동.
// 🔗 협력 및 연결 — @gilnyang/cat-card, CatCardRevealOverlay.css.ts, CatsPage.tsx.
// 📚 근거 — 02 §6.15.
// ══════════════════════════════════════════════════════════════
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { XMarkIcon } from '@heroicons/react/24/outline';

import { useGetCatsCatId } from '@gilnyang/api/user';
import { CatCard, type CatCardData } from '@gilnyang/cat-card';
import { ErrorState } from '@gilnyang/ui';

import * as styles from './CatCardRevealOverlay.css';

export interface CatTileOverlayProps {
  catId: number;
  onClose: () => void;
}

export function CatTileOverlay({ catId, onClose }: CatTileOverlayProps) {
  const router = useRouter();
  const {
    data: cat,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useGetCatsCatId(catId, {
    query: {
      retry: false,
    },
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const cardData: CatCardData | null = cat
    ? {
        id: cat.id,
        catalogNo: cat.catalogNo,
        name: cat.name,
        coatCode: cat.coatCode,
        attribute: cat.attribute,
        earCut: cat.earCut,
        note: cat.note ?? null,
        regionName: cat.regionName,
        isRare: cat.isRare,
        isFieldVerified: cat.isFieldVerified,
        cutoutImageUrl: cat.cutoutImageUrl,
        artBgUrl: cat.artBgUrl ?? null,
        bodyBgUrl: cat.bodyBgUrl ?? null,
        authorNickname: cat.authorNickname ?? null,
        createdAt: cat.createdAt,
      }
    : null;

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={cat ? `${cat.name} 고양이 카드` : '고양이 카드'}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={styles.frame}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            onClose();
          }
        }}
      >
        <div className={styles.closeRow}>
          <button
            type="button"
            className={styles.closeButton}
            aria-label="카드 닫기"
            onClick={onClose}
          >
            <XMarkIcon width={20} height={20} />
          </button>
        </div>

        {cardData ? (
          <div className={styles.cardStage}>
            <CatCard
              card={cardData}
              popularBadge={(cat?.careCount ?? 0) >= 5}
              onPressCard={() => router.push(`/cats/${catId}`)}
            />
          </div>
        ) : isError ? (
          <div className={styles.banner}>
            <ErrorState onRetry={() => void refetch()} retrying={isFetching} />
          </div>
        ) : (
          isLoading && (
            <div className={styles.banner}>
              <p className={styles.bannerSubtitle} role="status">
                카드를 불러오는 중이에요...
              </p>
            </div>
          )
        )}
      </div>
    </div>
  );
}
