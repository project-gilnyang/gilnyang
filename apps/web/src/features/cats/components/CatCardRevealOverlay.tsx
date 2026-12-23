'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — ㊺ 카드 발급 오버레이 (Figma `188:318`)
// 📍 이 파일: apps/web/src/features/cats/components/CatCardRevealOverlay.tsx
// 🔨 상태: 구현 완료 — `CatCard`(358×500) + 획득 배너 + 오른쪽 위 ✕ 닫기.
// 🔗 협력 및 연결 — @gilnyang/cat-card, cats/api.ts.
// 📚 근거 — 02 §6.8.
// ══════════════════════════════════════════════════════════════
import { useEffect } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';

import { CatCard, type CatCardData } from '@gilnyang/cat-card';

import type { CreatedCat } from '../api';
import * as styles from './CatCardRevealOverlay.css';

export interface CatCardRevealOverlayProps {
  cat: CreatedCat;
  /** 내 닉네임(`GET /me`). 아직 못 받았거나 비어 있으면 `집사`로 보여 준다. */
  authorNickname?: string;
  onClose: () => void;
}

export function CatCardRevealOverlay({ cat, authorNickname, onClose }: CatCardRevealOverlayProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const cardData: CatCardData = {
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
    // null을 넘기면 카드가 `탈퇴한 사용자`로 보여 주므로 대체 문구를 넣는다. /me는 닉네임이 없으면 빈 문자열이다.
    authorNickname: authorNickname || '집사',
    createdAt: cat.createdAt,
  };

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cat-reveal-title"
    >
      <div className={styles.frame}>
        <div className={styles.closeRow}>
          <button
            type="button"
            className={styles.closeButton}
            aria-label="닫고 안부 탭으로 이동"
            onClick={onClose}
          >
            <XMarkIcon width={20} height={20} />
          </button>
        </div>

        <div className={styles.banner}>
          <h2 id="cat-reveal-title" className={styles.bannerTitle}>
            🎉 새로운 냥이 카드 획득!
          </h2>
          <p className={styles.bannerSubtitle}>내 도감에 안전하게 보관했어요.</p>
        </div>

        <div className={styles.cardStage}>
          <CatCard card={cardData} popularBadge={false} />
        </div>
      </div>
    </div>
  );
}
