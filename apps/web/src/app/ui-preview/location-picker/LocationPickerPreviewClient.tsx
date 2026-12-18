'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 개발 전용 LocationPicker 미리보기
// 📍 이 파일: apps/web/src/app/ui-preview/location-picker/LocationPickerPreviewClient.tsx
// 🔨 상태: 렌더링 확인용. API·DB 연결 없음. 카카오 키(NEXT_PUBLIC_KAKAO_MAP_KEY)가 필요하다.
// ══════════════════════════════════════════════════════════════
import { useState } from 'react';
import { LocationPermissionSheet, LocationPicker, type LocationPickerResult } from '@gilnyang/map';
import { Button } from '@gilnyang/ui';
import '@gilnyang/theme';

import * as styles from './page.css';

// 활동 동네 중심 (마포구 연남동 근처)
const NEIGHBORHOOD = { lat: 37.5622, lng: 126.9245 };

const SCENARIOS = {
  // ㊿-1: 활동 동네 3km 안에서 시작
  spot: {
    label: '㊿-1 밥자리 (3km 안에서 시작)',
    title: '밥자리 위치',
    radiusKm: 3,
    centers: [NEIGHBORHOOD],
    initial: NEIGHBORHOOD,
  },
  // ㊿-2: 3km 밖(강남역)에서 시작 → 배너 + 버튼 비활성
  spotOutside: {
    label: '㊿-2 밥자리 (3km 밖에서 시작)',
    title: '밥자리 위치',
    radiusKm: 3,
    centers: [NEIGHBORHOOD],
    initial: { lat: 37.4979, lng: 127.0276 },
  },
  // ㊿-3: 반경 제한 없음 (B 마주친 위치)
  met: {
    label: '㊿-3 마주친 위치 (제한 없음)',
    title: '마주친 위치',
    radiusKm: undefined,
    centers: undefined,
    initial: NEIGHBORHOOD,
  },
} as const;

type ScenarioId = keyof typeof SCENARIOS;

export function LocationPickerPreviewClient() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>('spot');
  const [result, setResult] = useState<LocationPickerResult | null>(null);
  const [events, setEvents] = useState<string[]>([]);
  const [permissionOpen, setPermissionOpen] = useState(false);
  const scenario = SCENARIOS[scenarioId];

  const log = (message: string) => setEvents((prev) => [message, ...prev].slice(0, 5));

  return (
    <main className={styles.page}>
      <header>
        <h1>LocationPicker 미리보기</h1>
        <p>개발 환경 전용 페이지입니다. API 또는 DB를 호출하지 않습니다.</p>
      </header>

      <section className={styles.section} aria-labelledby="scenario-title">
        <h2 id="scenario-title">화면 고르기</h2>
        <div className={styles.row}>
          {(Object.keys(SCENARIOS) as ScenarioId[]).map((id) => (
            <Button
              key={id}
              variant={id === scenarioId ? 'primary' : 'secondary'}
              onClick={() => {
                setScenarioId(id);
                setResult(null);
              }}
            >
              {SCENARIOS[id].label}
            </Button>
          ))}
        </div>
        <output className={styles.status} aria-live="polite">
          {result
            ? `확인: ${result.regionName} (${result.lat.toFixed(5)}, ${result.lng.toFixed(5)})`
            : '아직 확인 버튼을 누르지 않았어요'}
        </output>
        <ul className={styles.note}>
          {events.map((message, index) => (
            <li key={`${message}-${events.length - index}`}>{message}</li>
          ))}
        </ul>
        <div className={styles.phone}>
          {/* key: 화면을 바꾸면 처음 위치부터 다시 시작한다 */}
          <LocationPicker
            key={scenarioId}
            title={scenario.title}
            radiusKm={scenario.radiusKm}
            centers={scenario.centers ? [...scenario.centers] : undefined}
            initial={scenario.initial}
            onConfirm={setResult}
            onClose={() => log('✕ 닫기를 눌렀어요')}
            onPermissionDenied={() => {
              log('위치 권한이 거부됐어요 → ㊿ 시트를 엽니다');
              setPermissionOpen(true);
            }}
          />
          <LocationPermissionSheet open={permissionOpen} onClose={() => setPermissionOpen(false)} />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="notes-title">
        <h2 id="notes-title">확인할 점</h2>
        <ul className={styles.note}>
          <li>지도를 끌면 가운데 📍은 그대로이고 아래 주소가 바뀌는지</li>
          <li>㊿-1: 점선 3km 원이 보이고 원 안에서는 `이 위치로 선택`이 켜지는지</li>
          <li>㊿-2: 원 밖에서는 위쪽 배너가 뜨고 버튼이 꺼지는지, 원 안으로 끌면 풀리는지</li>
          <li>㊿-3: 원·배너 없이 어디서든 버튼이 켜지는지</li>
          <li>버튼을 누르면 위 `확인:`에 `구 + 동`과 좌표가 나오는지</li>
          <li>`내 위치` 버튼: 허용하면 이동, 차단돼 있으면 위 로그에 권한 거부가 찍히는지</li>
          <li>.env.local에 키가 없으면 "지도를 불러오지 못했어요" 오류 상자가 나오는지</li>
        </ul>
      </section>
    </main>
  );
}
