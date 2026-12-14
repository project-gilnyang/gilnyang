// ══════════════════════════════════════════════════════════════
// 👤 담당: E — PWA manifest
// 📍 이 파일: apps/web/src/app/manifest.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — error.tsx, layout.tsx, loading.tsx, not-found.tsx, page.tsx, robots.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 정책 확인 후 구현. 현재 실행용 설정 아님.
import type { MetadataRoute } from 'next';

// 임시: 배포 확인용 최소 구현이에요. 담당자가 실제 구현으로 교체해 주세요.
export default function manifest(): MetadataRoute.Manifest {
  return { name: '길냥', short_name: '길냥', start_url: '/' };
}
