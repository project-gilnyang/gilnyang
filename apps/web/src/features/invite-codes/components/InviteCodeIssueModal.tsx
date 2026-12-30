// 담당 E · MY14·MY15 수호집사 초대 코드
import { Modal, enqueueSnackbar } from '@gilnyang/ui';
import { inviteError } from '../utils/invite-code-error';

interface Props {
  onIssue: () => Promise<void>;
  onClose: () => void;
}
export function InviteCodeIssueModal({ onIssue, onClose }: Props) {
  return (
    <Modal
      open
      onOpenChange={onClose}
      title="초대 코드를 발급할까요?"
      description="코드는 3개까지만 발급할 수 있고, 발급 후에는 다시 만들 수 없어요."
      cancelText="취소"
      confirmText="발급하기"
      confirmVariant="primary"
      onConfirm={async () => {
        await onIssue();
        onClose();
      }}
      onError={(error) => {
        const failure = inviteError(error);
        if (failure.kind === 'limit') onClose();
        if (failure.kind === 'failure' || failure.kind === 'limit')
          enqueueSnackbar(failure.message);
      }}
    />
  );
}
