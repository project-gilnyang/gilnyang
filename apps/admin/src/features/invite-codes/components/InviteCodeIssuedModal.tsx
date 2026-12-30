// 담당 E · A7 운영자 초대 코드
import { Modal } from '@gilnyang/ui';
export function InviteCodeIssuedModal({ count, onClose }: { count: number; onClose: () => void }) {
  return (
    <Modal open onOpenChange={onClose} title={`코드 ${count}개를 발급했어요`} confirmText="확인" />
  );
}
