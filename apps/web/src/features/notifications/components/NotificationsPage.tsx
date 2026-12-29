// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 알림함 화면 틀 (`MY9`·`MY10`)
// 📍 이 파일: apps/web/src/features/notifications/components/NotificationsPage.tsx
// 🔨 상태: 구현(2026-12-30) — 머리말 + `활동`·`공지` 탭. 활동 탭 목록은 A, 공지 탭 목록은 E의 `NoticeList`예요.
// 🔗 협력 및 연결 — hooks/useNotifications.ts, ActivityNotificationList.tsx, `@/features/notices`(E)
// 📚 근거 — 정책 01 §6.5(페이지 틀·탭 전환·활동 탭은 A, 공지 탭은 E), E 요청(공지 탭이 선택됐을 때만 `NoticeList`를 Props 없이 렌더)
// ══════════════════════════════════════════════════════════════
'use client';

import { useRouter } from 'next/navigation';
import { ChevronLeftIcon } from '@heroicons/react/24/outline';

import { NoticeList } from '@/features/notices';

import { MY_HOME_HREF, NOTIFICATIONS_TITLE, TAB_LABEL, type NotificationTab } from '../constants';
import { useNotificationTab, useUnreadCounts } from '../hooks/useNotifications';
import { ActivityNotificationList } from './ActivityNotificationList';
import * as styles from './NotificationsPage.css';

const TABS: NotificationTab[] = ['activity', 'notice'];

export function NotificationsPage() {
  const router = useRouter();
  const { tab, selectTab } = useNotificationTab();
  const counts = useUnreadCounts().data;
  const hasUnread: Record<NotificationTab, boolean> = {
    activity: (counts?.activityCount ?? 0) > 0,
    notice: (counts?.noticeCount ?? 0) > 0,
  };

  // 이전 화면 기록이 없으면(주소로 바로 들어온 경우) MY 홈으로 가요.
  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.replace(MY_HOME_HREF);
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button type="button" className={styles.backButton} aria-label="뒤로 가기" onClick={goBack}>
          <ChevronLeftIcon className={styles.backIcon} />
        </button>
        <h1 className={styles.title}>{NOTIFICATIONS_TITLE}</h1>
      </header>

      <div className={styles.tabs} role="tablist">
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`notifications-tab-${id}`}
            aria-selected={tab === id}
            aria-controls="notifications-panel"
            className={styles.tab}
            onClick={() => selectTab(id)}
          >
            <span className={styles.tabLabel}>
              {TAB_LABEL[id]}
              {hasUnread[id] && (
                <span role="img" aria-label="읽지 않은 알림 있음" className={styles.tabDot} />
              )}
            </span>
          </button>
        ))}
        <span
          aria-hidden
          className={`${styles.tabIndicator} ${tab === TABS[1] ? styles.tabIndicatorSecond : ''}`}
        />
      </div>

      <div id="notifications-panel" role="tabpanel" aria-labelledby={`notifications-tab-${tab}`}>
        {tab === 'notice' ? <NoticeList /> : <ActivityNotificationList />}
      </div>
    </div>
  );
}
