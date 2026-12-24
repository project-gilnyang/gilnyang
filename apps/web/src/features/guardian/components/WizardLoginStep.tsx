'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 위저드 Step 0 · 로그인 (비로그인만)
// 📍 이 파일: apps/web/src/features/guardian/components/WizardLoginStep.tsx
// 🔨 상태: 구현(2026-12-24) — 카카오 · 네이버 로그인 시작 주소에 `returnTo`를 붙여, 로그인이 끝나면 위저드로 돌아와요.
//    돌아오는 주소에 `?from=login`을 붙여 "Step 0에서 로그인한 수호집사"(스낵바 + 홈)와
//    "주소로 직접 들어온 수호집사"(조용히 홈)를 나눠요(정책 04 §6.14).
// 📚 정책 04 §6.14 · 01 §6.2(returnTo는 앱 내부 경로만) · Figma Step 0 `722:758`
// ══════════════════════════════════════════════════════════════
//
// 왜 Link가 아니라 일반 <a href>인가요? (A의 SocialLoginButton과 같은 이유)
//   이 주소는 화면이 아니라 서버 API예요. Link는 미리 불러오기(prefetch)로 서버 주소를 미리 호출해
//   누르지도 않았는데 로그인 임시 쿠키가 생길 수 있어요.
import { useEffect, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import clsx from 'clsx';

import { TermsNotice } from '@gilnyang/ui';

import * as styles from './WizardLoginStep.css';
import { StepIntro, StepLayout } from './StepLayout';

type SocialProvider = 'kakao' | 'naver';

/** 로그인 뒤 돌아올 주소. 서버가 `/`로 시작하는 앱 내부 경로만 받아요. */
export const WIZARD_LOGIN_RETURN_TO = '/guardian/verify?from=login';

const loginHref = (provider: SocialProvider) =>
  `/api/v1/auth/oauth/${provider}/login?returnTo=${encodeURIComponent(WIZARD_LOGIN_RETURN_TO)}`;

export interface WizardLoginStepProps {
  onClose: () => void;
}

export function WizardLoginStep({ onClose }: WizardLoginStepProps) {
  const [redirecting, setRedirecting] = useState(false);

  // 브라우저 뒤로 가기로 돌아오면(bfcache) "이동 중" 상태를 풀어요.
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setRedirecting(false);
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  const start = (event: MouseEvent<HTMLAnchorElement>) => {
    if (redirecting) {
      event.preventDefault();
      return;
    }
    setRedirecting(true);
  };

  return (
    <StepLayout
      title="수호집사 인증"
      progress={{ current: 0, total: 4 }}
      leading={{ icon: 'close', onClick: onClose }}
    >
      <StepIntro
        title="로그인하고 수호집사 인증을 시작해요"
        text="처음이라면 바로 가입되고, 이미 가입했다면 내 계정으로 이어져요. 로그인하면 바로 1단계로 넘어가요."
      />
      <a
        href={loginHref('kakao')}
        className={clsx(
          styles.socialButton,
          styles.provider.kakao,
          redirecting && styles.redirecting,
        )}
        aria-disabled={redirecting || undefined}
        onClick={start}
      >
        카카오로 계속하기
      </a>
      <a
        href={loginHref('naver')}
        className={clsx(
          styles.socialButton,
          styles.provider.naver,
          redirecting && styles.redirecting,
        )}
        aria-disabled={redirecting || undefined}
        onClick={start}
      >
        <span aria-hidden="true">N</span>
        <span>네이버로 계속하기</span>
      </a>
      <TermsNotice
        className={styles.terms}
        prefix="계속하면 "
        termsLabel="이용약관"
        conjunction="과 "
        privacyLabel="개인정보 처리방침"
        suffix="에 동의하는 것으로 봐요."
        renderLink={({ href, className, children }) => (
          <Link href={href} className={className}>
            {children}
          </Link>
        )}
      />
    </StepLayout>
  );
}
