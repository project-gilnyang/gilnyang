// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 공용 UI 컴포넌트
// 📍 이 파일: packages/ui/src/components/ErrorState/ErrorState.tsx
// 🔨 상태: 구현(2026-12-22). 불러오기 실패 ㊽(오프라인 포함). 문구는 정책 고정값.
// 🔗 협력 및 연결 — ErrorState.css.ts, index.ts, Button(loading으로 연타 방지), apps/web app/error.tsx
// 📚 근거 — 00 §4.3 · 05 §3.3(`😿 불러오지 못했어요` + `다시 시도` ㊽), 05 §3.2(버튼 · 이모지 규칙).
//
// - 다시 시도는 onRetry로 받는다. 함수를 받으므로 클라이언트 컴포넌트에서 쓴다.
// - retrying이 true면 버튼이 loading(비활성 + 스피너)이라 다시 누를 수 없다(중복 요청 방지).
// - role="alert"로 화면 낭독기가 실패를 알린다.
import clsx from 'clsx';

import { Button } from '../Button';
import * as styles from './ErrorState.css';

/** 정책 ㊽ 고정 문구 */
const TITLE = '😿 불러오지 못했어요';
const RETRY_LABEL = '다시 시도';

export interface ErrorStateProps {
  /** `다시 시도`를 누르면 부릅니다. */
  onRetry: () => void;
  /** 다시 불러오는 중이면 true. 버튼이 loading 상태가 되어 연타를 막습니다. 기본값은 false입니다. */
  retrying?: boolean;
  /** 바깥에 추가할 CSS 클래스입니다. 위치 · 바깥 여백은 쓰는 화면에서 정합니다. */
  className?: string;
}

/**
 * 불러오기 실패 상태입니다(㊽). 문구는 바꿀 수 없습니다.
 *
 * @example TanStack Query
 * ```tsx
 * const { isError, refetch, isFetching } = useGetCatsMine();
 * if (isError) return <ErrorState onRetry={() => void refetch()} retrying={isFetching} />;
 * ```
 */
export function ErrorState({ onRetry, retrying = false, className }: ErrorStateProps) {
  return (
    <div role="alert" className={clsx(styles.root, className)}>
      <p className={styles.title}>{TITLE}</p>
      <div className={styles.action}>
        <Button
          type="button"
          variant="secondary"
          loading={retrying}
          onClick={() => {
            if (!retrying) onRetry();
          }}
        >
          {RETRY_LABEL}
        </Button>
      </div>
    </div>
  );
}
