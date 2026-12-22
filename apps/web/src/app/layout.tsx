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

// 배포 시 Docker 빌드에서 사이트 주소를 전달한다. 값이 없을 때만 로컬 주소를 사용한다.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() ?? 'http://localhost:3000';
const metadataBase = URL.parse(siteUrl);

// URL.parse가 'https:example.com'이나 '/path/..'을 정상 주소로 보정하기 전의 형식도 확인한다.
if (
  !metadataBase ||
  !/^https?:\/\/[^/\\\s@]+\/?$/i.test(siteUrl) ||
  metadataBase.href !== `${metadataBase.origin}/`
) {
  throw new Error('NEXT_PUBLIC_SITE_URL은 올바른 HTTP 또는 HTTPS 사이트 루트 주소여야 합니다.');
}

export const metadata: Metadata = {
  metadataBase,
  title: '길냥',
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
