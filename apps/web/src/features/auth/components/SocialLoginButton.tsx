// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 카카오·네이버 로그인 버튼
// 📍 이 파일: apps/web/src/features/auth/components/SocialLoginButton.tsx
// 🔨 상태: 구현(2026-12-22)
// 🔗 협력 및 연결 — AuthPage.tsx가 두 번 써요. 스타일은 SocialLoginButton.css.ts, 주소는 constants.ts.
// 📚 근거 — 01 §6.2(서버가 콜백을 처리하는 GET 로그인 시작 주소), Figma ⓪ `73:2`
// ══════════════════════════════════════════════════════════════
//
// 왜 Link나 router.push가 아니라 일반 <a href> 인가요?
//   이 주소(`/api/v1/auth/oauth/…/login`)는 화면(페이지)이 아니라 서버 API예요. 서버가 임시 쿠키를 심고
//   카카오·네이버로 302 이동시켜요. next/link는 화면을 미리 불러오려고(prefetch) 이 주소를 미리 호출해서
//   로그인을 누르지도 않았는데 임시 쿠키가 생길 수 있어요. 일반 <a>는 미리 호출하지 않고 브라우저가 그대로 이동해요.
import type { MouseEvent } from 'react';
import clsx from 'clsx';

import { getSocialLoginPath, type SocialProvider } from '../constants';
import * as styles from './SocialLoginButton.css';

interface SocialLoginButtonProps {
  provider: SocialProvider;
  /** true면 다시 누를 수 없어요(이미 이동 중). */
  disabled: boolean;
  /** 누르는 순간 불러요. 부모가 "이동 중" 상태로 바꿔요. */
  onStart: () => void;
}

export function SocialLoginButton({ provider, disabled, onStart }: SocialLoginButtonProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    onStart();
  };

  return (
    <a
      href={getSocialLoginPath(provider)}
      className={clsx(styles.base, styles.provider[provider], disabled && styles.disabled)}
      aria-disabled={disabled || undefined}
      onClick={handleClick}
    >
      {provider === 'kakao' ? (
        '카카오로 3초만에 시작하기'
      ) : (
        <>
          {/* 네이버 로고 글자 N은 장식이라 화면 읽기 프로그램은 건너뛰어요 */}
          <span aria-hidden="true">N</span>
          <span>네이버로 시작하기</span>
        </>
      )}
    </a>
  );
}
