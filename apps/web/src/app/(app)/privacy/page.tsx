// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 라우팅 페이지 (제안 경로)
// 📍 이 파일: apps/web/src/app/(app)/privacy/page.tsx
// 🔨 상태: 본문 연결. 운영 빌드는 공개 전까지 준비 중 안내만 보여 주고 noindex(2026-12-28 사용자 결정).
// 🔗 협력 및 연결 — features/legal, app/layout.tsx(metadataBase · 기본 noindex)
// 📚 근거 — 05 §6.4 · §6.6, 07 §4.10.
//
// 로그인 없이 열람. 화면: MY25 개인정보 처리방침. 실제 URL은 Figma 및 팀 확인 후 확정.
// AppLayout은 app/(app)/layout.tsx가 적용한다.
// ⚠️ 검색 노출 허용 대상이지만 시행일(2027-01-27) 전·문구 수정 중이라 루트의 noindex를 따른다(robots를 지정하지 않음).
//    공개할 때 robots: { index: true, follow: true }를 다시 넣는다(features/legal/publish.ts 참고).
import type { Metadata } from 'next';

import {
  LEGAL_CONTENT_PUBLISHED,
  LegalPage,
  LegalPreparingPage,
  privacyDocument,
} from '@/features/legal';

export const metadata: Metadata = {
  title: privacyDocument.title,
  // 루트 layout의 metadataBase 기준 절대 주소가 된다.
  alternates: { canonical: '/privacy' },
};

export default function Page() {
  return LEGAL_CONTENT_PUBLISHED ? (
    <LegalPage document={privacyDocument} />
  ) : (
    <LegalPreparingPage title={privacyDocument.title} />
  );
}
