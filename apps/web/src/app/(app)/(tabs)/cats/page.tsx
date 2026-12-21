// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 안부 탭 페이지 (`㉒` · `㉓` · `㉓-1`)
// 📍 이 파일: apps/web/src/app/(app)/(tabs)/cats/page.tsx
// 🔨 상태: 구현 — 공용 헤더 + 내가 등록한 고양이 목록.
// 🔗 협력 및 연결 — components/CareTabHeader(D와 공용), features/cats.
// 📚 근거 — 02 §6.15.
// ══════════════════════════════════════════════════════════════
import { CareTabHeader } from '@/components/CareTabHeader';
import { CatsPage } from '@/features/cats';

export default function Page() {
  return (
    <>
      <CareTabHeader activeTab="cats" addHref="/cats/new" addLabel="고양이 등록하기" />
      <CatsPage />
    </>
  );
}
