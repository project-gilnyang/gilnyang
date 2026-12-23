'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — SOS 상세 화면 (요청자 ⑦-1 · ⑧-2 / 이웃 ⑰ · ⑱ / 수락자 ⑲ · ⑳ / 마감 ㊱ · ㊱-1)
// 📍 이 파일: apps/web/src/features/feeding-sos/components/SosDetailPage.tsx
// 🔨 상태: 구현(2026-12-22) — 보는 사람(viewerRole) · 상태별 화면, 확인 모달 ⑯ · ⑯-1 · ⑲-1 · ⑳-1, ㉑ 안내 모달.
//    요청자가 끝난 SOS를 열면 밥자리 상세 ⑥으로 보내요(정책 04 §6.11). 404는 ㉟(not-found).
// 📚 정책 04 §6.7 ~ §6.11 · Figma 메모 252:373
// ══════════════════════════════════════════════════════════════
import { useEffect } from 'react';
import Image from 'next/image';
import { notFound, useRouter } from 'next/navigation';
import { ChevronLeftIcon, InformationCircleIcon } from '@heroicons/react/24/outline';

import type { SosDetailResponseDto } from '@gilnyang/api/user';
import { StaticMap } from '@gilnyang/map';
import { Button, Modal } from '@gilnyang/ui';

import { extractApiStatus } from '../api-error';
import { useSosActions, useSosDetail } from '../hooks/useFeedingSos';
import { formatSchedule } from '../sos-form';
import * as styles from './SosDetailPage.css';

export interface SosDetailPageProps {
  sosId: number;
}

export function SosDetailPage({ sosId }: SosDetailPageProps) {
  const router = useRouter();
  const { data: sos, error, isPending, refetch } = useSosDetail(sosId);

  // 요청자가 끝난 SOS(완료 · 마감 · 만료)를 열면 밥자리 상세 ⑥으로 (정책 04 §6.11)
  const requesterEnded =
    sos !== undefined &&
    sos.viewerRole === 'REQUESTER' &&
    sos.status !== 'OPEN' &&
    sos.status !== 'ACCEPTED';
  useEffect(() => {
    if (requesterEnded) router.replace(`/feeding-spots/${sos.spot.id}`);
  }, [requesterEnded, router, sos]);

  // 볼 수 없거나 없는 SOS → ㉟
  if (error && extractApiStatus(error) === 404) notFound();

  const goBack = () => router.back();

  if (isPending || requesterEnded) {
    return (
      <div className={styles.page}>
        <DetailHeader title="급식 SOS 요청 상세" onBack={goBack} />
        <p className={styles.centerState} role="status">
          불러오는 중이에요…
        </p>
      </div>
    );
  }

  if (!sos) {
    return (
      <div className={styles.page}>
        <DetailHeader title="급식 SOS 요청 상세" onBack={goBack} />
        <div className={styles.centerState}>
          <p>😿 요청을 불러오지 못했어요.</p>
          <Button variant="secondary" size="md" onClick={() => void refetch()}>
            다시 시도
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SosDetailView
      sos={sos}
      onBack={goBack}
      onClosed={(spotId) => router.replace(`/feeding-spots/${spotId}`)}
    />
  );
}

function DetailHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className={styles.header}>
      <button type="button" className={styles.backButton} aria-label="뒤로 가기" onClick={onBack}>
        <ChevronLeftIcon className={styles.backIcon} aria-hidden />
      </button>
      <h1 className={styles.headerTitle}>{title}</h1>
    </header>
  );
}

/** 상단 배지 (Figma 각 화면의 작은 상태 표시) */
function badgeOf(sos: SosDetailResponseDto): {
  tone: 'critical' | 'positive' | 'neutral';
  label: string;
} {
  if (sos.status === 'CLOSED' || sos.status === 'EXPIRED') {
    return { tone: 'neutral', label: '마감된 요청' };
  }
  if (sos.status === 'COMPLETED') return { tone: 'positive', label: '🎉 급식 완료' };
  if (sos.viewerRole === 'REQUESTER') {
    return sos.status === 'OPEN'
      ? { tone: 'critical', label: '🚨 급식 SOS 진행 중 · 응답 대기' }
      : { tone: 'positive', label: '🤝 수락됨 · 인계 확정' };
  }
  if (sos.status === 'OPEN') return { tone: 'critical', label: '🚨 급식 인계 요청 · 매칭 대기 중' };
  return sos.viewerRole === 'ACCEPTOR'
    ? { tone: 'positive', label: '🤝 내가 수락한 요청 · 인계 확정' }
    : { tone: 'neutral', label: '🤝 이미 수락된 요청' };
}

interface SosDetailViewProps {
  sos: SosDetailResponseDto;
  onBack: () => void;
  onClosed: (spotId: number) => void;
}

function SosDetailView({ sos, onBack, onClosed }: SosDetailViewProps) {
  const actions = useSosActions(sos, { onClosed });
  const isRequester = sos.viewerRole === 'REQUESTER';
  const badge = badgeOf(sos);

  return (
    <div className={styles.page}>
      <DetailHeader
        title={isRequester ? '내 급식 SOS 요청' : '급식 SOS 요청 상세'}
        onBack={onBack}
      />

      <div className={styles.content}>
        <p className={styles.badge({ tone: badge.tone })}>{badge.label}</p>
        <h2 className={styles.title}>
          {isRequester ? '내가 보낸 급식 SOS 요청' : `@${sos.requesterNickname} 님의 급식 SOS 요청`}
        </h2>

        {isRequester && sos.status === 'ACCEPTED' && sos.acceptorNickname !== null && (
          <AcceptorCallout nickname={sos.acceptorNickname} text="님이 급식 인계를 수락했어요" />
        )}

        <SpotCard spot={sos.spot} />

        <div className={styles.infoGroup}>
          <div className={styles.infoRow}>
            <p className={styles.infoLabel}>요청 날짜</p>
            <p className={styles.infoValue}>{formatSchedule(sos.targetDate, sos.timeSlot)}</p>
          </div>
          <div className={styles.memoGroup}>
            <p className={styles.infoLabel}>요청 메모</p>
            <p className={styles.memoBox}>{sos.memo}</p>
          </div>
        </div>

        <div className={styles.bottomSpacer} />
      </div>

      <div className={styles.dock}>
        <div className={styles.dockInner}>
          <BottomArea sos={sos} actions={actions} />
        </div>
      </div>

      {/* ⑯ · ⑯-1 요청자 마감 (중립 확인 버튼) */}
      <Modal
        open={actions.modal === 'close'}
        onOpenChange={(open) => actions.setModal(open ? 'close' : null)}
        title="이 요청을 마감할까요?"
        description={
          sos.status === 'ACCEPTED'
            ? '수락한 수호집사에게 취소 알림이 가요. 이미 발송된 알림은 회수할 수 없어요.'
            : '직접 급식이 가능해졌다면 마감해 주세요. 이미 발송된 알림은 회수할 수 없어요.'
        }
        cancelText="돌아가기"
        confirmText="마감하기"
        confirmVariant="neutral"
        loading={actions.closePending}
        onConfirm={actions.close}
      />

      {/* ⑲-1 인계 포기 (중립) */}
      <Modal
        open={actions.modal === 'giveUp'}
        onOpenChange={(open) => actions.setModal(open ? 'giveUp' : null)}
        title="급식 인계를 포기할까요?"
        description="요청이 다시 열려 다른 수호집사가 수락할 수 있어요. 작성자에게 알림이 가요."
        cancelText="취소"
        confirmText="인계 포기하기"
        confirmVariant="neutral"
        loading={actions.giveUpPending}
        onConfirm={actions.giveUp}
      />

      {/* ⑳-1 완료 취소 (중립) */}
      <Modal
        open={actions.modal === 'cancelComplete'}
        onOpenChange={(open) => actions.setModal(open ? 'cancelComplete' : null)}
        title="급식 완료를 취소할까요?"
        description="인계 확정 상태로 돌아가고, 작성자에게 정정 알림이 가요. 요청일 자정 전까지만 취소할 수 있어요."
        cancelText="돌아가기"
        confirmText="완료 취소하기"
        confirmVariant="neutral"
        loading={actions.cancelCompletePending}
        onConfirm={actions.cancelComplete}
      />

      {/* ㉑ 다른 수호집사가 먼저 수락 (안내만) */}
      <Modal
        open={actions.alreadyAccepted}
        onOpenChange={(open) => {
          if (!open) actions.dismissAlreadyAccepted();
        }}
        title="다른 수호집사님이 먼저 수락했어요"
        description="요청이 인계 확정되어 화면을 최신 상태로 바꿨어요."
        confirmText="확인"
        confirmVariant="neutral"
      />
    </div>
  );
}

function AcceptorCallout({ nickname, text }: { nickname: string; text: string }) {
  return (
    <div className={styles.callout}>
      <span className={styles.calloutEmoji} aria-hidden>
        🤝
      </span>
      <div className={styles.calloutTexts}>
        <p className={styles.calloutName}>@{nickname}</p>
        <p className={styles.calloutText}>{text}</p>
      </div>
    </div>
  );
}

function SpotCard({ spot }: { spot: SosDetailResponseDto['spot'] }) {
  if (spot.state !== 'VISIBLE') {
    // ㊱ · ㊱-1: 이름 대신 상태만
    return (
      <div className={styles.spotCard}>
        <p className={styles.spotName}>
          {spot.state === 'DELETED' ? '삭제된 밥자리' : '볼 수 없는 밥자리'}
        </p>
      </div>
    );
  }

  // 요청자는 상세 주소, 이웃 · 수락자는 구+동만 받아요(정책 03 §6.4).
  const place = spot.address ?? spot.regionName;

  return (
    <div className={styles.spotCard}>
      <div className={styles.spotRow}>
        <div className={styles.spotThumb}>
          {spot.imageUrl && (
            <Image src={spot.imageUrl} alt="" fill unoptimized style={{ objectFit: 'cover' }} />
          )}
        </div>
        <div className={styles.spotTexts}>
          <p className={styles.spotName}>{spot.alias}</p>
          {place && <p className={styles.spotAddress}>{place} 인근</p>}
        </div>
      </div>
      {spot.lat !== null && spot.lng !== null && (
        <StaticMap
          className={styles.spotMap}
          lat={spot.lat}
          lng={spot.lng}
          ariaLabel={`${spot.alias} 위치`}
        />
      )}
    </div>
  );
}

type SosActions = ReturnType<typeof useSosActions>;

/** 아래 고정 영역: 보는 사람 · 상태에 따라 버튼 또는 안내 */
function BottomArea({ sos, actions }: { sos: SosDetailResponseDto; actions: SosActions }) {
  // ㊱ · ㊱-1: 밥자리 삭제 · 운영자 조치로 마감
  if (sos.status === 'CLOSED' && sos.closeReason !== 'OWNER_CLOSED') {
    return (
      <p className={styles.infoBar}>
        <InformationCircleIcon className={styles.infoIcon} aria-hidden />
        {sos.closeReason === 'SPOT_DELETED'
          ? '밥자리가 삭제되어 마감된 요청이에요.'
          : '밥자리를 더 이상 볼 수 없어 마감된 요청이에요.'}
      </p>
    );
  }

  // ⑦-1 · ⑧-2 요청자
  if (sos.viewerRole === 'REQUESTER') {
    return (
      <>
        <p className={styles.dockNote}>
          {sos.status === 'ACCEPTED'
            ? '마감하면 수락한 수호집사에게 취소 알림이 가요.'
            : '이미 발송된 알림은 회수할 수 없어요.'}
        </p>
        <Button variant="secondary" size="lg" fullWidth onClick={() => actions.setModal('close')}>
          급식 SOS 마감하기
        </Button>
      </>
    );
  }

  // ⑲ 수락자 · 진행 중
  if (sos.viewerRole === 'ACCEPTOR' && sos.status === 'ACCEPTED') {
    return (
      <>
        <Button
          variant="positive"
          size="lg"
          fullWidth
          disabled={actions.isPending}
          loading={actions.completePending}
          loadingText="알리는 중…"
          onClick={actions.complete}
        >
          급식 완료 알리기
        </Button>
        <button
          type="button"
          className={styles.textButton}
          disabled={actions.isPending}
          onClick={() => actions.setModal('giveUp')}
        >
          급식 인계 포기하기
        </button>
      </>
    );
  }

  // ⑳ 수락자 · 완료
  if (sos.viewerRole === 'ACCEPTOR' && sos.status === 'COMPLETED') {
    return (
      <>
        <p className={styles.doneBanner}>🎉 급식 완료를 알렸어요</p>
        <button
          type="button"
          className={styles.textButton}
          disabled={actions.isPending}
          onClick={() => actions.setModal('cancelComplete')}
        >
          완료 취소하기
        </button>
      </>
    );
  }

  // ⑰ 이웃 · 수락 가능
  if (sos.status === 'OPEN') {
    return (
      <Button
        variant="primary"
        size="lg"
        fullWidth
        loading={actions.acceptPending}
        loadingText="수락하는 중…"
        onClick={actions.accept}
      >
        급식 인계 수락하기
      </Button>
    );
  }

  // ⑱ 이웃 · 남이 이미 수락
  if (sos.status === 'ACCEPTED' && sos.acceptorNickname !== null) {
    return (
      <AcceptorCallout
        nickname={sos.acceptorNickname}
        text="님이 이미 급식 인계를 수락한 건이에요."
      />
    );
  }

  return null;
}
