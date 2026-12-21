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

import { GetCatsMineSort, type MyCatItemDto } from '@gilnyang/api/user';
import { CatCardArt } from '@gilnyang/cat-card';
import { toKst } from '@gilnyang/shared';
import { Button } from '@gilnyang/ui';

import { useMyCats } from '../hooks/useCats';
import * as styles from './CatsPage.css';

const SORT_OPTIONS = [
  { value: GetCatsMineSort.latest, label: '최신순' },
  { value: GetCatsMineSort.oldest, label: '오래된순' },
] as const;

export function CatsPage() {
  // 정렬은 기억하지 않는다. 들어올 때마다 최신순 (02 §6.15)
  const [sort, setSort] = useState<GetCatsMineSort>(GetCatsMineSort.latest);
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
  } = useMyCats(sort);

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

  if (!data) {
    return (
      <div className={styles.centerState}>
        {isError ? (
          <>
            <p className={styles.stateText} role="alert">
              고양이 목록을 불러오지 못했어요.
            </p>
            <Button size="md" loading={isFetching} onClick={() => void refetch()}>
              다시 시도
            </Button>
          </>
        ) : (
          <p className={styles.stateText} role="status">
            고양이 목록을 불러오는 중이에요...
          </p>
        )}
      </div>
    );
  }

  const cats = data.pages.flatMap((page) => page.items);
  const totalCount = data.pages[0]?.totalCount ?? 0;

  if (cats.length === 0) {
    return (
      <div className={styles.centerState}>
        <span className={styles.emptyIcon} aria-hidden>
          🐱
        </span>
        <p className={styles.stateText}>
          아직 안부를 전한 골목친구가 없어요.
          <br />첫 만남을 기록해보세요!
        </p>
        <Link href="/cats/new" className={styles.emptyLink}>
          첫 만남 기록하기
        </Link>
      </div>
    );
  }

  return (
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
        {cats.map((cat) => (
          <li key={cat.id} className={styles.gridItem}>
            <CatTile cat={cat} />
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
  );
}

function CatTile({ cat }: { cat: MyCatItemDto }) {
  return (
    <Link href={`/cats/${cat.id}`} className={styles.tile}>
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
    </Link>
  );
}
