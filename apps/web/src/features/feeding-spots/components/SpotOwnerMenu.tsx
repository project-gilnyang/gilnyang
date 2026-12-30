'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 내 밥자리 ⋮ 메뉴와 삭제 확인
// 📍 이 파일: apps/web/src/features/feeding-spots/components/SpotOwnerMenu.tsx
// 🔨 상태: 수정 · 삭제 구현(2026-12-28)
// 📚 근거 — 03 §6.8, Figma ⑥-1 ~ ⑥-3 (165:242 · 167:246 · 167:286)
// ══════════════════════════════════════════════════════════════
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { EllipsisVerticalIcon } from '@heroicons/react/24/outline';

import type { GetFeedingSpotsSpotidResponseDto } from '@gilnyang/api/user';
import { BottomSheet, Modal } from '@gilnyang/ui';

import { useSpotDelete } from '../hooks/useSpotDelete';
import * as styles from './SpotOwnerMenu.css';

const DELETE_DESCRIPTION =
  '오늘부터 내 돌봄 목록과 동네 비밀 지도에서 사라져요. 어제까지의 돌봄 기록은 남아요.';
const SOS_NOTICE = ' 진행 중인 SOS 요청은 자동으로 마감돼요.';

/** 화면이 알고 있는 진행 중 SOS 상태. 서버가 지금 상태와 비교해요(다르면 409). */
function expectedSosStatus(view: GetFeedingSpotsSpotidResponseDto['view']) {
  if (view === 'OWNER_OPEN') return 'OPEN';
  if (view === 'OWNER_ACCEPTED') return 'ACCEPTED';
  return 'NONE';
}

export function SpotOwnerMenu({ spot }: { spot: GetFeedingSpotsSpotidResponseDto }) {
  const router = useRouter();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const remove = useSpotDelete({ onStale: () => setConfirmOpen(false) });
  const expected = expectedSosStatus(spot.view);

  return (
    <>
      <button
        type="button"
        className={styles.menuButton}
        onClick={() => setSheetOpen(true)}
        aria-label="밥자리 메뉴 열기"
      >
        <EllipsisVerticalIcon className={styles.menuIcon} aria-hidden="true" />
      </button>
      <BottomSheet open={sheetOpen} onOpenChange={setSheetOpen} title="밥자리 메뉴" hideTitle>
        <button
          type="button"
          className={styles.item}
          onClick={() => {
            setSheetOpen(false);
            router.push(`/feeding-spots/${spot.id}/edit`);
          }}
        >
          수정하기
        </button>
        <button
          type="button"
          className={styles.deleteItem}
          onClick={() => {
            // 시트와 모달은 겹쳐 열지 않아요.
            setSheetOpen(false);
            setConfirmOpen(true);
          }}
        >
          삭제하기
        </button>
      </BottomSheet>
      <Modal
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="이 밥자리를 삭제할까요?"
        description={expected === 'NONE' ? DELETE_DESCRIPTION : DELETE_DESCRIPTION + SOS_NOTICE}
        cancelText="취소"
        confirmText="삭제하기"
        confirmVariant="danger"
        loading={remove.isPending}
        onConfirm={async () => {
          // 실패 처리는 useSpotDelete의 onError가 해요.
          await remove
            .mutateAsync({ spotId: spot.id, params: { expectedSosStatus: expected } })
            .catch(() => undefined);
        }}
      />
    </>
  );
}
