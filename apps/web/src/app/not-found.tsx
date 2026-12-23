// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 404 화면 ㉟
// 📍 이 파일: apps/web/src/app/not-found.tsx
// 🔨 상태: 구현(2026-12-22). 없는 주소와 각 화면의 notFound()를 모두 받는다.
// 🔗 협력 및 연결 — @gilnyang/ui NotFoundPage · AppLayout, layout.tsx(AppProviders), (app)/layout.tsx
// 📚 근거 — 00 §4.3 · 05 §3.3(㉟, 있는지 없는지 숨김), 00 · 07 오류 표(404 → ㉟).
//
// AppLayout을 여기서 직접 감싸는 이유:
// - 이 파일은 (app) 그룹 밖의 루트 경계라 (app)/layout.tsx의 AppLayout이 적용되지 않는다.
//   (app) 안에서 notFound()를 불러도 가장 가까운 경계인 이 파일이 (app) 레이아웃을 대신해 그려진다.
// - 그래서 AppLayout이 두 번 겹치지 않는다. TabBar는 네 탭 화면에만 있으므로 넣지 않는다.
// - Provider(AppProviders)는 루트 layout.tsx가 감싸고 있어 이 화면에서도 그대로 쓸 수 있다.
//
// 루트 not-found는 모든 페이지와 함께 전송되므로 Server Component로 둔다(Next 문서 권장).
// 404 응답에는 Next가 noindex를 자동으로 넣는다.
import Link from 'next/link';

import { AppLayout, NotFoundPage } from '@gilnyang/ui';

export default function NotFound() {
  return (
    <AppLayout>
      <NotFoundPage
        renderLink={({ href, className, children }) => (
          <Link href={href} className={className}>
            {children}
          </Link>
        )}
      />
    </AppLayout>
  );
}
