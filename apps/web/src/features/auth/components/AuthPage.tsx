// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 화면 조합
// 📍 이 파일: apps/web/src/features/auth/components/AuthPage.tsx
// 🔨 상태: 구현(2026-12-22) — 로그인 ⓪ · 실패 ⓪-1 · 탈퇴 후 14일 가입 차단 ⓪-2 (같은 화면 + 스낵바)
// 🔗 협력 및 연결 — AuthPage.css.ts, SocialLoginButton.tsx, ../constants.ts,
//    ../hooks/{useLoginErrorNotice,useRedirectIfLoggedIn,useSocialLoginStart}.ts,
//    @gilnyang/ui(TermsNotice·스낵바), login/page.tsx(Suspense로 감싸서 호출)
// 📚 근거 — 01 §4.1·§6.2(소셜 로그인은 서버가 콜백 처리, 성공 후 항상 홈), Figma ⓪ `73:2` · ⓪-1 `222:322` · ⓪-2 `384:607`
//
// 동작 요약
//   - 카카오·네이버 버튼은 서버 주소(/api/v1/auth/oauth/…/login)로 이동해요. 로그인이 끝나면 서버가 홈(/)으로 보내요.
//   - 실패·취소로 돌아오면 주소의 ?error= 값을 읽어 스낵바를 띄우고 주소를 /login 으로 정리해요(useLoginErrorNotice).
//   - 이미 로그인한 사용자가 들어오면 홈으로 보내요(useRedirectIfLoggedIn, 사용자 결정 2026-12-22).
//   - 수호집사 인증 시작하기는 위저드 시작 화면으로 가요(주소는 constants.ts, 임시).
// ⚠️ 약관 안내 문구는 Figma 그대로의 임시 문구예요(법률 검토 전).
'use client';

import { useState, type PointerEvent } from 'react';
import clsx from 'clsx';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeftIcon } from '@heroicons/react/24/outline';

import { TermsNotice } from '@gilnyang/ui';

import { GUARDIAN_WIZARD_START_PATH, HOME_PATH } from '../constants';
import { useLoginErrorNotice } from '../hooks/useLoginErrorNotice';
import { useRedirectIfLoggedIn } from '../hooks/useRedirectIfLoggedIn';
import { useSocialLoginStart } from '../hooks/useSocialLoginStart';
import * as styles from './AuthPage.css';
import { SocialLoginButton } from './SocialLoginButton';

// 수호집사 버튼을 누른 위치를 CSS 변수로 넘겨요. CSS가 그 지점에서부터 브랜드 색을 번지게 그려요.
const FILL_VAR_X = fillVarName(styles.fillOriginX);
const FILL_VAR_Y = fillVarName(styles.fillOriginY);

function fillVarName(cssVar: string): string {
  // createVar가 주는 값은 `var(--이름)` 모양이라 안의 `--이름`만 꺼내요.
  return cssVar.slice(4, -1);
}

function setFillOrigin(event: PointerEvent<HTMLElement>) {
  const target = event.currentTarget;
  const rect = target.getBoundingClientRect();
  target.style.setProperty(FILL_VAR_X, `${event.clientX - rect.left}px`);
  target.style.setProperty(FILL_VAR_Y, `${event.clientY - rect.top}px`);
}

export function AuthPage() {
  const router = useRouter();
  const { isRedirecting, startRedirect } = useSocialLoginStart();
  // 로고를 누르면 true로 바꿔 튀는 애니메이션을 재생하고, 끝나면 false로 돌려 다시 누를 수 있게 해요.
  const [isLogoBouncing, setIsLogoBouncing] = useState(false);
  // 수호집사 버튼을 누르고 있는 동안 true. 손가락을 떼거나 벗어나면 바로 false로 돌려요.
  const [isGuardianPressed, setIsGuardianPressed] = useState(false);

  useLoginErrorNotice();
  const { isChecking } = useRedirectIfLoggedIn();

  // 이 사이트 안에 이전 화면이 있으면 돌아가고, 없으면(주소를 바로 연 경우) 홈으로 가요.
  // 브라우저 Navigation API의 canGoBack은 같은 사이트의 기록만 세어서, 바로 연 탭에서 다른 사이트로 나가는 걸 막아요.
  // 지원하지 않는 브라우저는 history.length로 대신 판단해요(이때는 다른 사이트 기록도 세므로 덜 정확해요).
  const handleBack = () => {
    const canGoBack =
      typeof window.navigation !== 'undefined'
        ? window.navigation.canGoBack
        : window.history.length > 1;
    if (canGoBack) router.back();
    else router.push(HOME_PATH);
  };

  return (
    <main className={isChecking ? styles.rootChecking : styles.root}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.backButton}
          aria-label="뒤로 가기"
          onClick={handleBack}
        >
          <ChevronLeftIcon className={styles.backIcon} strokeWidth={2} aria-hidden="true" />
        </button>
      </header>

      <section className={styles.hero}>
        <p className={styles.eyebrow}>"길 위에 작은 이웃에게 건네는"</p>
        <h1 className={styles.title}>매일의 안부</h1>
        <Image
          src="/images/login-logo.png"
          alt=""
          width={164}
          height={164}
          priority
          className={clsx(styles.logo, isLogoBouncing && styles.logoBouncing)}
          onClick={() => setIsLogoBouncing(true)}
          onAnimationEnd={() => setIsLogoBouncing(false)}
        />
        {/* 브랜드 글꼴(Jalnan 2)은 이 워드마크에만 써요 */}
        <p className={styles.wordmark}>길냥</p>
        <p className={styles.description}>
          동네 냥이 카드를 수집하고
          <br />
          따뜻한 발도장 응원을 남겨보세요!
        </p>
      </section>

      <div className={styles.socialButtons}>
        <SocialLoginButton provider="kakao" disabled={isRedirecting} onStart={startRedirect} />
        <SocialLoginButton provider="naver" disabled={isRedirecting} onStart={startRedirect} />
      </div>

      <div className={styles.divider} aria-hidden="true">
        <span className={styles.dividerLine} />
        <span className={styles.dividerText}>or</span>
        <span className={styles.dividerLine} />
      </div>

      <p className={styles.guardianQuestion}>초대 코드가 있으신가요?</p>
      <Link
        href={GUARDIAN_WIZARD_START_PATH}
        className={clsx(styles.guardianButton, isGuardianPressed && styles.guardianFilling)}
        onPointerDown={(event) => {
          // 마우스 오른쪽 버튼 등은 제외하고, 주 버튼(왼쪽 클릭·터치)만
          if (event.button !== 0) return;
          setFillOrigin(event);
          setIsGuardianPressed(true);
        }}
        onPointerLeave={() => setIsGuardianPressed(false)}
        onPointerCancel={() => setIsGuardianPressed(false)}
      >
        <span className={styles.guardianLabel}>수호집사 인증 시작하기</span>
      </Link>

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
    </main>
  );
}
