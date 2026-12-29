// 담당 E · A7 운영자 초대 코드
import { Modal } from '@gilnyang/ui';
import type { AdminInviteCodeItemDto } from '@gilnyang/api/admin';
import * as styles from './InviteCodeModal.css';

interface Props {
  item: AdminInviteCodeItemDto;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  onError: (error: unknown) => void;
}
export function InviteCodeRevokeModal({ item, onClose, onConfirm, onError }: Props) {
  return (
    <Modal
      open
      onOpenChange={onClose}
      title="이 코드를 폐기할까요?"
      description={item.memo ? `${item.code} · ${item.memo}` : item.code}
      cancelText="취소"
      confirmText="폐기하기"
      confirmVariant="danger"
      onConfirm={onConfirm}
      onError={onError}
      className={styles.revoke}
    >
      <p className={styles.warning}>
        폐기한 코드는 되돌릴 수 없어요. 누군가 입력하면 ‘유효하지 않은 코드예요’로 안내돼요.
      </p>
    </Modal>
  );
}
