// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 점검 화면 상수
// 📍 이 파일: apps/web/src/features/maintenance/constants.ts
// 🔨 상태: 구현(2026-12-23) — Figma `㊽-1` `620:674` 문구
// 🔗 협력 및 연결 — hooks/useMaintenance.ts, components/MaintenancePage.tsx
// 📚 근거 — 01 §6.8(제목 고정, 안내 문구는 비우면 기본 문구)
// ══════════════════════════════════════════════════════════════

/** 점검이 끝났거나 점검 중이 아닐 때 돌아갈 곳이에요. */
export const HOME_PATH = '/';

export const MAINTENANCE_EMOJI = '🛠️';

/** 제목은 관리자가 바꾸지 못해요(01 §6.8 "제목 고정"). */
export const MAINTENANCE_TITLE = '지금은 점검 중이에요';

/** 어드민이 안내 문구를 비워 두면 보여 주는 기본 문구예요. 줄바꿈(`\n`)은 화면에서 그대로 나눠 보여 줘요. */
export const MAINTENANCE_DEFAULT_MESSAGE =
  '더 안정적인 서비스를 위해 점검하고 있어요.\n잠시 후 다시 이용해 주세요.';

export const MAINTENANCE_TIME_LABEL = '점검 시간';
