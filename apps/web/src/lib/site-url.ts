// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 사이트 주소
// 📍 이 파일: apps/web/src/lib/site-url.ts
// 🔨 상태: 구현 — NEXT_PUBLIC_SITE_URL 확인 후 metadataBase로 내보냄.
// 🔗 협력 및 연결 — app/layout.tsx(metadataBase), app/robots.ts·sitemap.ts(절대 주소).
// 📚 근거 — 05 §6.4 SEO 기본값, 07 검색 노출 설정.
//
// 배포 시 Docker 빌드에서 사이트 주소를 전달한다. 값이 없을 때만 로컬 주소를 사용한다.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() ?? 'http://localhost:3000';
const parsedSiteUrl = URL.parse(siteUrl);

// URL.parse가 'https:example.com'이나 '/path/..'을 정상 주소로 보정하기 전의 형식도 확인한다.
if (
  !parsedSiteUrl ||
  !/^https?:\/\/[^/\\\s@]+\/?$/i.test(siteUrl) ||
  parsedSiteUrl.href !== `${parsedSiteUrl.origin}/`
) {
  throw new Error('NEXT_PUBLIC_SITE_URL은 올바른 HTTP 또는 HTTPS 사이트 루트 주소여야 합니다.');
}

/** 사이트 루트 주소(`https://gilnyang.com/` 형식). */
export const metadataBase: URL = parsedSiteUrl;

/** 사이트 안 경로를 절대 주소로 바꾼다. */
export function toAbsoluteUrl(path: string): string {
  return new URL(path, metadataBase).href;
}
