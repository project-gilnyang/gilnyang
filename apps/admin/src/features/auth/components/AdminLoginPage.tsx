// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 로그인 화면 `A1`
// 📍 이 파일: apps/admin/src/features/auth/components/AdminLoginPage.tsx
// 🔨 상태: 구현(2026-12-23) — Figma `A1 로그인` 644:686
// 🔗 협력 및 연결 — AdminLoginPage.css.ts, hooks/useAdminLogin.ts, hooks/useRedirectIfLoggedIn.ts, packages/ui Button(admin·lg)
// 📚 근거 — 01 §7.1, 06 §8.2(`POST /auth/login`)
// ══════════════════════════════════════════════════════════════
//
// 🧭 화면 구성 (위에서 아래로)
//   `길냥` 로고 + `어드민` 칩 / 안내 문구 / 이메일 입력 / 비밀번호 입력(+ 오류 문구) / 로그인 버튼
//
// 상태와 동작은 두 훅이 맡고, 이 파일은 화면을 그리기만 해요.
//   useRedirectIfLoggedIn : 이미 로그인한 운영자면 홈으로 보내요(확인하는 동안은 화면을 숨겨요)
//   useAdminLogin         : 입력값·제출·오류 문구
// 버튼은 공통 `Button`(`appearance="admin"`, `size="lg"` = 높이 52·모서리 10·글자 15)이에요.
'use client';

import { useId } from 'react';

import { Button } from '@gilnyang/ui';

import { useAdminLogin } from '../hooks/useAdminLogin';
import { useRedirectIfLoggedIn } from '../hooks/useRedirectIfLoggedIn';
import * as styles from './AdminLoginPage.css';

export function AdminLoginPage() {
  const { isChecking } = useRedirectIfLoggedIn();
  const {
    email,
    password,
    errorMessage,
    canSubmit,
    isSubmitting,
    handleEmailChange,
    handlePasswordChange,
    handleSubmit,
  } = useAdminLogin();

  // 라벨과 입력창을 연결하는 id예요(라벨을 눌러도 입력창에 커서가 가요).
  const emailId = useId();
  const passwordId = useId();
  const errorId = useId();
  const hasError = errorMessage !== null;

  return (
    <main className={isChecking ? styles.rootChecking : styles.root}>
      <div className={styles.card}>
        <div className={styles.head}>
          <div className={styles.logoRow}>
            <h1 className={styles.logo}>길냥</h1>
            <span className={styles.chip}>어드민</span>
          </div>
          <p className={styles.description}>운영자 계정으로 로그인해 주세요.</p>
        </div>

        {/* noValidate: 이메일 형식 검사는 브라우저 말풍선이 아니라 서버 응답(같은 실패 문구)으로 통일해요. */}
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <div className={styles.field}>
            <label className={styles.label} htmlFor={emailId}>
              이메일
            </label>
            <input
              id={emailId}
              className={styles.input}
              type="email"
              name="email"
              autoComplete="username"
              placeholder="admin@gilnyang.com"
              value={email}
              onChange={handleEmailChange}
              aria-invalid={hasError}
              readOnly={isSubmitting}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor={passwordId}>
              비밀번호
            </label>
            <input
              id={passwordId}
              className={styles.input}
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="비밀번호"
              value={password}
              onChange={handlePasswordChange}
              aria-invalid={hasError}
              aria-describedby={hasError ? errorId : undefined}
              readOnly={isSubmitting}
            />
            {hasError && (
              <p id={errorId} className={styles.errorMessage} role="alert">
                {errorMessage}
              </p>
            )}
          </div>

          <Button
            type="submit"
            appearance="admin"
            size="lg"
            fullWidth
            loading={isSubmitting}
            disabled={!canSubmit}
          >
            로그인
          </Button>
        </form>
      </div>
    </main>
  );
}
