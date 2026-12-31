// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 화면 조합
// 📍 이 파일: apps/web/src/features/map/components/CatOverlay.tsx
// 🔨 상태: 1단계 구현 (핀 · 목록 줄 → ④ 고양이 카드 오버레이). 브라우저 확인(2026-12-22).
// 🔗 협력 및 연결 — MapPage.tsx가 사용. B의 CatCard(@gilnyang/cat-card) · CareToggle(features/cats, 수정하지 않음),
//   useGetCatsCatId(@gilnyang/api/user, 자동 생성).
// 📚 근거 — 03 §6.3 카드 오버레이, Figma ④ `48:2`.
//
// 인기냥 배지는 careCount 5 이상. 카드를 누르면 ⑤ 상세, ✕ · 어두운 배경 · Esc로 닫는다(Esc는 C가 정함).
// 조회 실패(삭제 · 숨김 404 등)면 스낵바를 띄우고 닫는다 (정책에 문구가 없어 C가 정함).
// ══════════════════════════════════════════════════════════════

'use client';

import { useEffect, useRef } from 'react';

import { useRouter } from 'next/navigation';

import { XMarkIcon } from '@heroicons/react/24/outline';
import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { getGetMapCatsQueryKey, getGetMapPinsQueryKey, useGetCatsCatId } from '@gilnyang/api/user';
import { CatCard } from '@gilnyang/cat-card';
import { enqueueSnackbar } from '@gilnyang/ui';

import { CareToggle } from '../../cats/components/CareToggle';

import * as styles from './CatOverlay.css';

interface CatOverlayProps {
  catId: number;
  onClose: () => void;
}

export function CatOverlay({ catId, onClose }: CatOverlayProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const closeRef = useRef<HTMLButtonElement>(null);
  // 💡 B의 CareToggle과 같은 조회 키라서, 안부 버튼을 누르면 이 화면도 바로 바뀐다.
  const { data: cat, error } = useGetCatsCatId(catId, {
    query: { retry: false, refetchOnMount: 'always' },
  });

  useEffect(() => {
    closeRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!error) return;
    const notFound = isAxiosError(error) && error.response?.status === 404;
    enqueueSnackbar(notFound ? '볼 수 없는 카드예요' : '카드를 불러오지 못했어요');
    onClose();
  }, [error, onClose]);

  // ♡ 필터 중에 안부를 해제하면 핀과 목록도 바뀌어야 한다.
  const refreshMap = () => {
    void queryClient.invalidateQueries({ queryKey: getGetMapPinsQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getGetMapCatsQueryKey() });
  };

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label="고양이 카드"
      onClick={(event) => {
        // 카드 · 버튼이 아닌 어두운 배경을 눌렀을 때만 닫는다.
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <button
        ref={closeRef}
        type="button"
        className={styles.closeButton}
        aria-label="닫기"
        onClick={onClose}
      >
        <XMarkIcon className={styles.closeIcon} aria-hidden="true" />
      </button>

      {cat ? (
        <>
          <div className={styles.card}>
            <CatCard
              card={{
                ...cat,
                note: cat.note ?? null,
                artBgUrl: cat.artBgUrl ?? null,
                bodyBgUrl: cat.bodyBgUrl ?? null,
                authorNickname: cat.authorNickname ?? null,
              }}
              popularBadge={cat.careCount >= 5}
              onPressCard={() => router.push(`/cats/${cat.id}`)}
            />
          </div>
          <div className={styles.care}>
            <CareToggle
              catId={cat.id}
              isCared={cat.isCared}
              onUnauthenticated={() => router.push('/login')}
              onSuccessChange={refreshMap}
            />
          </div>
        </>
      ) : (
        <p className={styles.loading}>카드를 불러오는 중이에요</p>
      )}
    </div>
  );
}
