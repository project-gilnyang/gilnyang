import { noticeParts } from '../utils/notice-links';
import * as styles from './NoticeDetailPage.css';

export function NoticeContent({ content }: { content: string }) {
  return (
    <p className={styles.body}>
      {noticeParts(content).map(({ value, link, offset }) =>
        link ? (
          <a
            key={offset}
            className={styles.link}
            href={value}
            target="_blank"
            rel="noopener noreferrer"
          >
            {value}
          </a>
        ) : (
          value
        ),
      )}
    </p>
  );
}
