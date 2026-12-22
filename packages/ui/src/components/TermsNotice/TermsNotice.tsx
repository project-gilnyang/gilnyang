// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 공용 UI 컴포넌트
// 📍 이 파일: packages/ui/src/components/TermsNotice/TermsNotice.tsx
// 🔨 상태: 로그인 ⓪ · 위저드 Step 0 아래 약관 안내. 문구는 모두 쓰는 쪽에서 받는다(기본 문구 없음).
// 🔗 협력 및 연결 — TermsNotice.css.ts, index.ts, apps/web (app)/terms · (app)/privacy 페이지
// 📚 근거 — 05 §6.1(6) · §6.6, 04 §6.14(Step 0 아래 TermsNotice), 01 §4.1(로그인 ⓪).
//    관련 정책 절: 6.6 약관 (`MY24`, `MY25`) · `TermsNotice`
//
// - 안내 문구 · 링크 글자는 Figma와 법률 검토로 확정한 값을 쓰는 화면(A ⓪, D Step 0)이 넘긴다.
// - 링크는 이용약관 · 개인정보 처리방침 두 개로 고정이고 같은 탭에서 연다.
// - packages/ui는 next에 의존하지 않으므로 Next.js Link는 renderLink로 주입한다(TabBar와 같은 방식).
// - 상태가 없어 Server Component에서도 쓸 수 있다.
import type { ReactNode } from 'react';
import clsx from 'clsx';

import * as styles from './TermsNotice.css';

/** renderLink에 넘기는 값입니다. */
export interface TermsNoticeLinkProps {
  href: string;
  className?: string;
  children: ReactNode;
}

export interface TermsNoticeProps {
  /** 첫 링크 앞 문구입니다. 문장이 링크로 시작하면 생략합니다. */
  prefix?: ReactNode;
  /** 이용약관 링크 글자입니다. 기본값이 없습니다. */
  termsLabel: ReactNode;
  /** 두 링크 사이 문구입니다. */
  conjunction: ReactNode;
  /** 개인정보 처리방침 링크 글자입니다. 기본값이 없습니다. */
  privacyLabel: ReactNode;
  /** 마지막 링크 뒤 문구입니다. 문장이 링크로 끝나면 생략합니다. */
  suffix?: ReactNode;
  /** 이용약관 주소입니다. 기본값은 `/terms`입니다. */
  termsHref?: string;
  /** 개인정보 처리방침 주소입니다. 기본값은 `/privacy`입니다. */
  privacyHref?: string;
  /** 기본 앵커를 앱 링크로 대체합니다. Next.js에서는 `Link`를 연결할 수 있습니다. */
  renderLink?: (props: TermsNoticeLinkProps) => ReactNode;
  /** 문단에 추가할 CSS 클래스입니다. 정렬 · 바깥 여백은 쓰는 화면에서 정합니다. */
  className?: string;
}

const renderAnchor = (props: TermsNoticeLinkProps) => <a {...props} />;

/**
 * 이용약관 · 개인정보 처리방침 링크가 들어간 한 문단 안내입니다.
 * `prefix` → 이용약관 링크 → `conjunction` → 개인정보 처리방침 링크 → `suffix` 순서로 그리며,
 * 띄어쓰기는 넘긴 문구 그대로 씁니다.
 *
 * @example
 * ```tsx
 * import Link from 'next/link';
 * import { TermsNotice } from '@gilnyang/ui';
 *
 * <TermsNotice
 *   prefix="[확정 문구 앞부분]"
 *   termsLabel="[이용약관 링크 글자]"
 *   conjunction="[링크 사이 문구]"
 *   privacyLabel="[개인정보 처리방침 링크 글자]"
 *   suffix="[확정 문구 뒷부분]"
 *   renderLink={({ href, className, children }) => (
 *     <Link href={href} className={className}>
 *       {children}
 *     </Link>
 *   )}
 * />
 * ```
 */
export function TermsNotice({
  prefix,
  termsLabel,
  conjunction,
  privacyLabel,
  suffix,
  termsHref = '/terms',
  privacyHref = '/privacy',
  renderLink = renderAnchor,
  className,
}: TermsNoticeProps) {
  return (
    <p className={clsx(styles.root, className)}>
      {prefix}
      {renderLink({ href: termsHref, className: styles.link, children: termsLabel })}
      {conjunction}
      {renderLink({ href: privacyHref, className: styles.link, children: privacyLabel })}
      {suffix}
    </p>
  );
}
