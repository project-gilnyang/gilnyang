// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 홈 지도 또는 어드민 홈
// 📍 이 파일: apps/web/src/app/(app)/(tabs)/page.tsx
// 🔨 상태: features/map의 MapPage를 연결한 얇은 진입점. 화면 로직은 features/map에 있다.
// 🔗 협력 및 연결 — (tabs)/layout.tsx(E, TabBar). AppLayout은 (app)/layout.tsx가 입힌다.
// 📚 근거 — 00 §4.2, 03 §6.2 홈 지도, 07 §4.5.
//
// 화면: ①~③ 홈 지도, ①-1 0마리 시트. ④ 카드 오버레이는 아직 연결 전.
import type { Metadata } from 'next';

import { MapPage } from '@/features/map';

// 검색 노출 허용(정책 05 §6.4 · 07): 루트 layout의 기본 noindex를 이 페이지만 덮어쓴다(E 추가).
export const metadata: Metadata = {
  robots: { index: true, follow: true },
  // 루트 layout의 metadataBase 기준 절대 주소가 된다.
  alternates: { canonical: '/' },
};

export default function Page() {
  return <MapPage />;
}
