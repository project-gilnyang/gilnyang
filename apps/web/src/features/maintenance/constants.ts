// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 점검 화면 상수
// 📍 이 파일: apps/web/src/features/maintenance/constants.ts
// 🔨 상태: 구현(2026-12-23) — Figma `㊽-1` `620:674` 문구
// 🔗 협력 및 연결 — hooks/useMaintenance.ts, components/MaintenancePage.tsx
// 📚 근거 — 01 §6.8(제목 고정, 안내 문구는 비우면 기본 문구)
// ══════════════════════════════════════════════════════════════

/** 점검이 끝났거나 점검 중이 아닐 때 돌아갈 곳이에요. */
export const HOME_PATH = '/';

// 제목·기본 문구·이모지·시간 상자 제목은 어드민 `A5` 미리보기와 같은 문구를 쓰려고 shared로 옮겼어요(2026-12-24).
// 이 파일에서 다시 내보내서 기존 import 경로는 그대로예요.
export {
  MAINTENANCE_DEFAULT_MESSAGE,
  MAINTENANCE_EMOJI,
  MAINTENANCE_TIME_LABEL,
  MAINTENANCE_TITLE,
} from '@gilnyang/shared';
