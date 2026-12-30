// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 활동 알림 한 줄 (`MY9`)
// 📍 이 파일: apps/web/src/features/notifications/components/NotificationRow.tsx
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — ActivityNotificationList.tsx가 그려요. 표시 규칙은 notification-display.ts.
// 📚 근거 — 정책 01 §6.5, Figma `MY9` 351:561
// ══════════════════════════════════════════════════════════════
'use client';

import type { NotificationItemDto } from '@gilnyang/api/user';

import { NOTIFICATION_STYLE, formatRelativeTime, splitTitle } from '../notification-display';
import * as styles from './NotificationsPage.css';

interface Props {
  item: NotificationItemDto;
  disabled?: boolean;
  onOpen: (item: NotificationItemDto) => void;
}

export function NotificationRow({ item, disabled, onOpen }: Props) {
  const { tone, emoji: fallback } = NOTIFICATION_STYLE[item.type];
  const { emoji, text } = splitTitle(item.title, fallback);
  const iconTone = item.isRead ? 'read' : tone;

  return (
    <li>
      <button type="button" className={styles.row} disabled={disabled} onClick={() => onOpen(item)}>
        <span className={`${styles.iconBase} ${styles.icon[iconTone]}`} aria-hidden>
          {emoji}
        </span>
        <span className={styles.text}>
          {item.isRead ? <span>{text}</span> : <strong>{text}</strong>}
          <span className={styles.sub}>
            {item.targetName}
            {' · '}
            <time dateTime={item.createdAt}>{formatRelativeTime(item.createdAt)}</time>
          </span>
        </span>
        {!item.isRead && <span role="img" aria-label="읽지 않음" className={styles.dot} />}
      </button>
    </li>
  );
}
