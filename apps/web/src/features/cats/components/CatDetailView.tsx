'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 고양이 상세 화면 (⑤-A 타인 · ⑤-B 내 글 · ⑤-1~4 관리/숨김)
// 📍 이 파일: apps/web/src/features/cats/components/CatDetailView.tsx
// 📚 근거 — 02 §6.11 ~ §6.14, Figma ⑤-A `48:39`, ⑤-B `69:2`, ⑤-1~4.
// ══════════════════════════════════════════════════════════════
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronLeftIcon,
  EllipsisVerticalIcon,
  InformationCircleIcon,
  MapPinIcon,
} from '@heroicons/react/24/outline';

import type { GetCatsCatIdResponseDto } from '@gilnyang/api/user';
import { COAT_DISPLAYS } from '@gilnyang/cat-card';
import { StaticMap } from '@gilnyang/map';
import { toKst } from '@gilnyang/shared';
import { AppLayout, BottomSheet, Modal, enqueueSnackbar } from '@gilnyang/ui';

import { useCatDetail, useDeleteCat } from '../hooks/useCatDetail';
import { CareToggle } from './CareToggle';
import * as styles from './CatDetailView.css';

export interface CatDetailViewProps {
  catId: number;
  initialCat: GetCatsCatIdResponseDto | null;
}

const ATTRIBUTE_BADGE: Record<GetCatsCatIdResponseDto['attribute'], string> = {
  SUN: '☀️ 햇살',
  FOREST: '🌿 숲',
  WATER: '💧 물',
  MOON: '🌙 달',
};

const ATTRIBUTE_PILL: Record<GetCatsCatIdResponseDto['attribute'], string> = {
  SUN: '☀️ 햇살 속성',
  FOREST: '🌿 숲 속성',
  WATER: '💧 물 속성',
  MOON: '🌙 달 속성',
};

const EAR_CUT_LABEL: Record<GetCatsCatIdResponseDto['earCut'], string> = {
  YES: '✂️ 있음 · TNR 완료',
  NONE: '😺 없음',
  UNKNOWN: '❓ 확인 불가',
};

export function CatDetailView({ catId, initialCat }: CatDetailViewProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  const { data: cat, isLoading } = useCatDetail(catId, initialCat ?? undefined);
  const deleteMutation = useDeleteCat();

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.push('/');
  };

  if (!cat) {
    if (isLoading) {
      return (
        <AppLayout>
          <div className={styles.fallbackState}>고양이 정보를 불러오는 중이에요...</div>
        </AppLayout>
      );
    }
    return (
      <AppLayout>
        <div className={styles.fallbackState}>고양이를 찾을 수 없어요.</div>
      </AppLayout>
    );
  }

  const coat = COAT_DISPLAYS.find((item) => item.code === cat.coatCode);
  const catalogLabel = String(cat.catalogNo).padStart(3, '0');
  const createdLabel = toKst(cat.createdAt).format('YYYY.MM.DD');
  const authorLabel = cat.authorNickname ?? '탈퇴한 사용자';

  const handleConfirmDelete = async () => {
    try {
      await deleteMutation.mutateAsync({ catId: cat.id });
      setDeleteModalOpen(false);
      enqueueSnackbar('냥이 카드를 삭제했어요.');
      handleBack();
    } catch {
      enqueueSnackbar('카드를 삭제하지 못했어요. 다시 시도해 주세요.');
    }
  };

  return (
    <AppLayout>
      <div className={styles.page}>
        <div className={styles.hero({ attribute: cat.attribute })}>
          {cat.artBgUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className={styles.heroBg} src={cat.artBgUrl} alt="" />
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.heroCutout} src={cat.cutoutImageUrl} alt={cat.name} />

          <div className={styles.topBar}>
            <button
              type="button"
              className={styles.circleButton}
              aria-label="뒤로 가기"
              onClick={handleBack}
            >
              <ChevronLeftIcon width={20} height={20} aria-hidden />
            </button>

            {cat.isMine && (
              <button
                type="button"
                className={styles.circleButton}
                aria-label="카드 관리 메뉴"
                onClick={() => setMenuOpen(true)}
              >
                <EllipsisVerticalIcon width={20} height={20} aria-hidden />
              </button>
            )}
          </div>
        </div>

        <div className={styles.body}>
          {cat.isMine && cat.isHiddenByAdmin && (
            <div className={styles.hiddenBanner} role="status">
              <InformationCircleIcon width={18} height={18} aria-hidden />
              <span>운영자가 숨긴 카드예요. 다른 사람에게는 보이지 않아요.</span>
            </div>
          )}

          <div className={styles.badges}>
            {cat.isRare && <span className={styles.badge({ tone: 'rare' })}>💎 레어</span>}
            <span className={styles.badge({ tone: 'attribute' })}>
              {ATTRIBUTE_BADGE[cat.attribute]}
            </span>
            {cat.isFieldVerified && (
              <span className={styles.badge({ tone: 'verified' })}>✅ 현장인증</span>
            )}
            {cat.careCount >= 5 && (
              <span className={styles.badge({ tone: 'popular' })}>🔥 동네 인기냥</span>
            )}
          </div>

          <div className={styles.titleBlock}>
            <h1 className={styles.catName}>{cat.name}</h1>
            <p className={styles.catMeta}>
              NO. {catalogLabel} · Found by {authorLabel}
            </p>
          </div>

          <section className={styles.section}>
            <h2 className={styles.sectionLabel}>🐾 모색</h2>
            <div className={styles.coatCard}>
              <div className={styles.coatText}>
                <strong>{coat ? `${coat.emoji} ${coat.name}` : cat.coatCode}</strong>
                {coat?.description && <span className={styles.coatDesc}>{coat.description}</span>}
              </div>
              <span className={styles.badge({ tone: 'attribute' })}>
                {ATTRIBUTE_PILL[cat.attribute]}
              </span>
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionLabel}>👂 귀컷 여부</h2>
            <p className={styles.valueText}>{EAR_CUT_LABEL[cat.earCut]}</p>
          </section>

          {cat.note && (
            <section className={styles.section}>
              <h2 className={styles.sectionLabel}>💬 특징 &amp; 한 줄 안부</h2>
              <p className={styles.valueText}>{cat.note}</p>
            </section>
          )}

          <section className={styles.section}>
            <h2 className={styles.sectionLabel}>📍 마주친 위치</h2>
            <div className={styles.mapBox}>
              <StaticMap lat={cat.lat} lng={cat.lng} ariaLabel="마주친 위치 지도 미리보기" />
            </div>
            <div className={styles.locationRow}>
              <MapPinIcon width={16} height={16} aria-hidden />
              <span>
                {cat.regionName} 인근 ({createdLabel})
              </span>
            </div>
          </section>
        </div>

        <div className={styles.footerDock}>
          <CareToggle
            catId={cat.id}
            isCared={cat.isCared}
            onUnauthenticated={() => router.push('/login')}
          />
        </div>
      </div>

      <BottomSheet open={menuOpen} onOpenChange={setMenuOpen} title="카드 관리" hideTitle>
        <div className={styles.sheetActions}>
          <button
            type="button"
            className={styles.sheetActionButton({ tone: 'default' })}
            onClick={() => {
              setMenuOpen(false);
              router.push(`/cats/${cat.id}/edit`);
            }}
          >
            수정하기
          </button>
          <button
            type="button"
            className={styles.sheetActionButton({ tone: 'danger' })}
            onClick={() => {
              setMenuOpen(false);
              setDeleteModalOpen(true);
            }}
          >
            삭제하기
          </button>
        </div>
      </BottomSheet>

      <Modal
        open={deleteModalOpen}
        onOpenChange={setDeleteModalOpen}
        title="이 냥이 카드를 삭제할까요?"
        description="지도, 안부 탭을 포함한 모든 곳에서 사라지고 되돌릴 수 없어요."
        cancelText="취소"
        confirmText="삭제하기"
        confirmVariant="danger"
        loading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </AppLayout>
  );
}
