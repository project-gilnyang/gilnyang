// ══════════════════════════════════════════════════════════════
// 👤 담당: E — SEO 사이트맵
// 📍 이 파일: apps/web/src/app/sitemap.ts
// 🔨 상태: 구현 — 1단계(홈). 이용약관 · 개인정보 처리방침은 공개 전까지 뺌(2026-12-28 사용자 결정). 백엔드 호출 없음.
// 🔗 협력 및 연결 — lib/site-url.ts(사이트 주소), robots.ts(Sitemap 주소).
// 📚 근거 — 05 §6.4 SEO 기본값, 07 검색 노출 설정(사이트맵 1단계 · 2단계).
//
// lastModified는 넣지 않는다. 약관 시행일(2027-01-27)이 아직 미래 날짜라 검색 엔진이 잘못된 값으로 볼 수 있다.
// 시행일 이후에는 약관 effectiveDate를 lastModified로 사용한다.
import type { MetadataRoute } from 'next';

import { toAbsoluteUrl } from '@/lib/site-url';

// '/terms' · '/privacy'는 본문 공개 때 다시 넣는다(features/legal/publish.ts 참고).
const PUBLIC_PATHS = ['/'];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...PUBLIC_PATHS.map((path) => ({ url: toAbsoluteUrl(path) })),
    // 2단계(B): GET /api/v1/cats/sitemap으로 공개 고양이 /cats/[catId] 추가 (07 검색 노출 설정).
  ];
}
