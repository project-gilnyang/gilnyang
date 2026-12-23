// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 이용약관 문서 데이터
// 📍 이 파일: apps/web/src/features/legal/content/terms.ts
// 🔨 상태: 빈 구조만 작성. 본문 · 시행일은 법률 검토와 팀 확인 후 넣는다.
// 🔗 협력 및 연결 — components/LegalPage.tsx(타입), app/(app)/terms/page.tsx
// 📚 근거 — 05 §6.6(위치기반서비스 조항은 이용약관 본문에 포함), 00 §11(법률 검토).
//
// 화면: MY24 이용약관
// - sections에 조항을 순서대로 넣는다. id는 문서 안에서 겹치지 않게 한다(예: 'article-1').
// - effectiveDate는 확정 전까지 넣지 않는다(없으면 화면에 시행일을 표시하지 않음).
import type { LegalDocument } from '../components/LegalPage';

export const termsDocument: LegalDocument = {
  title: '이용약관',
  sections: [],
};
