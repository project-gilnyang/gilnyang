'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 `A6` 콘텐츠 관리 카드와 숨기기 확인 창
// 📍 이 파일: apps/admin/src/features/contents/components/ContentManageCard.tsx
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — hooks/useContentModeration.ts, E 공통 `Modal`·`Button`
// ══════════════════════════════════════════════════════════════
//
// 노출 → `숨기기`(확인 창 뒤 처리) / 숨김 → `숨김 풀기`(확인 없이 바로) /
// 정지로 숨김 → `사용자 상세로 가기`만 / 삭제됨 → 안내만.
// 냥이 숨기기 확인 창과 삭제됨 안내는 시안이 없어 제안한 문구다(정책 미개정).
import { useState } from 'react';
import { useRouter } from 'next/navigation';

import type { GetAdminContentResponseDto } from '@gilnyang/api/admin';
import { Button, Modal } from '@gilnyang/ui';

import { useContentModeration } from '../hooks/useContentModeration';
import type { ContentType } from '../utils/content-params';
import * as styles from './ContentDetail.css';

const COPY = {
  cats: {
    visible:
      '숨기면 지도 · 안부 탭 · 안부 챙기던 사람의 목록에서 보이지 않아요. 삭제가 아니라서 숨김을 풀 수 있어요.',
    hidden:
      '숨긴 냥이 카드예요. 숨김을 풀면 지도 · 안부 탭 · 안부 챙기던 사람의 목록에 바로 돌아와요.',
    suspended:
      '계정 정지로 숨겨진 카드예요. 여기서는 숨김을 풀 수 없고, 사용자 › 계정 관리에서 정지를 해제하면 함께 다시 보여요.',
    deleted: '작성자가 삭제한 냥이 카드라 할 수 있는 동작이 없어요.',
    modalTitle: '이 냥이 카드를 숨길까요?',
    modalDescription: '숨기면 지도 · 안부 탭 · 안부 챙기던 사람의 목록에서 보이지 않아요.',
  },
  'feeding-spots': {
    visible:
      '숨기면 지도 · 돌봄 탭 · 밥자리 상세에서 보이지 않아요. 진행 중인 SOS는 자동으로 마감돼요. 숨김을 풀 수 있어요.',
    hidden: '숨긴 밥자리예요. 숨김을 풀면 지도 · 돌봄 탭 · 밥자리 상세에 바로 돌아와요.',
    suspended:
      '계정 정지로 숨겨진 밥자리예요. 여기서는 숨김을 풀 수 없고, 사용자 › 계정 관리에서 정지를 해제하면 함께 다시 보여요.',
    deleted: '작성자가 삭제한 밥자리라 할 수 있는 동작이 없어요.',
    modalTitle: '이 밥자리를 숨길까요?',
    modalDescription:
      '숨기면 지도 · 돌봄 탭 · 밥자리 상세에서 보이지 않아요. 진행 중인 SOS는 자동으로 마감되고, 수락한 수호집사가 있으면 취소 알림이 가요.',
  },
} as const;

export function ContentManageCard({
  type,
  content,
}: {
  type: ContentType;
  content: GetAdminContentResponseDto;
}) {
  const copy = COPY[type];
  const { status, id, authorId } = content;

  return (
    <section className={styles.panel}>
      <h2 className={styles.panelTitle}>콘텐츠 관리</h2>
      {status === 'VISIBLE' && <HideAction type={type} id={id} />}
      {status === 'HIDDEN' && <UnhideAction type={type} id={id} />}
      {status === 'SUSPENDED_HIDDEN' && (
        <SuspendedNotice description={copy.suspended} authorId={authorId} />
      )}
      {status === 'DELETED' && <p className={styles.description}>{copy.deleted}</p>}
    </section>
  );
}

function HideAction({ type, id }: { type: ContentType; id: number }) {
  const [open, setOpen] = useState(false);
  const { hide, pending } = useContentModeration(type, id);
  const copy = COPY[type];

  return (
    <>
      <p className={styles.description}>{copy.visible}</p>
      <Button appearance="admin" size="md" variant="danger" fullWidth onClick={() => setOpen(true)}>
        숨기기
      </Button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title={copy.modalTitle}
        description={copy.modalDescription}
        cancelText="취소"
        confirmText="숨기기"
        confirmVariant="danger"
        loading={pending}
        onConfirm={async () => {
          await hide();
          setOpen(false);
        }}
      />
    </>
  );
}

function UnhideAction({ type, id }: { type: ContentType; id: number }) {
  const { unhide, pending } = useContentModeration(type, id);

  return (
    <>
      <p className={styles.description}>{COPY[type].hidden}</p>
      <Button
        appearance="admin"
        size="md"
        variant="neutral"
        fullWidth
        loading={pending}
        onClick={() => void unhide()}
      >
        숨김 풀기
      </Button>
    </>
  );
}

function SuspendedNotice({ description, authorId }: { description: string; authorId: number }) {
  const router = useRouter();
  return (
    <>
      <p className={styles.description}>{description}</p>
      <Button
        appearance="admin"
        size="md"
        variant="secondary"
        fullWidth
        onClick={() => router.push(`/users/${authorId}`)}
      >
        사용자 상세로 가기
      </Button>
    </>
  );
}
