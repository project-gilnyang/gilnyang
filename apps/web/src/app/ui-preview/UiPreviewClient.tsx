'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 개발 전용 공통 Button 미리보기
// 📍 이 파일: apps/web/src/app/ui-preview/UiPreviewClient.tsx
// 🔨 상태: 로컬 렌더링 및 인터랙션 확인용. API·DB 연결 없음.
// ══════════════════════════════════════════════════════════════
import { useRef, useState } from 'react';

import { Button, type ButtonVariant } from '@gilnyang/ui';
import '@gilnyang/theme';

import * as styles from './page.css';

const variants: ButtonVariant[] = [
  'primary',
  'secondary',
  'neutral',
  'danger',
  'positive',
  'dangerSubtle',
];

export function UiPreviewClient() {
  const [clickCount, setClickCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const focusRef = useRef<HTMLButtonElement>(null);

  return (
    <main className={styles.page}>
      <header>
        <h1>공통 Button 미리보기</h1>
        <p>개발 환경 전용 페이지입니다. API 또는 DB를 호출하지 않습니다.</p>
      </header>

      <section className={styles.section} aria-labelledby="variants-title">
        <h2 id="variants-title">Variant · web</h2>
        <div className={styles.row}>
          {variants.map((variant) => (
            <Button key={variant} variant={variant}>
              {variant}
            </Button>
          ))}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="sizes-title">
        <h2 id="sizes-title">크기 및 appearance</h2>
        <div className={styles.row}>
          <Button size="md">web md · 44px</Button>
          <Button size="lg">web lg · 52px</Button>
          <Button appearance="admin" size="md">
            admin md · 44px
          </Button>
          <Button appearance="admin" size="lg">
            admin lg · 52px
          </Button>
          <Button fullWidth>fullWidth</Button>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="states-title">
        <h2 id="states-title">disabled · loading</h2>
        <div className={styles.row}>
          <Button disabled>disabled</Button>
          <Button loading>children 유지</Button>
          <Button loading loadingText="저장 중…">
            저장하기
          </Button>
          <Button
            loading={loading}
            loadingText="처리 중…"
            onClick={() => setClickCount((n) => n + 1)}
          >
            중복 클릭 방지 확인
          </Button>
        </div>
        <div className={styles.controls}>
          <Button variant="secondary" onClick={() => setLoading((value) => !value)}>
            {loading ? 'Loading 끄기' : 'Loading 켜기'}
          </Button>
          <Button variant="secondary" onClick={() => setClickCount(0)}>
            횟수 초기화
          </Button>
          <output className={styles.status} aria-live="polite">
            클릭 횟수: {clickCount} · loading 버튼은 disabled 상태라 클릭되지 않아야 합니다.
          </output>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="layout-title">
        <h2 id="layout-title">부모 flex 배치 · className</h2>
        <div className={styles.modalActions}>
          <Button variant="secondary" fullWidth>
            취소
          </Button>
          <Button fullWidth>진행하기</Button>
        </div>
        <div className={styles.row}>
          <Button className={styles.customClass}>외부 className</Button>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="keyboard-title">
        <h2 id="keyboard-title">ref 및 키보드</h2>
        <div className={styles.row}>
          <Button ref={focusRef}>ref 대상 버튼</Button>
          <Button variant="secondary" onClick={() => focusRef.current?.focus()}>
            ref 버튼에 focus
          </Button>
        </div>
        <p>
          Tab으로 버튼을 이동하고 Enter 또는 Space로 활성화하세요. 포커스 링은 Tab 이동 시
          확인합니다.
        </p>
      </section>

      <section className={styles.section} aria-labelledby="motion-title">
        <h2 id="motion-title">Hover · active · reduced motion</h2>
        <p>
          버튼 위에 포인터를 올리거나 누른 상태를 확인하세요. OS의 동작 줄이기 설정으로 스피너도
          확인합니다.
        </p>
        <Button loading loadingText="동작 줄이기 설정 확인">
          확인
        </Button>
      </section>
    </main>
  );
}
