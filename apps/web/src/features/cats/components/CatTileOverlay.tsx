'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 안부 탭 타일 클릭 시 뜨는 카드 덱 · 스와이프 오버레이
// 📍 이 파일: apps/web/src/features/cats/components/CatTileOverlay.tsx
// 🔨 상태: 구현 — 3장 카드 덱 겹침 + 좌우 스와이프(틴더식) + 화살표/키보드 넘김 + 프리페치.
// 🔗 협력 및 연결 — @gilnyang/cat-card, CatCardRevealOverlay.css.ts, CatTileOverlay.css.ts, CatsPage.tsx.
// 📚 근거 — 02 §6.15.
// ══════════════════════════════════════════════════════════════
import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronLeftIcon, ChevronRightIcon, XMarkIcon } from '@heroicons/react/24/outline';
import clsx from 'clsx';

import {
  getGetCatsCatIdQueryOptions,
  useGetCatsCatId,
  type GetCatsCatIdResponseDto,
} from '@gilnyang/api/user';
import { CatCard, type CatCardData } from '@gilnyang/cat-card';
import { ErrorState, Skeleton } from '@gilnyang/ui';

import * as overlayStyles from './CatCardRevealOverlay.css';
import * as styles from './CatTileOverlay.css';

const SWIPE_START_PX = 24;
const SWIPE_COMMIT_PX = 80;
const FLICK_MIN_PX = 40;
const FLICK_VELOCITY = 0.45;
const DRAG_CLICK_GUARD_PX = 10;
const EXIT_MS = 180;

export interface CatTileOverlayProps {
  catIds: number[];
  initialIndex: number;
  totalCount: number;
  hasNextPage?: boolean;
  onLoadMore?: () => void;
  onClose: () => void;
}

function toCardData(cat: GetCatsCatIdResponseDto): CatCardData {
  return {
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
  };
}

export function CatTileOverlay({
  catIds,
  initialIndex,
  totalCount,
  hasNextPage = false,
  onLoadMore,
  onClose,
}: CatTileOverlayProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [exitDirection, setExitDirection] = useState<-1 | 1 | null>(null);
  const [enteringPrev, setEnteringPrev] = useState(false);

  const gestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    swiping: boolean;
  } | null>(null);
  const didDragRef = useRef(false);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const safeIndex = Math.min(Math.max(currentIndex, 0), Math.max(catIds.length - 1, 0));
  const prevId = catIds[safeIndex - 1] ?? 0;
  const catId = catIds[safeIndex] ?? 0;
  const next1Id = catIds[safeIndex + 1] ?? 0;
  const next2Id = catIds[safeIndex + 2] ?? 0;
  const hasPrev = safeIndex > 0;
  const hasNext = safeIndex < catIds.length - 1;

  const { data: prevCat } = useGetCatsCatId(prevId, {
    query: {
      enabled: prevId > 0,
      retry: false,
    },
  });

  const {
    data: cat,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useGetCatsCatId(catId, {
    query: {
      enabled: catId > 0,
      retry: false,
    },
  });

  const { data: next1Cat } = useGetCatsCatId(next1Id, {
    query: {
      enabled: next1Id > 0,
      retry: false,
    },
  });

  const { data: next2Cat } = useGetCatsCatId(next2Id, {
    query: {
      enabled: next2Id > 0,
      retry: false,
    },
  });

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    };
  }, []);

  // 인접 카드 미리 불러오기 + 마지막 2장 남으면 다음 페이지 자동 요청
  useEffect(() => {
    const prev2Id = catIds[safeIndex - 2];
    const next3Id = catIds[safeIndex + 3];
    if (prev2Id) void queryClient.prefetchQuery(getGetCatsCatIdQueryOptions(prev2Id));
    if (next3Id) void queryClient.prefetchQuery(getGetCatsCatIdQueryOptions(next3Id));

    if (hasNextPage && onLoadMore && safeIndex >= catIds.length - 2) {
      onLoadMore();
    }
  }, [catIds, hasNextPage, onLoadMore, queryClient, safeIndex]);

  const stepTo = useCallback(
    (direction: -1 | 1) => {
      if (exitDirection !== null || enteringPrev) return;
      if (direction === -1 && !hasPrev) return;
      if (direction === 1 && !hasNext) return;

      const reduceMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reduceMotion) {
        setDragX(0);
        setCurrentIndex((prev) => prev + direction);
        return;
      }

      setIsDragging(false);
      if (direction === -1) {
        setEnteringPrev(true);
        transitionTimerRef.current = setTimeout(() => {
          setEnteringPrev(false);
          setDragX(0);
          setCurrentIndex((prev) => prev - 1);
        }, EXIT_MS);
        return;
      }

      setExitDirection(1);
      transitionTimerRef.current = setTimeout(() => {
        setExitDirection(null);
        setDragX(0);
        setCurrentIndex((prev) => prev + 1);
      }, EXIT_MS);
    },
    [enteringPrev, exitDirection, hasNext, hasPrev],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowLeft') stepTo(-1);
      else if (event.key === 'ArrowRight') stepTo(1);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, stepTo]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (exitDirection !== null || enteringPrev) return;
    didDragRef.current = false;
    gestureRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startTime: event.timeStamp,
      swiping: false,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;

    const dx = event.clientX - gesture.startX;
    const dy = event.clientY - gesture.startY;
    if (Math.abs(dx) > DRAG_CLICK_GUARD_PX || Math.abs(dy) > DRAG_CLICK_GUARD_PX) {
      didDragRef.current = true;
    }

    if (!gesture.swiping) {
      // 짧은/수직 중심 드래그는 CatCard의 3D 기울이기로 남긴다.
      if (Math.abs(dx) > SWIPE_START_PX && Math.abs(dx) > Math.abs(dy) * 1.2) {
        gesture.swiping = true;
        setIsDragging(true);
      } else {
        return;
      }
    }

    const blockedEdge = (dx > 0 && !hasPrev) || (dx < 0 && !hasNext);
    setDragX(blockedEdge ? dx * 0.25 : dx);
  };

  const finishSwipe = (event: PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    gestureRef.current = null;
    setIsDragging(false);

    if (!gesture.swiping) {
      setDragX(0);
      return;
    }

    const dx = event.clientX - gesture.startX;
    const dt = Math.max(event.timeStamp - gesture.startTime, 1);
    const velocity = Math.abs(dx) / dt;
    const committed =
      Math.abs(dx) >= SWIPE_COMMIT_PX ||
      (Math.abs(dx) >= FLICK_MIN_PX && velocity >= FLICK_VELOCITY);

    if (committed && dx < 0 && hasNext) {
      stepTo(1);
    } else if (committed && dx > 0 && hasPrev) {
      stepTo(-1);
    } else {
      setDragX(0);
    }
  };

  const prevCardData = prevCat ? toCardData(prevCat) : null;
  const cardData = cat ? toCardData(cat) : null;
  const next1CardData = next1Cat ? toCardData(next1Cat) : null;
  const next2CardData = next2Cat ? toCardData(next2Cat) : null;

  const isPullingPrev = hasPrev && (enteringPrev || dragX > 0);
  const prevProgress = enteringPrev ? 1 : isPullingPrev ? Math.min(1, dragX / 360) : 0;
  const prevTranslateX = enteringPrev ? 0 : -360 + Math.min(360, Math.max(0, dragX));
  const prevRotateDeg = prevTranslateX * 0.03;

  // 오른쪽으로 이전 카드를 끌어올 때는 현재 카드가 뒤(scale 0.95)로 살짝 물러난다.
  const translateX =
    exitDirection !== null ? -exitDirection * 360 : dragX < 0 || !hasPrev ? dragX : 0;
  const rotateDeg =
    exitDirection !== null ? -exitDirection * 12 : dragX < 0 || !hasPrev ? dragX * 0.04 : 0;
  const stageScale = isPullingPrev ? 1 - 0.05 * prevProgress : 1;
  const stageY = isPullingPrev ? 12 * prevProgress : 0;
  const stageOpacity =
    exitDirection !== null
      ? 0
      : dragX < 0
        ? Math.max(0.45, 1 - Math.abs(dragX) / 480)
        : 1 - 0.12 * prevProgress;

  // 왼쪽으로 앞 카드를 넘길수록 뒤 카드들이 앞으로 부드럽게 올라온다.
  const deckProgress =
    exitDirection !== null ? 1 : dragX < 0 ? Math.min(1, Math.abs(dragX) / 140) : 0;
  const back1Scale = isPullingPrev ? 0.95 - 0.05 * prevProgress : 0.95 + 0.05 * deckProgress;
  const back1Y = isPullingPrev ? 12 + 12 * prevProgress : 12 * (1 - deckProgress);
  const back1Opacity = isPullingPrev ? 0.88 - 0.2 * prevProgress : 0.88 + 0.12 * deckProgress;
  const back2Scale = isPullingPrev ? 0.9 - 0.05 * prevProgress : 0.9 + 0.05 * deckProgress;
  const back2Y = isPullingPrev ? 24 + 8 * prevProgress : 24 - 12 * deckProgress;
  const back2Opacity = isPullingPrev ? 0.68 * (1 - prevProgress) : 0.68 + 0.2 * deckProgress;

  return (
    <div
      className={overlayStyles.overlay}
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
        className={overlayStyles.frame}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            onClose();
          }
        }}
      >
        <div className={overlayStyles.closeRow}>
          <button
            type="button"
            className={overlayStyles.closeButton}
            aria-label="카드 닫기"
            onClick={onClose}
          >
            <XMarkIcon width={20} height={20} />
          </button>
        </div>

        <div className={styles.deck}>
          {next2Id > 0 && (
            <div
              key={`deck-${next2Id}`}
              className={clsx(styles.deckLayer, !isDragging && styles.swipeAnimated)}
              aria-hidden="true"
              style={{
                zIndex: 1,
                transform: `translate3d(0, ${back2Y}px, 0) scale(${back2Scale})`,
                opacity: back2Opacity,
              }}
            >
              {next2CardData ? (
                <CatCard card={next2CardData} popularBadge={(next2Cat?.careCount ?? 0) >= 5} />
              ) : (
                <div className={styles.deckPlaceholder} />
              )}
            </div>
          )}

          {next1Id > 0 && (
            <div
              key={`deck-${next1Id}`}
              className={clsx(styles.deckLayer, !isDragging && styles.swipeAnimated)}
              aria-hidden="true"
              style={{
                zIndex: 2,
                transform: `translate3d(0, ${back1Y}px, 0) scale(${back1Scale})`,
                opacity: back1Opacity,
              }}
            >
              {next1CardData ? (
                <CatCard card={next1CardData} popularBadge={(next1Cat?.careCount ?? 0) >= 5} />
              ) : (
                <div className={styles.deckPlaceholder} />
              )}
            </div>
          )}

          <div
            key={`stage-${catId}`}
            className={clsx(styles.swipeStage, !isDragging && styles.swipeAnimated)}
            style={{
              transform: `translate3d(${translateX}px, ${stageY}px, 0) scale(${stageScale}) rotate(${rotateDeg}deg)`,
              opacity: stageOpacity,
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishSwipe}
            onPointerCancel={finishSwipe}
          >
            {cardData ? (
              <CatCard
                card={cardData}
                popularBadge={(cat?.careCount ?? 0) >= 5}
                onPressCard={() => {
                  if (didDragRef.current) return;
                  router.push(`/cats/${catId}`);
                }}
              />
            ) : isError ? (
              <div className={overlayStyles.banner}>
                <ErrorState onRetry={() => void refetch()} retrying={isFetching} />
              </div>
            ) : (
              isLoading && (
                <div
                  role="status"
                  aria-busy="true"
                  aria-label="카드를 불러오는 중이에요"
                  style={{ width: '100%', aspectRatio: '358 / 500' }}
                >
                  <Skeleton width="100%" height="100%" radius="r4" />
                </div>
              )
            )}
          </div>

          {prevId > 0 && isPullingPrev && (
            <div
              key={`prev-${prevId}`}
              className={clsx(styles.deckLayer, !isDragging && styles.swipeAnimated)}
              aria-hidden="true"
              style={{
                zIndex: 4,
                transform: `translate3d(${prevTranslateX}px, 0, 0) rotate(${prevRotateDeg}deg)`,
                opacity: Math.max(0.25, prevProgress),
              }}
            >
              {prevCardData ? (
                <CatCard card={prevCardData} popularBadge={(prevCat?.careCount ?? 0) >= 5} />
              ) : (
                <div className={styles.deckPlaceholder} />
              )}
            </div>
          )}
        </div>

        <div className={styles.navRow}>
          <button
            type="button"
            className={styles.navButton}
            aria-label="이전 고양이 카드"
            disabled={!hasPrev}
            onClick={() => stepTo(-1)}
          >
            <ChevronLeftIcon width={20} height={20} />
          </button>
          <span className={styles.counterPill} aria-live="polite">
            {safeIndex + 1} / {Math.max(totalCount, catIds.length)}
          </span>
          <button
            type="button"
            className={styles.navButton}
            aria-label="다음 고양이 카드"
            disabled={!hasNext}
            onClick={() => stepTo(1)}
          >
            <ChevronRightIcon width={20} height={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
