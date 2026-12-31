'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — SOS 상세 화면 (요청자 ⑦-1 · ⑧-2 / 이웃 ⑰ · ⑱ / 수락자 ⑲ · ⑳ / 마감 ㊱ · ㊱-1)
// 📍 이 파일: apps/web/src/features/feeding-sos/components/SosDetailPage.tsx
// 🔨 상태: 구현(2026-12-22) — 보는 사람(viewerRole) · 상태별 화면, 확인 모달 ⑯ · ⑯-1 · ⑲-1 · ⑳-1, ㉑ 안내 모달. 로딩은 공용 Skeleton(㊻ 패턴) · 밥자리 사진은 SafeImage · 오류는 Figma ㊽ 문구(2026-12-23). 확인 모달 로딩 문구 `처리 중...`(2026-12-28, 시안 담당 확인). 동작 중 SOS_ENDED면 보던 화면을 ㉑-1 마감 모양으로(2026-12-28 사용자 결정).
//    요청자가 끝난 SOS를 열면 밥자리 상세 ⑥으로 보내요(정책 04 §6.11). 404는 ㉟(not-found).
//    `<`는 기록이 없으면(푸시로 새 창 · 주소 직접 입력) 밥자리 상세, 밥자리를 볼 수 없거나 모르면 홈으로(2026-12-31, 다른 화면과 같은 방식).
// 📚 정책 04 §6.7 ~ §6.11 · Figma 메모 252:373
// ══════════════════════════════════════════════════════════════
import { useEffect } from 'react';
import Image from 'next/image';
import { notFound, useRouter } from 'next/navigation';
import { ChevronLeftIcon, InformationCircleIcon } from '@heroicons/react/24/outline';

import type { SosDetailResponseDto } from '@gilnyang/api/user';
import { StaticMap } from '@gilnyang/map';
import { ERROR_DEFINITIONS } from '@gilnyang/shared';
import { Button, Modal, SafeImage, Skeleton } from '@gilnyang/ui';

import { extractApiStatus } from '../api-error';
import { useSosActions, useSosDetail } from '../hooks/useFeedingSos';
import { formatSchedule } from '../sos-form';
import * as styles from './SosDetailPage.css';

/** 확인 모달 확정 버튼의 로딩 중 문구. 스피너가 붙어도 한 줄에 들어가게 짧게 둬요(2026-12-28, 시안 담당 확인). */
const CONFIRM_LOADING_TEXT = '처리 중...';

export interface SosDetailPageProps {
  sosId: number;
}

export function SosDetailPage({ sosId }: SosDetailPageProps) {
  const router = useRouter();
  const { data: sos, error, isPending, isFetching, refetch } = useSosDetail(sosId);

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

  // 다른 화면과 같은 방식: 기록이 있으면 뒤로, 없으면(푸시로 새 창 · 주소 직접 입력) 대체 화면으로 바꿔요.
  // 숨김 · 삭제된 밥자리는 상세가 ㉟라 홈으로 보내요.
  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.replace(sos?.spot.state === 'VISIBLE' ? `/feeding-spots/${sos.spot.id}` : '/');
  };

  if (isPending || requesterEnded) {
    return (
      <div className={styles.page}>
        <DetailHeader title="급식 SOS 요청 상세" onBack={goBack} />
        <SosDetailSkeleton />
      </div>
    );
  }

  if (!sos) {
    return (
      <div className={styles.page}>
        <DetailHeader title="급식 SOS 요청 상세" onBack={goBack} />
        {/* 불러오기 실패 ㊽ (Figma 282:566 · ㊲-3과 같은 문구, 공통 정책 메모 282:1001) */}
        <div className={styles.errorState} role="alert">
          <span className={styles.errorIcon} aria-hidden>
            😿
          </span>
          <p className={styles.errorTitle}>불러오지 못했어요</p>
          <p className={styles.errorText}>
            네트워크 상태를 확인하고
            <br />
            다시 시도해 주세요.
          </p>
          <Button loading={isFetching} onClick={() => void refetch()}>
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

/**
 * 상세 로딩 (공통 ㊻ 패턴: 화면 자리를 회색 스켈레톤으로, Figma 정책 메모 282:1001).
 * SOS 상세 전용 시안은 없어 실제 화면 순서(배지 · 제목 · 밥자리 카드 · 날짜 · 메모)대로 자리를 잡아요.
 */
function SosDetailSkeleton() {
  return (
    <div className={styles.content}>
      <Skeleton width={180} height={28} radius="full" />
      <Skeleton width={220} height={24} radius="r1_5" />
      <div className={styles.spotCard}>
        <div className={styles.spotRow}>
          <Skeleton width={48} height={48} radius="r2_5" />
          <div className={styles.skeletonTexts}>
            <Skeleton width={140} height={18} radius="r1_5" />
            <Skeleton width={180} height={14} radius="r1_5" />
          </div>
        </div>
        <Skeleton height={110} radius="r2_5" />
      </div>
      <div className={styles.infoGroup}>
        <Skeleton width={160} height={16} radius="r1_5" />
        <Skeleton height={64} radius="r3" />
      </div>
      <span className={styles.visuallyHidden} role="status">
        불러오는 중이에요
      </span>
    </div>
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

/** 동작 중 SOS_ENDED를 받았을 때의 배지 (㉑-1과 같은 모양) */
const ENDED_BADGE = { tone: 'neutral', label: '마감된 요청' } as const;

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
  // ㉑-1: 동작 중 마감을 확인했으면 배지도 마감으로 (useSosActions의 ended)
  const badge = actions.ended ? ENDED_BADGE : badgeOf(sos);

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
        loadingText={CONFIRM_LOADING_TEXT}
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
        loadingText={CONFIRM_LOADING_TEXT}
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
        loadingText={CONFIRM_LOADING_TEXT}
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
          {/* 사진이 없거나 못 불러오면(5분 서명 URL 만료 포함) 회색 + 🐱 (정책 00 §4.3, E SafeImage) */}
          <SafeImage
            src={spot.imageUrl}
            alt=""
            renderImage={(image) => <Image {...image} fill sizes="48px" unoptimized />}
          />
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
  // ㉑-1: 동작 중 작성자 마감 · 만료 · 자정 지남을 확인함 → 버튼 대신 안내 줄 (정책 04 §6.8)
  if (actions.ended) {
    return (
      <p className={styles.infoBar}>
        <InformationCircleIcon className={styles.infoIcon} aria-hidden />
        {ERROR_DEFINITIONS.SOS_ENDED.message}
      </p>
    );
  }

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
