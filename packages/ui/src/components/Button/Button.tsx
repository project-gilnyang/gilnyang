// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 공용 UI 컴포넌트
// 📍 이 파일: packages/ui/src/components/Button/Button.tsx
// 🔨 상태: 공통 Button 구현 — 정책 00 §4.2, 05 §3.2·§3.3, 07 §4.5 기준.
// 🔗 협력 및 연결 — Button.css.ts, packages/theme, 앱별 제출 상태.
// ══════════════════════════════════════════════════════════════
import type { ComponentPropsWithRef } from 'react';
import clsx from 'clsx';

import { button, spinner } from './Button.css';

/** 주요 동작(primary), 보조·취소(secondary), 중립(neutral), 위험(danger), 긍정(positive), 약한 위험(dangerSubtle)입니다. */
export type ButtonVariant =
  'primary' | 'secondary' | 'neutral' | 'danger' | 'positive' | 'dangerSubtle';

/** 크기입니다. md는 44px, lg는 52px입니다. */
export type ButtonSize = 'md' | 'lg';

/** 화면 스타일입니다. web은 사용자 앱, admin은 관리자에 사용합니다. */
export type ButtonAppearance = 'web' | 'admin';

/**
 * Native button 속성과 ref를 포함하는 공통 버튼 Props입니다.
 */
export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  /** 버튼 스타일. 기본값은 primary입니다. */
  variant?: ButtonVariant;

  /** 높이 크기. md는 44px, lg는 52px이며 기본값은 lg입니다. */
  size?: ButtonSize;

  /** 화면 스타일. web 또는 admin이며 기본값은 web입니다. */
  appearance?: ButtonAppearance;

  /** 부모 너비를 채웁니다. 기본값은 false입니다. */
  fullWidth?: boolean;

  /** 처리 중 버튼을 비활성화하고 스피너를 표시합니다. 기본값은 false입니다. */
  loading?: boolean;
  /** 로딩 중 children 대신 표시할 문구입니다. 생략하면 children을 유지합니다. */
  loadingText?: string;
}

/**
 * 사용자 앱과 관리자에서 함께 사용하는 native button 컴포넌트입니다.
 *
 * @remarks
 * 기본은 사용자 앱의 web/lg 버튼입니다. 관리자 패널 동작은 admin/md를 사용합니다.
 * 폼 제출에는 type="submit"을 명시하고, 모달 버튼은 부모 flex/grid와 fullWidth로 배치합니다.
 *
 * @example 기본·취소·삭제 버튼
 * ```tsx
 * import { Button } from '@gilnyang/ui';
 *
 * <Button>등록하기</Button>
 * <Button variant="secondary">취소</Button>
 * <Button variant="danger">삭제하기</Button>
 * ```
 *
 * @example 관리자 및 모달 배치
 * ```tsx
 * <Button appearance="admin" size="md">수정하기</Button>
 * <div className="modalActions">
 *   <Button variant="secondary" fullWidth>취소</Button>
 *   <Button fullWidth>진행하기</Button>
 * </div>
 * ```
 *
 * @example 전체 너비 로그인과 폼 제출 로딩
 * ```tsx
 * <Button fullWidth>로그인</Button>
 * <Button type="submit" loading={isPending} loadingText="저장 중…">
 *   저장하기
 * </Button>
 * ```
 */
export function Button({
  variant = 'primary',
  size = 'lg',
  appearance = 'web',
  fullWidth = false,
  disabled = false,
  loading = false,
  loadingText,
  children,
  className,
  type = 'button',
  ...buttonProps
}: ButtonProps) {
  // loading의 실제 disabled 동작과 일반 disabled의 시각 스타일을 구분합니다.
  const isDisabled = disabled || loading;

  return (
    <button
      {...buttonProps}
      type={type}
      className={clsx(
        button({ variant, size, appearance, fullWidth, disabled: isDisabled && !loading, loading }),
        className,
      )}
      disabled={isDisabled}
      aria-busy={loading || undefined}
    >
      {loading && <span className={spinner} aria-hidden="true" />}
      {loading && loadingText ? loadingText : children}
    </button>
  );
}
