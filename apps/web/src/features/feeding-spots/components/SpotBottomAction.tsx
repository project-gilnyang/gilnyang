'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 상세 아래쪽 버튼 · 상태 칸 (view별)
// 📍 이 파일: apps/web/src/features/feeding-spots/components/SpotBottomAction.tsx
// 🔨 상태: 구현(2026-12-24)
// 📚 근거 — 03 §6.4 · §6.9, Figma ⑥ ~ ⑩-2 · ㉞ (83:2 · 83:29 · 83:56 · 83:106 · 156:230 · 662:720)
// ══════════════════════════════════════════════════════════════
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRightIcon } from '@heroicons/react/24/outline';

import type { GetFeedingSpotsSpotidResponseDto } from '@gilnyang/api/user';
import { toKst } from '@gilnyang/shared';
import { Button } from '@gilnyang/ui';

import { useAcceptorNickname } from '../hooks/useSpotDetail';
import * as styles from './SpotDetailPage.css';

/** 버튼을 누르면 D의 SOS 화면으로 가요. 무엇을 보여 줄지는 서버의 view만 따라요. (03 §6.9) */
export function SpotBottomAction({ spot }: { spot: GetFeedingSpotsSpotidResponseDto }) {
  const router = useRouter();
  const { view, sos } = spot;
  const acceptor = useAcceptorNickname(view === 'OWNER_ACCEPTED' && sos ? sos.id : null);

  if (view === 'OWNER_NO_SOS') {
    return (
      <div className={styles.bottom}>
        <Button
          variant="danger"
          fullWidth
          onClick={() => router.push(`/feeding-spots/${spot.id}/sos/new`)}
        >
          부재 중 급식 SOS 요청하기
        </Button>
      </div>
    );
  }

  // 숨김 · 삭제 · 남의 SOS · SOS 없는 이웃은 아래에 아무것도 없어요.
  if (!sos) return null;
  const href = `/feeding-sos/${sos.id}`;

  if (view === 'OWNER_OPEN' || view === 'OWNER_ACCEPTED') {
    const accepted = view === 'OWNER_ACCEPTED';
    return (
      <div className={styles.bottom}>
        <Link href={href} className={styles.callout[accepted ? 'positive' : 'warning']}>
          <span className={styles.calloutEmoji} aria-hidden="true">
            {accepted ? '🤝' : '🚨'}
          </span>
          <span className={styles.calloutTexts}>
            <strong className={styles.calloutTitle}>
              {accepted ? (acceptor ? `@${acceptor}` : '이웃 수호집사') : '급식 SOS 진행 중'}
            </strong>
            <span className={styles.calloutText}>
              {accepted
                ? '님이 급식 인계를 수락했어요'
                : `${toKst(sos.targetDate).format('MM.DD')} · 수호집사 응답 대기 중`}
            </span>
          </span>
          <ChevronRightIcon className={styles.calloutChevron} aria-hidden="true" />
        </Link>
      </div>
    );
  }

  const button =
    view === 'NEIGHBOR_OPEN'
      ? ({ variant: 'danger', label: '급식 SOS 요청 확인하기' } as const)
      : view === 'NEIGHBOR_MINE_ACCEPTED'
        ? ({ variant: 'neutral', label: '내가 수락한 요청 보기' } as const)
        : view === 'NEIGHBOR_MINE_COMPLETED'
          ? ({ variant: 'secondary', label: '완료한 요청 보기' } as const)
          : null;
  if (!button) return null;

  return (
    <div className={styles.bottom}>
      <Button variant={button.variant} fullWidth onClick={() => router.push(href)}>
        {button.label}
      </Button>
    </div>
  );
}
