// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 라우팅 페이지 (제안 경로)
// 📍 이 파일: apps/web/src/app/(app)/me/neighborhoods/[slot]/page.tsx
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 03 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// GET /api/v1/neighborhoods/search | 가드 M, A, S | 법정동 검색 (위저드 · 마이 공용)
// POST /api/v1/me/neighborhoods | 가드 M, A, G, S | 동네 2 추가 (+14일)
// PATCH /api/v1/me/neighborhoods/:slot | 가드 M, A, G, S | 동네 바꾸기 (14일 안이면 `400`)
// 화면: MY16~MY22 동네 바꾸기 · 추가하기 (slot = 동네 번호)
// 실제 URL은 Figma 및 팀 확인 후 확정. 페이지에서 기능 컴포넌트 조합.
import { notFound } from 'next/navigation';

import { NeighborhoodEditPage } from '@/features/neighborhoods';

export default async function Page({ params }: { params: Promise<{ slot: string }> }) {
  const { slot } = await params;
  if (slot !== '1' && slot !== '2') notFound();
  return <NeighborhoodEditPage slot={slot === '1' ? 1 : 2} />;
}
