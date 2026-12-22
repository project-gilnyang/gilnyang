// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 개인정보 처리방침 문서 데이터
// 📍 이 파일: apps/web/src/features/legal/content/privacy.ts
// 🔨 상태: 빈 구조만 작성. 본문 · 시행일은 법률 검토와 팀 확인 후 넣는다.
// 🔗 협력 및 연결 — components/LegalPage.tsx(타입), app/(app)/privacy/page.tsx
// 📚 근거 — 05 §6.6(외부 AI · 배경 제거 업체 사진 처리 위탁, 탈퇴 14일 식별값 보관, 보관 · 파기 고지), 00 §11(법률 검토).
//
// 화면: MY25 개인정보 처리방침
// - sections에 항목을 순서대로 넣는다. id는 문서 안에서 겹치지 않게 한다(예: 'section-1').
// - effectiveDate는 확정 전까지 넣지 않는다(없으면 화면에 시행일을 표시하지 않음).
import type { LegalDocument } from '../components/LegalPage';

export const privacyDocument: LegalDocument = {
  title: '개인정보 처리방침',
  sections: [],
};
