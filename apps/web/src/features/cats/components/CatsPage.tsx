'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 안부 탭 목록 (`㉒` · `㉓` · `㉓-1`)
// 📍 이 파일: apps/web/src/features/cats/components/CatsPage.tsx
// 🔨 상태: 구현 — 내가 등록한 고양이 목록 · 정렬 · 무한 스크롤 · 빈 상태.
// 🔗 협력 및 연결 — hooks/useCats.ts, packages/cat-card(CatCardArt). 헤더는 components/CareTabHeader.
// 📚 근거 — 02 §6.15, Figma 96:3 · 96:37 · 662:750.
// ══════════════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { isAxiosError } from 'axios';

import { GetCatsMineSort, useGetMe, type MyCatItemDto } from '@gilnyang/api/user';
import { CatCardArt } from '@gilnyang/cat-card';
import { toKst } from '@gilnyang/shared';
import { Button, EmptyState, ErrorState, Skeleton } from '@gilnyang/ui';

import { useMyCats } from '../hooks/useCats';
import { clearPendingRevealCat, usePendingRevealCat } from '../stores/cat-reveal.store';
import { CatCardRevealOverlay } from './CatCardRevealOverlay';
import { CatTileOverlay } from './CatTileOverlay';
import * as styles from './CatsPage.css';

const SORT_OPTIONS = [
  { value: GetCatsMineSort.latest, label: '최신순' },
  { value: GetCatsMineSort.oldest, label: '오래된순' },
] as const;

export function CatsPage() {
  // 정렬은 기억하지 않는다. 들어올 때마다 최신순 (02 §6.15)
  const [sort, setSort] = useState<GetCatsMineSort>(GetCatsMineSort.latest);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const pendingReveal = usePendingRevealCat();

  useEffect(
    () => () => {
      // React StrictMode의 마운트 검증용 가상 언마운트에서는 경로가 '/cats' 그대로이므로 비우지 않는다.
      queueMicrotask(() => {
        if (typeof window !== 'undefined' && window.location.pathname !== '/cats') {
          clearPendingRevealCat();
        }
      });
    },
    [],
  );

  const revealOverlay = pendingReveal ? (
    <CatCardRevealOverlay
      cat={pendingReveal.cat}
      authorNickname={pendingReveal.authorNickname}
      onClose={clearPendingRevealCat}
    />
  ) : null;
  const me = useGetMe({ query: { retry: false, staleTime: 60_000 } });
  const isAuthenticated = Boolean(me.data);

  const {
    data,
    isError,
    isFetching,
    isPlaceholderData,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
    refetch,
  } = useMyCats(sort, isAuthenticated);

  const sentinelRef = useRef<HTMLDivElement>(null);
  const canLoadMore = hasNextPage && !isFetching && !isFetchNextPageError && !isPlaceholderData;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !canLoadMore) return;

    // 끝에 닿기 조금 전에 미리 불러온다
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void fetchNextPage();
      },
      { rootMargin: '400px' },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [canLoadMore, fetchNextPage]);

  if (me.isPending) {
    return (
      <>
        <CatsLoadingSkeleton />
        {revealOverlay}
      </>
    );
  }

  if (!isAuthenticated) {
    const isUnauthenticated =
      !me.isError || (isAxiosError(me.error) && me.error.response?.status === 401);
    return (
      <>
        <div className={styles.centerState}>
          {isUnauthenticated ? (
            <div className={styles.loginPrompt}>
              <span className={styles.loginIcon} aria-hidden="true">
                🔒
              </span>
              <h2 className={styles.loginTitle}>로그인이 필요해요</h2>
              <p className={styles.loginDesc}>로그인하면 내가 등록한 고양이 도감을 볼 수 있어요.</p>
              <Link href="/login" className={styles.loginButton}>
                로그인하기
              </Link>
            </div>
          ) : (
            <ErrorState onRetry={() => void me.refetch()} retrying={me.isFetching} />
          )}
        </div>
        {revealOverlay}
      </>
    );
  }

  if (!data) {
    return (
      <>
        {isError ? (
          <div className={styles.centerState}>
            <ErrorState onRetry={() => void refetch()} retrying={isFetching} />
          </div>
        ) : (
          <CatsLoadingSkeleton />
        )}
        {revealOverlay}
      </>
    );
  }

  const cats = data.pages.flatMap((page) => page.items);
  const totalCount = data.pages[0]?.totalCount ?? 0;

  if (cats.length === 0) {
    return (
      <>
        <div className={styles.centerState}>
          <EmptyState
            title="🐱 아직 안부를 전한 골목친구가 없어요"
            description="첫 만남을 기록해보세요!"
            action={
              <Link href="/cats/new" className={styles.emptyLink}>
                첫 만남 기록하기
              </Link>
            }
          />
        </div>
        {revealOverlay}
      </>
    );
  }

  return (
    <>
      <div className={styles.content}>
        <p className={styles.summary}>
          지금까지 <span className={styles.summaryCount}>{totalCount}마리</span>의 친구에게
          <br />
          안부를 전했어요.
        </p>

        <div className={styles.toolbar}>
          <p className={styles.total}>전체 {totalCount}마리</p>
          <div className={styles.sortGroup} role="group" aria-label="정렬">
            {SORT_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={styles.sortChip({ selected: sort === option.value })}
                aria-pressed={sort === option.value}
                onClick={() => setSort(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <ul className={styles.grid} aria-busy={isPlaceholderData}>
          {cats.map((cat, index) => (
            <li key={cat.id} className={styles.gridItem}>
              <CatTile cat={cat} onSelect={() => setSelectedIndex(index)} />
            </li>
          ))}
        </ul>

        {isFetchNextPageError ? (
          <div className={styles.more}>
            <p className={styles.moreText} role="alert">
              고양이를 더 불러오지 못했어요.
            </p>
            <Button
              size="md"
              variant="secondary"
              loading={isFetchingNextPage}
              onClick={() => void fetchNextPage()}
            >
              다시 시도
            </Button>
          </div>
        ) : (
          hasNextPage && (
            <div ref={sentinelRef} className={styles.more}>
              <p className={styles.moreText} role="status">
                {isFetchingNextPage ? '더 불러오는 중이에요...' : ''}
              </p>
            </div>
          )
        )}
      </div>
      {selectedIndex !== null && (
        <CatTileOverlay
          catIds={cats.map((cat) => cat.id)}
          initialIndex={selectedIndex}
          totalCount={totalCount}
          hasNextPage={hasNextPage}
          onLoadMore={() => {
            if (!isFetchingNextPage) void fetchNextPage();
          }}
          onClose={() => setSelectedIndex(null)}
        />
      )}
      {revealOverlay}
    </>
  );
}

function CatTile({ cat, onSelect }: { cat: MyCatItemDto; onSelect: () => void }) {
  return (
    <button type="button" className={styles.tile} onClick={onSelect}>
      <div className={styles.art}>
        <CatCardArt
          card={{
            name: cat.name,
            attribute: cat.attribute,
            cutoutImageUrl: cat.cutoutImageUrl,
            artBgUrl: cat.artBgUrl ?? null,
          }}
        />
        {cat.isHiddenByAdmin && <span className={styles.hiddenBadge}>숨김</span>}
      </div>
      <p className={styles.name}>{cat.name}</p>
      <p className={styles.region}>{cat.regionName}</p>
      <p className={styles.date}>{toKst(cat.createdAt).format('YY.MM.DD')}</p>
    </button>
  );
}

const SKELETON_TILE_KEYS = [0, 1, 2, 3] as const;

function CatsLoadingSkeleton() {
  return (
    <div
      className={styles.content}
      role="status"
      aria-busy="true"
      aria-label="고양이 목록을 불러오는 중이에요"
    >
      <Skeleton width="100%" height={84} radius="r4" />
      <div className={styles.skeletonRow}>
        <Skeleton variant="text" width={72} height={19} />
        <div className={styles.skeletonChips}>
          <Skeleton width={65} height={33} radius="full" />
          <Skeleton width={78} height={33} radius="full" />
        </div>
      </div>
      <ul className={styles.grid} aria-hidden="true">
        {SKELETON_TILE_KEYS.map((key) => (
          <li key={key} className={styles.gridItem}>
            <div className={styles.tile}>
              <div className={styles.art}>
                <Skeleton width="100%" height="100%" radius="r3_5" />
              </div>
              <Skeleton variant="text" width="75%" height={20} />
              <Skeleton variant="text" width="55%" height={16} />
              <Skeleton variant="text" width="45%" height={14} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
