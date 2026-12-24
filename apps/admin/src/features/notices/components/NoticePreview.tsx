// 담당 E · A4-1, A4-2. 입력값만으로 그려 사용자 상세 조회에 따른 읽음 기록을 만들지 않는다.
import { ChevronLeftIcon } from '@heroicons/react/24/outline';

import { nowKst, toKst } from '@gilnyang/shared';
import * as styles from './NoticeContent.css';

interface NoticePreviewProps {
  title: string;
  content: string;
  createdAt?: string;
}

export function NoticePreview({ title, content, createdAt }: NoticePreviewProps) {
  const date = createdAt ? toKst(createdAt) : nowKst();

  return (
    <aside className={styles.preview}>
      <h2 className={styles.previewHeading}>미리보기 · 공지 상세</h2>
      <div className={styles.phone}>
        <div className={styles.phoneBar}>
          <ChevronLeftIcon className={styles.backIcon} aria-hidden="true" />
          공지
        </div>
        <div
          className={styles.phoneContent}
          tabIndex={0}
          role="region"
          aria-label="미리보기 · 공지 상세"
        >
          <h3 className={styles.phoneTitle}>{title}</h3>
          <time className={styles.phoneDate} dateTime={date.format('YYYY-MM-DD')}>
            {date.format('YYYY.MM.DD')}
          </time>
          <p className={styles.phoneBody}>{content}</p>
        </div>
      </div>
    </aside>
  );
}
