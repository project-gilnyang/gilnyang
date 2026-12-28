// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 라우팅 페이지 (제안 경로)
// 📍 이 파일: apps/web/src/app/(app)/feeding-spots/new/page.tsx
// 🔨 상태: 구현(2026-12-28) — 등록 화면 연결
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 03 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// POST /api/v1/feeding-spots | 가드 M, A, G, S | 등록 (사진 1~3 · 별칭 ≤20 · 메모 ≤200 · 서버 3km 검증)
// 화면: ㊷ · ㊸ 밥자리 등록, ㊿-1 · ㊿-2 위치 핀 선택
// 실제 URL은 Figma 및 팀 확인 후 확정. 페이지에서 기능 컴포넌트 조합.
import type { Metadata } from 'next';

import { SpotCreatePage } from '@/features/feeding-spots';

export const metadata: Metadata = {
  title: '밥자리 등록 | 길냥',
};

export default function Page() {
  return <SpotCreatePage />;
}
