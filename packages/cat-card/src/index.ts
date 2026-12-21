// ══════════════════════════════════════════════════════════════
// 👤 담당: B — CatCard 공용 패키지 진입점 (패키지 뼈대: E)
// 📍 이 파일: packages/cat-card/src/index.ts
// 🔨 상태: CatCard · CatCardArt · Props 계약 · 모색 표시 표 · 목업 데이터 공개 export.
// 🔗 사용자 앱(web)과 어드민(A6)이 같이 써요. ui · theme · shared만 import해요 (정책 00 §6.5 · X6).
// ══════════════════════════════════════════════════════════════
export * from './components/CatCard';
export * from './coats';
export { CAT_CARD_MOCK, CAT_CARD_MOCKS } from './mock';
export type { CatAttribute, CatCardData, CatCardProps, EarCutStatus } from './types';
