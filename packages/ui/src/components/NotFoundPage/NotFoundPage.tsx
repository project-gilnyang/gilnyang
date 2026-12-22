// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 공용 UI 컴포넌트
// 📍 이 파일: packages/ui/src/components/NotFoundPage/NotFoundPage.tsx
// 🔨 상태: 구현(2026-12-22). ㉟ 찾을 수 없는 페이지. 문구는 사용자 결정(2026-12-22) 고정값.
// 🔗 협력 및 연결 — NotFoundPage.css.ts, index.ts, Button.css(홈 링크를 버튼 모양으로), apps/web app/not-found.tsx
// 📚 근거 — 00 §4.3 · 05 §3.3(없음 · 삭제 · 만료 · 권한 밖 → ㉟, 있는지 없는지 숨김), 00 · 07 오류 표(404 → ㉟).
//
// - 있는지 없는지 숨기기 위해 모든 경우에 같은 문구를 보여 준다. 그래서 문구를 Props로 바꿀 수 없다.
// - 문구는 정책에 화면 이름만 있어 사용자가 정했다(Figma 미확인, 정책 미개정).
// - 상태가 없어 Server Component에서 쓸 수 있다(루트 not-found는 모든 페이지와 함께 전송되므로 서버 컴포넌트 권장).
// - packages/ui는 next에 의존하지 않으므로 Next.js Link는 renderLink로 주입한다(TermsNotice와 같은 방식).
import type { ReactNode } from 'react';
import clsx from 'clsx';

import { button } from '../Button/Button.css';
import * as styles from './NotFoundPage.css';

/** ㉟ 고정 문구 (사용자 결정 2026-12-22) */
const EMOJI = '🙀';
const TITLE = '페이지를 찾을 수 없어요';
const DESCRIPTION = '주소가 바뀌었거나 볼 수 없는 페이지예요';
const HOME_LABEL = '홈으로';

/** renderLink에 넘기는 값입니다. */
export interface NotFoundPageLinkProps {
  href: string;
  className?: string;
  children: ReactNode;
}

export interface NotFoundPageProps {
  /** `홈으로` 주소입니다. 기본값은 `/`입니다. */
  homeHref?: string;
  /** 기본 앵커를 앱 링크로 대체합니다. Next.js에서는 `Link`를 연결합니다. */
  renderLink?: (props: NotFoundPageLinkProps) => ReactNode;
  /** 바깥에 추가할 CSS 클래스입니다. */
  className?: string;
}

const renderAnchor = (props: NotFoundPageLinkProps) => <a {...props} />;

/**
 * 찾을 수 없는 페이지입니다(㉟). 없음 · 삭제 · 만료 · 권한 밖을 구분하지 않습니다.
 *
 * @example
 * ```tsx
 * import Link from 'next/link';
 * import { NotFoundPage } from '@gilnyang/ui';
 *
 * <NotFoundPage
 *   renderLink={({ href, className, children }) => (
 *     <Link href={href} className={className}>
 *       {children}
 *     </Link>
 *   )}
 * />
 * ```
 */
export function NotFoundPage({
  homeHref = '/',
  renderLink = renderAnchor,
  className,
}: NotFoundPageProps) {
  return (
    <main className={clsx(styles.root, className)}>
      <p className={styles.emoji} aria-hidden="true">
        {EMOJI}
      </p>
      <h1 className={styles.title}>{TITLE}</h1>
      <p className={styles.description}>{DESCRIPTION}</p>
      <div className={styles.action}>
        {renderLink({
          href: homeHref,
          // 임시값: 버튼 종류 secondary · 크기 lg(52). Figma 확인 후 맞춘다.
          className: clsx(button({ variant: 'secondary', size: 'lg' }), styles.homeLink),
          children: HOME_LABEL,
        })}
      </div>
    </main>
  );
}
