// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 어드민 검색 노출 차단
// 📍 이 파일: apps/admin/src/app/robots.ts
// 🔨 상태: 구현 — 전체 차단 설정.
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 어드민 전체 Disallow (정책 05 §6.7). noindex 기본값은 layout.tsx에 있음.
import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: '/' } };
}
