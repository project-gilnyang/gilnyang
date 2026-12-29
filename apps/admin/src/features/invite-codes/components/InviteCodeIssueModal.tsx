// 담당 E · A7 운영자 초대 코드
import { useState } from 'react';
import { countGraphemes, TEXT_LENGTH } from '@gilnyang/shared';
import { Modal, useCharLimit } from '@gilnyang/ui';
import type { PostAdminInviteCodesBatchDto } from '@gilnyang/api/admin';
import { issueBody, stepCount } from '../utils/invite-code-status';
import * as styles from './InviteCodeModal.css';

interface Props {
  onClose: () => void;
  onIssue: (data: PostAdminInviteCodesBatchDto) => Promise<void>;
  onError: (error: unknown) => void;
}

export function InviteCodeIssueModal({ onClose, onIssue, onError }: Props) {
  const [count, setCount] = useState(1);
  const [memo, setMemo] = useState('');
  const [pending, setPending] = useState(false);
  const limit = useCharLimit({
    value: memo,
    onChange: setMemo,
    max: TEXT_LENGTH.inviteCodeMemo.max,
  });
  async function submit() {
    setPending(true);
    try {
      await onIssue(issueBody(count, memo));
    } finally {
      setPending(false);
    }
  }
  return (
    <Modal
      open
      onOpenChange={onClose}
      title="초대 코드 발급"
      description="운영자 코드는 만료일이 없고 1회만 쓸 수 있어요."
      cancelText="취소"
      confirmText="발급하기"
      confirmVariant="primary"
      loading={pending}
      confirmDisabled={countGraphemes(memo) > limit.max}
      onConfirm={submit}
      onError={onError}
    >
      <div role="group" aria-labelledby="invite-count" className={styles.field}>
        <span id="invite-count">개수 (1~10)</span>
        <div className={styles.stepper}>
          <button
            type="button"
            className={styles.step}
            aria-label="개수 줄이기"
            disabled={pending || count === 1}
            onClick={() => setCount((n) => stepCount(n, -1))}
          >
            −
          </button>
          <output>{count}</output>
          <button
            type="button"
            className={styles.step}
            aria-label="개수 늘리기"
            disabled={pending || count === 10}
            onClick={() => setCount((n) => stepCount(n, 1))}
          >
            +
          </button>
        </div>
      </div>
      <label className={styles.field}>
        발급 대상 메모 (선택)
        <span className={styles.memo}>
          <input
            {...limit.inputProps}
            className={styles.input}
            disabled={pending}
            aria-describedby="invite-memo-count"
          />
          <span id="invite-memo-count" className={styles.counter}>
            {limit.count}/{limit.max}
          </span>
        </span>
      </label>
    </Modal>
  );
}
