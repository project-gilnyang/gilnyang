'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 개발 전용 CatCard 미리보기
// 📍 이 파일: apps/web/src/app/ui-preview/cat-card/CatCardPreviewClient.tsx
// 🔨 상태: 렌더링 확인용. API·DB 연결 없음. `@gilnyang/cat-card`의 목업 데이터를 그대로 보여 준다.
//   목업은 누끼 · AI 배경 주소가 비어 있어 사진 자리에 `#F3F4F5` + `🐱`이 보인다.
// ══════════════════════════════════════════════════════════════
import { useState } from 'react';
import { CAT_CARD_MOCKS, CatCard, CatCardArt } from '@gilnyang/cat-card';
import { Button } from '@gilnyang/ui';
import '@gilnyang/theme';

import * as styles from './page.css';
import { RealCardSection } from './RealCardSection';

const LABELS: Record<keyof typeof CAT_CARD_MOCKS, string> = {
  sun: '햇살 · 일반',
  forest: '풀숲 · 현장인증 없음 · 귀컷 없음',
  water: '물가 · 안부 없음',
  moon: '달빛 · 귀컷 확인 불가',
  rare: '레어',
  longName: '레어 · 긴 이름 · 긴 동네 · 긴 닉네임 · 안부 3줄 넘침',
  withdrawn: '탈퇴 작성자 · 2027년 발급',
};

export function CatCardPreviewClient() {
  const [popular, setPopular] = useState(true);
  const [pressed, setPressed] = useState<string | null>(null);

  return (
    <main className={styles.page}>
      <header>
        <h1>CatCard 미리보기</h1>
        <p>개발 환경 전용 페이지입니다. API 또는 DB를 호출하지 않습니다.</p>
      </header>

      <RealCardSection />

      <section className={styles.section} aria-labelledby="cards-title">
        <h2 id="cards-title">카드 전체 (`㊺` · `④` · 어드민 A6)</h2>
        <div className={styles.row}>
          <Button variant="secondary" onClick={() => setPopular((v) => !v)}>
            {popular ? '인기 배지 끄기' : '인기 배지 켜기'}
          </Button>
          <p className={styles.status} aria-live="polite">
            {pressed ? `누른 카드: ${pressed}` : '카드를 누르면 여기에 표시됩니다.'}
          </p>
        </div>
        <div className={styles.row}>
          {(Object.keys(CAT_CARD_MOCKS) as (keyof typeof CAT_CARD_MOCKS)[]).map((key) => {
            const card = CAT_CARD_MOCKS[key];
            return (
              <div key={key} className={styles.cardSlot}>
                <CatCard
                  card={card}
                  popularBadge={popular && key === 'sun'}
                  onPressCard={() => setPressed(`${card.name} (NO. ${card.catalogNo})`)}
                />
                <p className={styles.label}>{LABELS[key]}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="art-title">
        <h2 id="art-title">사진 영역만 (`⑤` · `㉝` · `㉓`)</h2>
        <div className={styles.row}>
          <div className={styles.artLarge}>
            <CatCardArt card={CAT_CARD_MOCKS.sun} />
          </div>
          <div className={styles.artSmall}>
            <CatCardArt card={CAT_CARD_MOCKS.moon} />
          </div>
        </div>
      </section>
    </main>
  );
}
