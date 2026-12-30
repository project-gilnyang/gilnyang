// 담당 E · A2 상태 필터와 닉네임 검색
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useCharLimit } from '@gilnyang/ui';
import {
  changeFilter,
  SEARCH_MAX,
  type ListParams,
  type Navigate,
} from '../utils/application-params';
import { statusLabel } from '../utils/application-status';
import * as styles from './GuardianApplicationsPage.css';

interface Props {
  params: ListParams;
  navigate: Navigate;
  pendingCount?: number;
}
export function GuardianApplicationsToolbar({ params, navigate, pendingCount }: Props) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? params.q ?? '';
  const [composing, setComposing] = useState(false);
  const { inputProps } = useCharLimit({ max: SEARCH_MAX, value: text, onChange: setDraft });
  // 느린 응답이 입력 중인 글자를 덮지 않도록 뒤로·앞으로 이동할 때만 URL로 복원한다.
  useEffect(() => {
    const restore = () => setDraft(null);
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);
  const search = useEffectEvent(() => {
    const next = changeFilter(params.status, text);
    if (next.q !== params.q) navigate(next, 'replace');
  });
  useEffect(() => {
    if (draft === null || composing || (text.trim() || undefined) === params.q) return;
    timerRef.current = setTimeout(() => search(), 300);
    return () => clearTimeout(timerRef.current);
  }, [draft, composing, text, params.q]);
  return (
    <div className={styles.toolbar}>
      <div className={styles.group} role="group" aria-label="상태 필터">
        {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as const).map((status) => (
          <button
            type="button"
            className={styles.filter}
            aria-pressed={params.status === status}
            key={status}
            onClick={() => {
              clearTimeout(timerRef.current);
              navigate(changeFilter(status, text), 'push');
            }}
          >
            {status === 'ALL' ? '전체' : statusLabel[status]}
            {status === 'PENDING' &&
              pendingCount !== undefined &&
              ' ' + pendingCount.toLocaleString('ko-KR')}
          </button>
        ))}
      </div>
      <input
        {...inputProps}
        type="search"
        className={styles.search}
        aria-label="닉네임 검색"
        placeholder="닉네임 검색"
        onCompositionStart={(event) => {
          inputProps.onCompositionStart(event);
          setComposing(true);
        }}
        onCompositionEnd={(event) => {
          inputProps.onCompositionEnd(event);
          setComposing(false);
        }}
      />
    </div>
  );
}
