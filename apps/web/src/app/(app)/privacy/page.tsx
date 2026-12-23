// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 라우팅 페이지 (제안 경로)
// 📍 이 파일: apps/web/src/app/(app)/privacy/page.tsx
// 🔨 상태: LegalPage 틀 연결. 본문은 법률 검토 후 features/legal/content/privacy.ts에 반영.
// 🔗 협력 및 연결 — features/legal, app/layout.tsx(metadataBase · 기본 noindex)
// 📚 근거 — 05 §6.4 · §6.6, 07 §4.10.
//
// 로그인 없이 열람. 화면: MY25 개인정보 처리방침. 실제 URL은 Figma 및 팀 확인 후 확정.
// AppLayout은 app/(app)/layout.tsx가 적용한다.
// ⚠️ 검색 노출 허용 대상이지만 문구 확정 전까지 루트의 noindex를 그대로 따른다(robots를 지정하지 않음).
import type { Metadata } from 'next';

import { LegalPage, privacyDocument } from '@/features/legal';

export const metadata: Metadata = {
  title: privacyDocument.title,
  // 루트 layout의 metadataBase 기준 절대 주소가 된다.
  alternates: { canonical: '/privacy' },
  // 검색 노출 허용(정책 05 §6.6 · 07): 루트 layout의 기본 noindex를 덮어쓴다.
  robots: { index: true, follow: true },
};

export default function Page() {
  return <LegalPage document={privacyDocument} />;
}
