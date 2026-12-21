// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 공개 export 진입점
// 📍 이 파일: apps/web/src/features/legal/index.ts
// 🔨 상태: LegalPage 틀과 빈 문서 데이터 export. 본문은 법률 검토 후 반영.
// 🔗 협력 및 연결 — components/LegalPage.tsx, content/terms.ts, content/privacy.ts
// 📚 근거 — 05 §6.6, 07 §4.10.
//
// MY24 이용약관 · MY25 개인정보 처리방침. 로그인 안내 문구 TermsNotice는 packages/ui 사용.
export { LegalPage } from './components/LegalPage';
export type {
  LegalBlock,
  LegalDocument,
  LegalEffectiveDate,
  LegalListBlock,
  LegalPageProps,
  LegalParagraphBlock,
  LegalSection,
} from './components/LegalPage';
export { termsDocument } from './content/terms';
export { privacyDocument } from './content/privacy';
