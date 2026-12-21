'use client';

// 👤 담당: C — 지도 공통 컴포넌트 (정책 03 §6.1)
// 📍 이 파일: packages/map/src/components/KakaoMap/MapGate.tsx
//
// 내부용: 카카오 키 확인 → 스크립트 로딩 → 로딩·오류 화면. KakaoMap(과 이후 StaticMap)이 같이 쓴다.
// 밖으로 내보내지 않는다(index.ts에 없음).
//
// ⚠️ 클러스터 모듈 금지 (정책 03 §6.1, 07 §3.7: 핀 묶기 없음)
//    - MarkerClusterer를 import하지 않는다.
//    - useKakaoLoader의 libraries에 'clusterer'를 넣지 않는다.
//    - 'services'만 허용한다. LocationPicker가 좌표 → 구+동 변환(Geocoder.coord2Address)에 쓴다.
//      (장소 검색은 여전히 서버가 한다: NeighborhoodSearch는 services를 쓰지 않는다.)
import type { ReactNode } from 'react';
import { useKakaoLoader } from 'react-kakao-maps-sdk';

import * as styles from './MapGate.css';

// 💡 "process.env.NEXT_PUBLIC_…" 모양 그대로 써야 Next가 빌드 때 값을 넣어 준다(변수에 담아 꺼내면 안 됨).
const APP_KEY = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY;

// 💡 렌더링마다 새 배열을 넘기면 스크립트를 다시 불러올 수 있어 모듈 상수로 둔다. 'clusterer' 금지.
const LIBRARIES: ['services'] = ['services'];

// 팀 확인 필요: 정책에 문구가 없어 임시로 정했다. 바뀌면 여기 한 곳만 고친다.
const ERROR_MESSAGE = '지도를 불러오지 못했어요';

function MapError({ className }: { className?: string }) {
  return (
    <div className={[styles.box, className].filter(Boolean).join(' ')} role="alert">
      <span className={styles.iconBadge} aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 21s7-5.686 7-11a7 7 0 1 0-14 0c0 5.314 7 11 7 11Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </span>
      <p className={styles.message}>{ERROR_MESSAGE}</p>
      <p className={styles.subMessage}>잠시 후 다시 확인해 주세요</p>
    </div>
  );
}

// 키가 있을 때만 그려지는 안쪽 컴포넌트. 훅은 조건 없이 불러야 해서 따로 뺐다.
function Loader({
  appkey,
  className,
  children,
}: {
  appkey: string;
  className?: string;
  children: ReactNode;
}) {
  const [loading, error] = useKakaoLoader({ appkey, libraries: LIBRARIES });

  if (error) return <MapError className={className} />;
  if (loading) {
    return <div className={[styles.box, className].filter(Boolean).join(' ')} aria-busy="true" />;
  }
  return <>{children}</>;
}

export function MapGate({ className, children }: { className?: string; children: ReactNode }) {
  if (!APP_KEY) {
    // 키가 없어도 서버 렌더링·빌드는 깨지지 않게 throw하지 않고, 개발 중에만 원인을 알려 준다.
    if (process.env.NODE_ENV === 'development') {
      console.error(
        '[KakaoMap] NEXT_PUBLIC_KAKAO_MAP_KEY가 없어요. apps/web·admin의 .env.local을 확인해 주세요.',
      );
    }
    return <MapError className={className} />;
  }

  return (
    <Loader appkey={APP_KEY} className={className}>
      {children}
    </Loader>
  );
}
