// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 동네 이름 표시 문구
// 📍 이 파일: apps/web/src/features/neighborhoods/region-text.ts
// 🔨 상태: 구현(2026-12-28)
// 📚 근거 — Figma MY7 `351:532` · MY19 `358:627`(동 이름만 표시)
// ══════════════════════════════════════════════════════════════

/** `마포구 연남동` → `연남동` */
export function dongName(regionName: string): string {
  return regionName.split(' ').at(-1) ?? regionName;
}

/** 마지막 글자의 받침 번호. 0이면 받침 없음, 8이면 ㄹ. 한글이 아니면 0 */
function finalConsonant(word: string): number {
  const offset = word.charCodeAt(word.length - 1) - 0xac00;
  return offset >= 0 && offset <= 11171 ? offset % 28 : 0;
}

/** 을 · 를 */
export function objectParticle(word: string): string {
  return finalConsonant(word) ? '을' : '를';
}

/** 으로 · 로 (ㄹ 받침은 `로`) */
export function towardParticle(word: string): string {
  const final = finalConsonant(word);
  return final && final !== 8 ? '으로' : '로';
}
