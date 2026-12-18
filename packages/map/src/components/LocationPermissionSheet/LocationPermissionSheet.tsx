'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 위치 권한 안내 시트 ㊿ (정책 03 §6, 표 §4.3)
// 📍 이 파일: packages/map/src/components/LocationPermissionSheet/LocationPermissionSheet.tsx
// 🔨 상태: 초안. Figma ㊿ 기준(제목·본문·힌트·`확인` 버튼 하나).
// 🔗 쓰는 곳: 홈 `내 위치` 버튼(권한 거부 상태), LocationPicker의 onPermissionDenied.
//
// 위치 권한이 거부돼 있을 때 "브라우저 설정에서 허용해 주세요"를 안내하는 시트다.
// 모양(핸들·딤·닫기 동작)은 E의 BottomSheet가 맡고, 여기서는 문구와 버튼만 채운다.
//
// 💡 열고 닫는 상태는 부모가 가진다(controlled). 권한이 거부되면 부모가 open을 true로 바꾼다.
// 💡 이미 거부된 권한은 웹이 코드로 다시 요청할 수 없어서, 설정으로 보내는 버튼은 없다.
// ⚠️ Modal 위에 겹쳐 열지 않는다(BottomSheet 규칙).
import { BottomSheet, Button } from '@gilnyang/ui';

import * as styles from './LocationPermissionSheet.css';

export interface LocationPermissionSheetProps {
  open: boolean;
  /** 확인 버튼, 딤 터치, Escape, 아래로 끌기로 닫힐 때 불린다. */
  onClose: () => void;
}

export function LocationPermissionSheet({ open, onClose }: LocationPermissionSheetProps) {
  return (
    <BottomSheet
      open={open}
      onOpenChange={onClose}
      title="위치 권한이 꺼져 있어요"
      description="브라우저 설정에서 이 사이트의 위치를 허용하면 내 주변 냥이를 바로 볼 수 있어요."
      footer={
        <Button fullWidth onClick={onClose}>
          확인
        </Button>
      }
    >
      <p className={styles.hint}>허용하지 않아도 지도를 움직여서 직접 찾을 수 있어요.</p>
    </BottomSheet>
  );
}
