// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A5` 점검 설정 화면의 문구 상수
// 📍 이 파일: apps/admin/src/features/maintenance/constants.ts
// 🔨 상태: 구현(2026-12-24) — Figma `A5` `646:811` 문구
// 🔗 협력 및 연결 — hooks/useMaintenanceForm.ts, components/*.tsx
// 📚 근거 — 01 §7.3(`A5`), Figma `646:811`
//
// 점검 화면에 실제로 나가는 제목·기본 문구는 사용자 `㊽-1`과 같아야 해서 @gilnyang/shared에 있어요.
// 여기에는 어드민 화면에만 쓰는 문구를 모아요.
// ══════════════════════════════════════════════════════════════

export const PAGE_TITLE = '서비스 점검';
export const PAGE_DESCRIPTION = '켜고 저장하면 사용자 앱 전체가 점검 화면으로 바뀌어요.';

/** 저장된 설정이 "점검 중"일 때 맨 위에 띄우는 안내예요. */
export const ACTIVE_NOTICE = '지금 사용자 앱에 점검 화면이 보이고 있어요.';

/** 종료가 시작보다 앞설 때 시간 칸 아래에 보여 주는 오류예요(서버 400과 같은 뜻의 문구). */
export const PERIOD_ORDER_ERROR = '종료 시각은 시작 시각보다 늦어야 해요.';

/** 시작·종료 중 한쪽만 입력했을 때의 경고예요(시간 상자는 둘 다 있어야 보여요). */
export const PERIOD_ONE_SIDED_WARNING = '한쪽만 입력하면 점검 화면에 시간이 보이지 않아요.';

export const SAVE_SUCCESS_ON = '점검을 켰어요. 사용자 앱에 바로 적용돼요.';
export const SAVE_SUCCESS_OFF = '점검을 껐어요. 사용자 앱이 정상으로 돌아가요.';
export const SAVE_SUCCESS = '점검 설정을 저장했어요.';
export const SAVE_FALLBACK_ERROR = '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
export const LOAD_ERROR = '점검 설정을 불러오지 못했어요.';
