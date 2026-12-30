// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 훅
// 📍 이 파일: apps/web/src/features/map/hooks/useDragAwareClick.ts
// 🔨 상태: 구현. 끌고 놓을 때 나는 click을 누르기와 구분한다.
// 🔗 협력 및 연결 — components/CatListSheet.tsx, components/EmptyCatSheet.tsx.
// 📚 근거 — vaul 하단 시트의 손잡이 · 목록 줄 누르기.

import { useRef } from 'react';

export function useDragAwareClick() {
  // 💡 손잡이 · 줄을 끌고 놓으면 click도 나므로, 움직였으면 누르기로 보지 않는다.
  const pressedYRef = useRef<number | null>(null);

  const rememberPress = (event: React.PointerEvent) => {
    pressedYRef.current = event.clientY;
  };

  // 키보드로 누르면 detail이 0이라 끌기로 보지 않는다.
  const wasDragged = (event: React.MouseEvent) => {
    const moved = pressedYRef.current !== null && Math.abs(event.clientY - pressedYRef.current) > 5;
    pressedYRef.current = null;
    return event.detail !== 0 && moved;
  };

  return { rememberPress, wasDragged };
}
