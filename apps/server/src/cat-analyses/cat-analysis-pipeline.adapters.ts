// ══════════════════════════════════════════════════════════════
// 👤 담당: B — AI 파이프라인 어댑터 모음 (re-export)
// 📍 이 파일: apps/server/src/cat-analyses/cat-analysis-pipeline.adapters.ts
// 🔨 상태: 스파이크 기반 구현 완료.
// 🔗 협력 및 연결 — cat-analyses.module.ts, cat-analyses.service.ts.
// 📚 근거 — 02 §6.3·§6.4·§6.5.
// ══════════════════════════════════════════════════════════════

export { BriaBackgroundClient } from './bria-background.client.js';
export { CutoutNormalizer, NoSubjectError } from './cutout-normalizer.service.js';
export {
  GeminiImageClient,
  type BackgroundGenerationInput,
  type GeneratedBackgroundBuffers,
} from './gemini-image.client.js';
export {
  GeminiVisionClient,
  type BackgroundSafetyCheckResult,
  type VisionRecognitionResult,
} from './gemini-vision.client.js';
