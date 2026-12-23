// ══════════════════════════════════════════════════════════════
// 👤 담당: E — SEO 정책
// 📍 이 파일: apps/web/src/app/robots.ts
// 🔨 상태: 구현 — /api/와 비공개 경로 차단 + Sitemap 주소.
// 🔗 협력 및 연결 — lib/site-url.ts(사이트 주소), sitemap.ts, layout.tsx(기본 noindex).
// 📚 근거 — 05 §6.4 SEO 기본값, 07 검색 노출 설정.
//
// 차단한 경로도 각 페이지는 루트 layout의 noindex를 그대로 둔다(둘 다 유지).
// 검색 노출 허용(차단하지 않음): /, /terms, /privacy, /cats/[catId](B), /_next/(화면을 그릴 때 필요).
import type { MetadataRoute } from 'next';

import { toAbsoluteUrl } from '@/lib/site-url';

const DISALLOWED_PATHS = [
  '/api/',
  '/healthz',
  '/ui-preview',
  // 로그인 · 상태 안내
  '/login',
  '/suspended',
  '/maintenance',
  // 로그인 필요 화면 (앞부분이 같으면 하위 경로까지 차단)
  '/me',
  '/notifications',
  '/notices',
  '/care-logs',
  '/feeding-spots',
  '/feeding-sos',
  '/guardian',
  // /cats/[catId](공개 상세)는 열어 두고 안부 탭·등록·수정만 차단한다.
  // `$`(끝)·`*`(아무 글자)를 지원하지 않는 검색 엔진에서는 이 세 줄이 아무것도 막지 않으며, 페이지의 noindex는 남는다.
  '/cats$',
  '/cats/new',
  '/cats/*/edit',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', disallow: DISALLOWED_PATHS },
    sitemap: toAbsoluteUrl('/sitemap.xml'),
  };
}
