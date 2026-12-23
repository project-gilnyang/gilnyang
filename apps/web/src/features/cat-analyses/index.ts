// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 공개 export 진입점 (도감 등록 앞부분 ㉜ ~ ㉜-4)
// 📍 이 파일: apps/web/src/features/cat-analyses/index.ts
// 🔗 쓰는 곳: app/(app)/cats/new (도감 등록 페이지가 ㉝과 이어 붙인다)
// 📚 근거 — 02 §6.2 · §6.3 · §6.4, 00 §6.5(X6: features끼리 import 금지, 페이지에서 조합).
// ══════════════════════════════════════════════════════════════
export { CatAnalysisFlow } from './components/CatAnalysisFlow';
export type { CatAnalysisFlowProps } from './components/CatAnalysisFlow';
export type { AnalysisStage, AnalysisStatus, CatAnalysis, SuggestedCatInfo } from './api';
