// ══════════════════════════════════════════════════════════════
// 👤 담당: B — CatCard 표시 문구 만들기
// 📍 이 파일: packages/cat-card/src/format.ts
// 🔨 상태: `cat-card`는 `shared`를 import할 수 없어(00 §6.5) 날짜는 dayjs 대신 `Intl`로 KST를 맞춘다.
// 📚 근거 — 02 §6.10(NO. 3자리 · 귀컷 리본 표기 · 날짜 `YY.MM.DD` · 저작권 연도), 00(시간대 KST).
// ══════════════════════════════════════════════════════════════
import type { EarCutStatus } from './types';

/** 12 → `012`, 1234 → `1234` */
export function formatCatalogNo(catalogNo: number): string {
  return String(catalogNo).padStart(3, '0');
}

const KST_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function kstParts(iso: string): Record<string, string> | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return Object.fromEntries(KST_DATE.formatToParts(date).map((p) => [p.type, p.value]));
}

/** ISO 8601 → KST `YY.MM.DD` (예: 2026-11-22T15:30:00Z → 26.11.23). 리본 날짜 칸(84px)에 맞춘 짧은 형식 */
export function formatKstShortDate(iso: string): string {
  const parts = kstParts(iso);
  return parts ? `${parts.year.slice(-2)}.${parts.month}.${parts.day}` : '';
}

/** 카드 아래 저작권 표기의 연도: 카드를 발급한 해(KST). 예: 2026-12-31T15:00:00Z → 2027 */
export function formatKstYear(iso: string): string {
  return kstParts(iso)?.year ?? '';
}

export const EAR_CUT_LABELS: Record<EarCutStatus, string> = {
  YES: '✂️ TNR 완료',
  NONE: '😺 귀컷 없음',
  UNKNOWN: '❓ 확인 불가',
};

export const WITHDRAWN_NICKNAME = '탈퇴한 사용자';
