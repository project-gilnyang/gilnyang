'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 활동 동네 목록 화면
// 📍 이 파일: apps/web/src/features/neighborhoods/components/NeighborhoodsPage.tsx
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — hooks/useNeighborhoods.ts, NeighborhoodsPage.css.ts
// 📚 근거 — 03 §6.11, Figma MY7 `351:532` · MY8 `351:545` · MY8-1 `356:650`.
//    잠긴 동네의 `D-3` 버튼은 2026-12-28 사용자 결정(정책 미개정).
// ══════════════════════════════════════════════════════════════
import { useRouter } from 'next/navigation';

import { enqueueSnackbar, ErrorState, Skeleton } from '@gilnyang/ui';

import {
  daysUntilUnlock,
  lockedMessage,
  NEIGHBORHOODS_PATH,
  useMyNeighborhoods,
} from '../hooks/useNeighborhoods';
import { dongName } from '../region-text';
import { NeighborhoodHeader } from './NeighborhoodHeader';
import * as styles from './NeighborhoodsPage.css';

export function NeighborhoodsPage() {
  const router = useRouter();
  const { neighborhoods, isError, isRetrying, retry } = useMyNeighborhoods();
  const open = (slot: number) => router.push(`${NEIGHBORHOODS_PATH}/${slot}`);

  const renderCards = () => {
    if (isError) return <ErrorState onRetry={retry} retrying={isRetrying} />;

    return (
      <ul className={styles.cards} aria-busy={!neighborhoods}>
        {[1, 2].map((slot) => {
          if (!neighborhoods) {
            return (
              <li key={slot}>
                <Skeleton className={styles.skeleton} />
              </li>
            );
          }
          const item = neighborhoods.find((neighborhood) => neighborhood.slot === slot);
          const days = item ? daysUntilUnlock(item.lockedUntil) : 0;
          return (
            <li key={slot} className={styles.card}>
              <div className={styles.cardTexts}>
                <span className={styles.slotName}>활동 동네 {slot}</span>
                {item ? (
                  <span className={styles.regionName}>📍 {dongName(item.regionName)}</span>
                ) : (
                  <span className={styles.emptyName}>아직 설정하지 않았어요</span>
                )}
              </div>
              {!item && (
                <button type="button" className={styles.addButton} onClick={() => open(slot)}>
                  추가하기
                </button>
              )}
              {item && days === 0 && (
                <button type="button" className={styles.changeButton} onClick={() => open(slot)}>
                  바꾸기
                </button>
              )}
              {item && days > 0 && (
                <button
                  type="button"
                  className={styles.lockedButton}
                  aria-label={`활동 동네 ${slot} 바꾸기, ${days}일 뒤에 가능`}
                  onClick={() => enqueueSnackbar(lockedMessage(days))}
                >
                  D-{days}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div className={styles.page}>
      <NeighborhoodHeader
        title="활동 동네"
        onBack={() => (window.history.length > 1 ? router.back() : router.replace('/me'))}
      />
      <div className={styles.body}>
        <p className={styles.description}>수호집사는 활동 동네를 최대 2곳까지 정할 수 있어요.</p>
        {renderCards()}
        <p className={styles.description}>
          동네는 한 곳당 14일에 한 번 바꿀 수 있어요.
          <br />
          진행 중인 급식 SOS와 내가 등록한 밥자리는 그대로 남아요.
        </p>
      </div>
    </div>
  );
}
