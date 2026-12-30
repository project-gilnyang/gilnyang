// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 알림 설정 화면 조합 (`MY11`)
// 📍 이 파일: apps/web/src/features/web-push/components/WebPushPage.tsx
// 🔨 상태: 구현(2026-12-30) — 머리말 + `알림 받기` 스위치 + 거부 안내 시트. 불러오는 중·오류도 여기서 그려요.
// 🔗 협력 및 연결 — hooks/useWebPush.ts, WebPushPage.css.ts. 시트는 E의 `BottomSheet`를 써요.
// 📚 근거 — 정책 01 §6.6, Figma `MY11` 351:603
// ══════════════════════════════════════════════════════════════
'use client';

import { ChevronLeftIcon } from '@heroicons/react/24/outline';

import { BottomSheet, Button, ErrorState, Skeleton } from '@gilnyang/ui';

import { PERMISSION_SHEET, WEB_PUSH_TEXT } from '../constants';
import { useWebPush } from '../hooks/useWebPush';
import * as styles from './WebPushPage.css';

export function WebPushPage() {
  const { me, ready, checked, busy, iosHint, sheetOpen, closeSheet, toggle, goBack } = useWebPush();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button type="button" className={styles.backButton} aria-label="뒤로 가기" onClick={goBack}>
          <ChevronLeftIcon className={styles.backIcon} />
        </button>
        <h1 className={styles.title}>{WEB_PUSH_TEXT.title}</h1>
      </header>

      {me.isError ? (
        <div className={styles.errorWrap}>
          <ErrorState onRetry={() => void me.refetch()} retrying={me.isFetching} />
        </div>
      ) : (
        <div className={styles.body}>
          {ready ? (
            <div className={styles.row}>
              <div className={styles.labels}>
                <p className={styles.label} id="web-push-label">
                  {WEB_PUSH_TEXT.switchLabel}
                </p>
                <p className={styles.description} id="web-push-description">
                  {WEB_PUSH_TEXT.switchDescription}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={checked}
                aria-labelledby="web-push-label"
                aria-describedby="web-push-description"
                className={styles.switchTrack}
                disabled={busy}
                onClick={() => void toggle()}
              >
                <span className={styles.switchKnob} />
              </button>
            </div>
          ) : (
            <div className={styles.skeletonRow} aria-busy="true">
              <div className={styles.skeletonLabels}>
                <Skeleton variant="text" width={72} height={19} />
                <Skeleton variant="text" width={260} height={16} />
              </div>
              <Skeleton width={48} height={28} radius="full" />
            </div>
          )}

          <p className={styles.note}>{WEB_PUSH_TEXT.note}</p>
          {iosHint ? <p className={styles.iosHint}>{WEB_PUSH_TEXT.iosHint}</p> : null}
        </div>
      )}

      <BottomSheet
        open={sheetOpen}
        onOpenChange={closeSheet}
        title={PERMISSION_SHEET.title}
        description={PERMISSION_SHEET.description}
        footer={
          <Button fullWidth onClick={closeSheet}>
            {PERMISSION_SHEET.confirm}
          </Button>
        }
      >
        <p className={styles.hint}>{PERMISSION_SHEET.hint}</p>
      </BottomSheet>
    </div>
  );
}
