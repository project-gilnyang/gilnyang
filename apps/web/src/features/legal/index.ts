// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 공개 export 진입점
// 📍 이 파일: apps/web/src/features/legal/index.ts
// 🔨 상태: LegalPage와 네이버 로그인 검수 제출본에서 생성한 문서를 내보내요. 운영 빌드는 공개 전까지 LegalPreparingPage(publish.ts).
// 🔗 협력 및 연결 — components/LegalPage.tsx, content/terms.ts, content/privacy.ts
// 📚 근거 — 05 §6.6, 07 §4.10.
//
// MY24 이용약관 · MY25 개인정보 처리방침. 로그인 안내 문구 TermsNotice는 packages/ui 사용.
export { LegalPage, LegalPreparingPage } from './components/LegalPage';
export { LEGAL_CONTENT_PUBLISHED } from './publish';
export type {
  LegalBlock,
  LegalDocument,
  LegalEffectiveDate,
  LegalInline,
  LegalListBlock,
  LegalPageProps,
  LegalParagraphBlock,
  LegalSection,
  LegalTableBlock,
  LegalText,
} from './components/LegalPage';
export { termsDocument } from './content/terms';
export { privacyDocument } from './content/privacy';
