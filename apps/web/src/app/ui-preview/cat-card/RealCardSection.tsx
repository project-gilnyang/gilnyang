'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 개발 전용 CatCard 미리보기: 실제 카드 불러오기
// 📍 이 파일: apps/web/src/app/ui-preview/cat-card/RealCardSection.tsx
// 🔨 상태: 카드 id로 `GET /api/v1/cats/:catId`를 불러 CatCard에 그대로 넣는다(로컬 서버 4000 필요, next rewrites 경유).
//   실제 누끼 · AI 배경을 확인하는 용도. "레어로 보기"는 화면에서만 바꾸며 DB는 그대로다.
//   미리보기 전용이라 공용 axios(A) 대신 fetch를 쓴다.
// ══════════════════════════════════════════════════════════════
import { type FormEvent, useState } from 'react';
import { CatCard, CatCardArt, type CatCardData } from '@gilnyang/cat-card';
import { Button } from '@gilnyang/ui';

import * as styles from './page.css';

type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'done'; card: CatCardData };

export function RealCardSection() {
  const [catId, setCatId] = useState('');
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [asRare, setAsRare] = useState(false);

  const load = async (event: FormEvent) => {
    event.preventDefault();
    const id = Number(catId);
    if (!Number.isInteger(id) || id <= 0) {
      setState({ kind: 'error', message: '카드 id는 1 이상의 정수로 넣어 주세요.' });
      return;
    }
    setState({ kind: 'loading' });
    try {
      const res = await fetch(`/api/v1/cats/${id}`, { credentials: 'include' });
      if (!res.ok) {
        setState({ kind: 'error', message: `불러오지 못했어요 (HTTP ${res.status}).` });
        return;
      }
      setState({ kind: 'done', card: (await res.json()) as CatCardData });
    } catch {
      setState({
        kind: 'error',
        message: '서버에 연결하지 못했어요. 로컬 서버(4000)가 켜져 있는지 확인해 주세요.',
      });
    }
  };

  const card =
    state.kind === 'done' ? { ...state.card, isRare: asRare || state.card.isRare } : null;

  return (
    <section className={styles.section} aria-labelledby="real-title">
      <h2 id="real-title">실제 카드 불러오기 (로컬 서버 필요)</h2>
      <form className={styles.row} onSubmit={load}>
        <label className={styles.label}>
          카드 id{' '}
          <input
            className={styles.input}
            inputMode="numeric"
            value={catId}
            onChange={(e) => setCatId(e.target.value)}
            placeholder="예: 63"
          />
        </label>
        <Button type="submit" disabled={state.kind === 'loading'}>
          {state.kind === 'loading' ? '불러오는 중' : '불러오기'}
        </Button>
        <Button type="button" variant="secondary" onClick={() => setAsRare((v) => !v)}>
          {asRare ? '원래대로 보기' : '레어로 보기 (화면만)'}
        </Button>
      </form>
      {state.kind === 'error' && (
        <p className={styles.status} role="alert">
          {state.message}
        </p>
      )}
      {card && (
        <div className={styles.row}>
          <div className={styles.cardSlot}>
            <CatCard card={card} />
            <p className={styles.label}>
              id {card.id} · {card.isRare ? '레어' : '일반'}
            </p>
          </div>
          <div className={styles.artLarge}>
            <CatCardArt card={card} />
          </div>
        </div>
      )}
    </section>
  );
}
