// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 앱 레이아웃 및 공통 Provider
// 📍 이 파일: apps/admin/src/app/layout.tsx
// 🔨 상태: 구현 완료 — 공통 테마·Noto Sans KR·AppProviders 적용 및 관리자 검색 차단(noindex, nofollow).
// 🔗 협력 및 연결 — error.tsx, loading.tsx, not-found.tsx, page.tsx. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 07 기술 스택 및 00 공통 화면 규칙 확인.
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

// 공용 전역 변수(:root의 색상·간격·모서리·글꼴)와 전역 기본 스타일(reset)을 모든 페이지에 넣는다. 스타일에서는 `vars`를 import해 쓴다.
import '@gilnyang/theme';

// Noto Sans KR 글꼴. html에 CSS 변수(--font-noto-sans-kr)를, body에 글꼴을 적용한다.
import { notoSansKr } from '@/styles/fonts';

// 서버 데이터 캐시(TanStack Query) 등 앱 전체 Provider.
import { AppProviders } from '@/providers/AppProviders';

// 임시: 배포 확인용 최소 구현이에요. 담당자가 실제 구현으로 교체해 주세요.
export const metadata: Metadata = {
  title: '길냥 관리자',
  robots: { index: false, follow: false }, // 검색 노출 기본값 noindex (정책 05)
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={notoSansKr.variable}>
      <body className={notoSansKr.className}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
