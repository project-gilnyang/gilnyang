// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 도감 공개 export 진입점
// 📍 이 파일: apps/web/src/features/cats/index.ts
// ══════════════════════════════════════════════════════════════
export { createCat, extractApiErrorCode, type CreateCatPayload, type CreatedCat } from './api';
export {
  CatCardRevealOverlay,
  type CatCardRevealOverlayProps,
} from './components/CatCardRevealOverlay';
export {
  CatRegisterForm,
  type CatRegisterFormProps,
  type CatRegisterInitialAnalysis,
} from './components/CatRegisterForm';
export { CareToggle, type CareToggleProps } from './components/CareToggle';
export { CatDetailView, type CatDetailViewProps } from './components/CatDetailView';
export { CatEditForm, type CatEditFormProps } from './components/CatEditForm';
export { CatsPage } from './components/CatsPage';
export { fetchPublicCat } from './server';
export { setPendingRevealCat, type PendingRevealCat } from './stores/cat-reveal.store';
