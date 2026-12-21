// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 분석 작업이 공개 버킷에 만드는 이미지의 S3 키
// 📍 이 파일: apps/server/src/cat-analyses/analysis-image-keys.ts
// 🔗 협력 및 연결 — cat-analyses.service.ts(올릴 때), cat-analyses.scheduler.ts(Cron ④가 지울 때).
// 📚 근거 — 02 §6.4 · §10.
// ══════════════════════════════════════════════════════════════

/** 올리는 쪽과 지우는 쪽이 같은 이름을 쓰도록 한 곳에서 만든다. */
export function publicImageKeysOf(analysisId: string): {
  cutout: string;
  artBg: string;
  bodyBg: string;
} {
  return {
    cutout: `cutout/${analysisId}.webp`,
    artBg: `bg/${analysisId}-art.webp`,
    bodyBg: `bg/${analysisId}-body.webp`,
  };
}
