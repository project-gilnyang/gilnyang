// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 공용 UI 컴포넌트
// 📍 이 파일: packages/ui/src/components/EmptyState/EmptyState.tsx
// 🔨 상태: 구현(2026-12-22). 빈 목록 상태. 문구는 모두 쓰는 화면에서 받는다(기본 문구 없음).
// 🔗 협력 및 연결 — EmptyState.css.ts, index.ts, Button(action에 넣어 씀)
// 📚 근거 — 05 §3.3(빈 목록: 화면별 문구), 00 §4.3, 05 §3.2(장식 이모지는 라벨 맨 앞 1개 + 공백).
//
// - 상태가 없어 Server Component에서도 쓸 수 있다.
// - 목록 자리에 보이는 정적 내용이라 role="status"를 붙이지 않는다.
import type { ReactNode } from 'react';
import clsx from 'clsx';

import * as styles from './EmptyState.css';

export interface EmptyStateProps {
  /** 제목. 필수이며 기본 문구가 없습니다. 장식 이모지는 맨 앞 1개 + 공백으로 넣습니다. */
  title: ReactNode;
  /** 제목 아래 설명입니다. */
  description?: ReactNode;
  /** 설명 아래 동작입니다. 예: `<Button>` */
  action?: ReactNode;
  /** 바깥에 추가할 CSS 클래스입니다. 위치 · 바깥 여백은 쓰는 화면에서 정합니다. */
  className?: string;
}

/**
 * 빈 목록 상태입니다. 화면마다 다른 문구를 넘깁니다.
 *
 * @example
 * ```tsx
 * import { Button, EmptyState } from '@gilnyang/ui';
 *
 * <EmptyState
 *   title="[화면별 확정 문구]"
 *   description="[설명]"
 *   action={<Button variant="secondary">[동작]</Button>}
 * />
 * ```
 */
export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div className={clsx(styles.root, className)}>
      <p className={styles.title}>{title}</p>
      {description ? <p className={styles.description}>{description}</p> : null}
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}
