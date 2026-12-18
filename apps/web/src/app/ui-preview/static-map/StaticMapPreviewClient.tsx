'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 개발 전용 StaticMap 미리보기
// 📍 이 파일: apps/web/src/app/ui-preview/static-map/StaticMapPreviewClient.tsx
// 🔨 상태: 렌더링 확인용. API·DB 연결 없음. 카카오 키(NEXT_PUBLIC_KAKAO_MAP_KEY)가 필요하다.
// ══════════════════════════════════════════════════════════════
import { useState } from 'react';
import { StaticMap } from '@gilnyang/map';
import { Button } from '@gilnyang/ui';
import '@gilnyang/theme';

import * as styles from './page.css';

const PLACES = [
  { id: 'seoul', label: '서울시청', lat: 37.5663, lng: 126.9779 },
  { id: 'gangnam', label: '강남역', lat: 37.4979, lng: 127.0276 },
  { id: 'busan', label: '부산역', lat: 35.1151, lng: 129.0422 },
] as const;

const LEVELS = [1, 3, 5, 7] as const;

export function StaticMapPreviewClient() {
  const [placeId, setPlaceId] = useState<(typeof PLACES)[number]['id']>('seoul');
  const [level, setLevel] = useState<number>(3);
  const place = PLACES.find(({ id }) => id === placeId) ?? PLACES[0];

  return (
    <main className={styles.page}>
      <header>
        <h1>StaticMap 미리보기</h1>
        <p>개발 환경 전용 페이지입니다. API 또는 DB를 호출하지 않습니다.</p>
      </header>

      <section className={styles.section} aria-labelledby="interactive-title">
        <h2 id="interactive-title">좌표·확대 수준 바꾸기</h2>
        <div className={styles.row}>
          {PLACES.map(({ id, label }) => (
            <Button
              key={id}
              variant={id === placeId ? 'primary' : 'secondary'}
              onClick={() => setPlaceId(id)}
            >
              {label}
            </Button>
          ))}
        </div>
        <div className={styles.row}>
          {LEVELS.map((value) => (
            <Button
              key={value}
              variant={value === level ? 'primary' : 'secondary'}
              onClick={() => setLevel(value)}
            >
              level {value}
            </Button>
          ))}
        </div>
        <output className={styles.status} aria-live="polite">
          {place.label} ({place.lat}, {place.lng}) · level {level} (숫자가 작을수록 가까이)
        </output>
        <div className={styles.mapBox}>
          <StaticMap lat={place.lat} lng={place.lng} level={level} />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="size-title">
        <h2 id="size-title">크기는 부모가 정한다</h2>
        <p className={styles.note}>
          StaticMap은 부모 영역을 100%로 채웁니다. 부모에 높이를 주지 않으면 높이가 0입니다.
        </p>
        <div className={styles.smallBox}>
          {/* onClick 없음: 눌러도 아무 일 없어야 한다 (카카오맵으로 안 넘어감) */}
          <StaticMap lat={PLACES[0].lat} lng={PLACES[0].lng} ariaLabel="작은 지도 미리보기" />
        </div>
        <div className={styles.wideBox}>
          {/* onClick 있음: 칩이 보이고, 누르면 알림이 떠야 한다 */}
          <StaticMap
            lat={PLACES[1].lat}
            lng={PLACES[1].lng}
            ariaLabel="넓은 지도 미리보기"
            actionLabel="위치 바꾸기"
            onClick={() => window.alert('LocationPicker가 열리는 자리')}
          />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="notes-title">
        <h2 id="notes-title">확인할 점</h2>
        <ul className={styles.note}>
          <li>중심에 기본 마커가 보이는지</li>
          <li>지도를 드래그·확대해도 움직이지 않는지(이미지 지도)</li>
          <li>onClick이 없는 지도를 눌러도 카카오맵으로 이동하지 않는지</li>
          <li>onClick과 actionLabel을 준 지도에만 칩이 보이고, 누르면 알림이 뜨는지</li>
          <li>.env.local에 키가 없으면 "지도를 불러오지 못했어요" 오류 상자가 나오는지</li>
        </ul>
      </section>
    </main>
  );
}
