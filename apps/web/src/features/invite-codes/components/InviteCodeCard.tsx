// 담당 E · MY14·MY15 수호집사 초대 코드
import type { MyInviteCodeItemDto } from '@gilnyang/api/user';
import { enqueueSnackbar } from '@gilnyang/ui';
import { canCopy, copyMessage } from '../utils/invite-code-state';
import * as styles from './InviteCodesPage.css';

export function InviteCodeCard({
  item,
  number,
  write,
}: {
  item: MyInviteCodeItemDto;
  number: number;
  write: (code: string) => Promise<void>;
}) {
  const unused = canCopy(item.status);
  async function copy() {
    enqueueSnackbar(await copyMessage(item.code, write));
  }
  return (
    <li className={styles.card}>
      <div className={styles.details}>
        <strong className={unused ? styles.code : styles.usedCode}>{item.code}</strong>
        <span className={unused ? styles.sequence : styles.usedSequence}>{number}번째 코드</span>
      </div>
      {unused ? (
        <button
          type="button"
          className={styles.copy}
          aria-label={`${number}번째 코드 복사`}
          onClick={() => void copy()}
        >
          복사
        </button>
      ) : (
        <span className={styles.used}>사용됨</span>
      )}
    </li>
  );
}
