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

const description =
  '길에서 만난 고양이를 사진으로 기록해 나만의 도감 카드를 만들고, 동네 밥자리와 급식 SOS로 이웃과 함께 돌보는 서비스예요.';

// 검색 노출 허용(정책 05 §6.4 · 07): 루트 layout의 기본 noindex를 이 페이지만 덮어쓴다(E 추가).
export const metadata: Metadata = {
  description,
  openGraph: {
    type: 'website',
    siteName: '길냥',
    locale: 'ko_KR',
    url: '/',
    title: '길냥',
    description,
  },
  twitter: { card: 'summary_large_image', title: '길냥', description },
  robots: { index: true, follow: true },
  // 루트 layout의 metadataBase 기준 절대 주소가 된다.
  alternates: { canonical: '/' },
};

export default function Page() {
  return <MapPage />;
}
