// 👤 담당: C — NeighborhoodSearch 개발용 미리보기
'use client';

import { useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import { Button, SnackbarHost } from '@gilnyang/ui';

import {
  NeighborhoodSearch,
  type NeighborhoodRegion,
  type NeighborhoodSearchMode,
} from '../../../components/NeighborhoodSearch';
import * as styles from './page.css';

const MODES: NeighborhoodSearchMode[] = ['select-1-or-2', 'change-one', 'add-second'];
/** 중복 표시 확인용: 연남동을 이미 1번 동네로 가진 것으로 본다. */
const EXISTING = [{ regionCode: '1144012400', slot: 1 as const }];

export function NeighborhoodSearchPreviewClient() {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<NeighborhoodSearchMode>('select-1-or-2');
  const [result, setResult] = useState<NeighborhoodRegion[] | null>(null);

  const login = async () => {
    await fetch('/api/v1/dev/login-as', { method: 'POST' });
    await queryClient.resetQueries();
  };

  return (
    <main className={styles.page}>
      <h1>NeighborhoodSearch</h1>
      <div className={styles.row}>
        <Button size="md" variant="neutral" onClick={() => void login()}>
          시험 로그인
        </Button>
        {MODES.map((value) => (
          <Button
            key={value}
            size="md"
            variant={value === mode ? 'primary' : 'secondary'}
            onClick={() => {
              setMode(value);
              setResult(null);
            }}
          >
            {value}
          </Button>
        ))}
      </div>
      <div className={styles.phone}>
        <NeighborhoodSearch key={mode} mode={mode} existing={EXISTING} onConfirm={setResult} />
      </div>
      <pre className={styles.result}>onConfirm: {JSON.stringify(result)}</pre>
      <SnackbarHost />
    </main>
  );
}
