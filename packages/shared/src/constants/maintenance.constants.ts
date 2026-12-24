// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 점검 화면 고정 문구 (사용자 `㊽-1`과 어드민 `A5` 미리보기가 같은 문구를 쓰려고 shared에 둠)
// 📍 이 파일: packages/shared/src/constants/maintenance.constants.ts
// 🔨 상태: 작성(2026-12-24). web `features/maintenance/constants.ts`에서 가져와 다시 내보내요(import 경로는 그대로).
// 📚 근거 — 01 §6.8(`㊽-1`: 제목 고정, 본문을 비우면 기본 문구), Figma `㊽-1` `620:674`, 어드민 `A5` `646:811`
// ══════════════════════════════════════════════════════════════

/** 점검 화면 이모지예요. */
export const MAINTENANCE_EMOJI = '🛠️';

/** 제목은 관리자가 바꾸지 못해요(01 §6.8 "제목 고정"). */
export const MAINTENANCE_TITLE = '지금은 점검 중이에요';

/** 어드민이 안내 문구를 비워 두면 보여 주는 기본 문구예요. 줄바꿈(`\n`)은 화면에서 그대로 나눠 보여 줘요. */
export const MAINTENANCE_DEFAULT_MESSAGE =
  '더 안정적인 서비스를 위해 점검하고 있어요.\n잠시 후 다시 이용해 주세요.';

/** 점검 시간 상자의 작은 제목이에요. */
export const MAINTENANCE_TIME_LABEL = '점검 시간';
