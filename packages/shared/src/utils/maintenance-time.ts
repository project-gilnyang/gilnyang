// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 점검 시간 표시 문구 (사용자 `㊽-1`과 어드민 `A5` 미리보기가 같은 규칙을 쓰려고 shared에 둠)
// 📍 이 파일: packages/shared/src/utils/maintenance-time.ts
// 🔨 상태: 작성(2026-12-23). 테스트: maintenance-time.test.ts (Vitest).
// 🔗 협력 및 연결 — date.ts(toKst), apps/web features/maintenance(useMaintenance)
// 📚 근거 — 01 §6.8(시간 상자는 시작 · 종료가 **둘 다** 있을 때만), 01 A5 미리보기("사용자 ㊽-1과 같은 규칙"), Figma `㊽-1` `620:674`
//
// 서버는 점검 시각을 KST 오프셋이 붙은 ISO 문자열(`2026-12-03T02:00:00+09:00`)로 내려줘요.
// 브라우저 시간대와 상관없이 한국 시간으로 계산하려고 toKst를 거쳐요.
//
//   같은 날:  12월 3일 (목) 02:00 ~ 05:00
//   날짜가 다름: 12월 3일 (목) 22:00 ~ 12월 4일 (금) 02:00   ← Figma에는 없는 경우라 제가 정함(미확인)
import { toKst } from './date.js';

/** `12월 3일 (목) 02:00` 모양 */
const DATE_TIME_FORMAT = 'M월 D일 (dd) HH:mm';
const TIME_FORMAT = 'HH:mm';

/**
 * 점검 시간 상자에 보여 줄 문구를 만든다.
 * 시작 · 종료 중 하나라도 없거나 날짜로 읽을 수 없으면 `null`(상자를 보여 주지 않는다).
 */
export function formatMaintenancePeriod(
  startAt: string | null | undefined,
  endAt: string | null | undefined,
): string | null {
  if (!startAt || !endAt) return null;

  //한국 시간으로 바꿔줌
  const start = toKst(startAt);
  const end = toKst(endAt);
  if (!start.isValid() || !end.isValid()) return null;

  const isSameDay = start.format('YYYY-MM-DD') === end.format('YYYY-MM-DD');
  return isSameDay
    ? `${start.format(DATE_TIME_FORMAT)} ~ ${end.format(TIME_FORMAT)}`
    : `${start.format(DATE_TIME_FORMAT)} ~ ${end.format(DATE_TIME_FORMAT)}`;
}

// ──────────────────────────────────────────────────────────────
// 어드민 A5 입력칸(`<input type="datetime-local">`) ↔ 서버 ISO 문자열 변환 (2026-12-24 추가)
//
// datetime-local 입력칸은 시간대 없이 `2026-12-03T02:00` 모양의 값만 다뤄요.
// 서버(`PUT /maintenance`)는 시간대가 붙은 ISO 문자열(`2026-12-03T02:00:00+09:00`)만 받아요.
// 브라우저 기기의 시간대와 상관없이 "입력칸의 값은 항상 한국 시간"으로 보려고 여기서 직접 바꿔요.
// 한국은 서머타임이 없어서 `+09:00`을 고정으로 붙여도 안전해요.
// ──────────────────────────────────────────────────────────────

const INPUT_VALUE_FORMAT = 'YYYY-MM-DDTHH:mm';
const INPUT_VALUE_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;

/** 서버가 내려준 ISO 문자열을 입력칸 값(`2026-12-03T02:00`, 한국 시간)으로 바꾼다. 없거나 읽을 수 없으면 빈 문자열. */
export function isoToKstInputValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const time = toKst(iso);
  return time.isValid() ? time.format(INPUT_VALUE_FORMAT) : '';
}

/**
 * 입력칸 값(한국 시간)을 서버로 보낼 ISO 문자열(`2026-12-03T02:00:00+09:00`)로 바꾼다.
 * 비었거나 형식이 맞지 않거나 없는 날짜(2월 30일 등)면 `null`(= 시각 없음).
 */
export function kstInputValueToIso(value: string): string | null {
  const trimmed = value.trim();
  if (!INPUT_VALUE_PATTERN.test(trimmed)) return null;
  const withSeconds = trimmed.length === INPUT_VALUE_FORMAT.length ? `${trimmed}:00` : trimmed;
  const iso = `${withSeconds}+09:00`;
  const time = toKst(iso);
  // 2월 30일 같은 값은 dayjs가 다음 달로 넘겨 버려서, 되돌려 봤을 때 같은 날짜인지 한 번 더 확인해요.
  return time.isValid() && time.format(INPUT_VALUE_FORMAT) === withSeconds.slice(0, 16)
    ? iso
    : null;
}
