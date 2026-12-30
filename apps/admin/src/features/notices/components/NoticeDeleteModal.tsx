// 담당 E · A4-3. 성공한 경우에만 목록으로 이동한다. 공통 Modal이 요청 중 닫기와 재제출을 막는다.
import { Modal, enqueueSnackbar } from '@gilnyang/ui';
import { noticeErrorMessage } from '../utils/notice-error';

interface NoticeDeleteModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete: () => Promise<void>;
  pending: boolean;
}

export function NoticeDeleteModal({
  open,
  onOpenChange,
  onDelete,
  pending,
}: NoticeDeleteModalProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="이 공지를 삭제할까요?"
      description="삭제하면 모든 사용자의 공지 탭에서 사라지고 되돌릴 수 없어요. 이미 보낸 웹 알림은 회수할 수 없고, 그 알림으로 들어오면 ‘찾을 수 없는 페이지’로 안내돼요."
      cancelText="취소"
      confirmText="삭제하기"
      confirmVariant="danger"
      loading={pending}
      onConfirm={onDelete}
      onError={(error) => enqueueSnackbar(noticeErrorMessage(error, 'delete'))}
    />
  );
}
