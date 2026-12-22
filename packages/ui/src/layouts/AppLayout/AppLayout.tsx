// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 공용 사용자 앱 레이아웃
// 📍 이 파일: packages/ui/src/layouts/AppLayout/AppLayout.tsx
// 🔨 상태: 공통 프레임 구현. web 루트 layout 연결은 별도 단계.
// 🔗 협력 및 연결 — AppLayout.css.ts, index.ts, apps/web/src/app/layout.tsx
// 📚 근거 — 정책 00 §4, 정책 05 §3.2, 정책 07 전역 레이아웃 규칙.
// ══════════════════════════════════════════════════════════════
import type { ReactNode } from 'react';

import clsx from 'clsx';

import * as styles from './AppLayout.css';

/** 사용자 앱 화면을 최대 440px 폭으로 가운데 배치하는 공통 프레임입니다. */
export interface AppLayoutProps {
  /** 레이아웃 안에 표시할 화면 콘텐츠입니다. */
  children: ReactNode;
  /** 프레임에 추가할 CSS 클래스를 지정합니다. */
  className?: string;
}

/**
 * 사용자 앱의 콘텐츠 영역을 감쌉니다. Server Component에서 사용할 수 있습니다.
 *
 * @example
 * ```tsx
 * import { AppLayout } from '@gilnyang/ui';
 *
 * export default function Page() {
 *   return <AppLayout><div>화면 콘텐츠</div></AppLayout>;
 * }
 * ```
 */
export function AppLayout({ children, className }: AppLayoutProps) {
  return <div className={clsx(styles.root, className)}>{children}</div>;
}
