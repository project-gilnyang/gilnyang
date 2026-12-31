// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 앱 레이아웃 및 공통 Provider
// 📍 이 파일: apps/web/src/app/layout.tsx
// 🔨 상태: 공통 메타데이터, 전역 스타일, 글꼴 및 AppProviders 적용.
// 🔗 협력 및 연결 — error.tsx, loading.tsx, manifest.ts, not-found.tsx, page.tsx, robots.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 07 기술 스택 및 00 공통 화면 규칙 확인.
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

// 공용 전역 변수(:root의 색상·간격·모서리·글꼴)와 전역 기본 스타일(reset)을 모든 페이지에 넣는다. 스타일에서는 `vars`를 import해 쓴다.
import '@gilnyang/theme';

// Noto Sans KR 글꼴. html에 CSS 변수(--font-noto-sans-kr)를, body에 글꼴을 적용한다.
import { jalnan2, notoSansKr } from '@/styles/fonts';

// 서버 데이터 캐시(TanStack Query) 등 앱 전체 Provider.
import { AppProviders } from '@/providers/AppProviders';

// 사이트 주소(NEXT_PUBLIC_SITE_URL)는 robots·sitemap과 같은 확인 로직을 쓴다.
import { metadataBase } from '@/lib/site-url';

// 고양이 상세가 홈 공유 정보를 물려받지 않도록 openGraph·twitter는 홈에만 둔다.
// 다른 화면이 정한 제목을 바꾸지 않도록 title.template도 사용하지 않는다.
export const metadata: Metadata = {
  metadataBase,
  title: '길냥',
  applicationName: '길냥',
  description:
    '길에서 만난 고양이를 사진으로 기록해 나만의 도감 카드를 만들고, 동네 밥자리와 급식 SOS로 이웃과 함께 돌보는 서비스예요.',
  robots: { index: false, follow: false }, // 검색 노출 기본값 noindex (정책 05)
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={`${notoSansKr.variable} ${jalnan2.variable}`}>
      <body className={notoSansKr.className}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
