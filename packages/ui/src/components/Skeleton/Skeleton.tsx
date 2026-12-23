// 담당 E · 정책 00 §4.3, 05 §3.3. ㊻의 목록 모양은 각 화면이 조합한다.
import type { CSSProperties } from 'react';
import clsx from 'clsx';

import { vars } from '@gilnyang/theme';

import * as styles from './Skeleton.css';

export interface SkeletonProps {
  variant?: 'rect' | 'circle' | 'text';
  width?: CSSProperties['width'];
  height?: CSSProperties['height'];
  radius?: keyof typeof vars.radius;
  className?: string;
}

/**
 * rect의 기본 높이 100%는 부모 높이가 정해져 있어야 한다. 그 외에는 height를 전달한다.
 * circle은 width를 지름으로 사용한다. 로딩 안내는 상위 목록에서 한 번만 제공한다.
 */
export function Skeleton({ variant = 'rect', width, height, radius, className }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={clsx(styles.block, styles.shape[variant], className)}
      style={{
        width,
        height: variant === 'circle' ? undefined : height,
        borderRadius: radius ? vars.radius[radius] : undefined,
      }}
    />
  );
}
