'use client';

// 👤 담당: C — 지도 공통 컴포넌트 (정책 03 §6.1)
// 📍 이 파일: packages/map/src/components/StaticMap/StaticMap.tsx
//
// 움직이지 않는 지도 미리보기(이미지 지도). 쓰는 곳: B 고양이 상세 ⑤, 밥자리 상세.
// 키 확인·스크립트 로딩·오류 화면은 KakaoMap과 같은 MapGate를 쓴다.
// 클릭 시 카카오맵 이동 기능을 차단, 옵션을 주면 클릭 시 실행되는 기능을 추가할 수 있다.
//
// ⚠️ 클러스터 모듈 금지: MarkerClusterer를 import하지 않고 libraries 옵션을 넘기지 않는다. (정책 03 §6.1, 07 §3.7)
//
// 💡 크기는 부모가 정한다(부모 영역을 100%로 채운다). 부모에 height를 주지 않으면 높이가 0이다.
// 💡 props를 숫자 두 개(lat, lng)로 받는 이유: 서버 컴포넌트(B 상세 화면)에서 넘기기 쉽게 하려고.
// 💡 props 이름·기본값은 정책에 없어 제안한 값이다.
// 💡 이미지 지도는 마커 모양을 바꿀 수 없어서, SDK 마커를 끄고 지도 한가운데에 📍 핀을 겹쳐 그린다.
import type { ReactNode } from 'react';
import { StaticMap as SdkStaticMap } from 'react-kakao-maps-sdk';

import { MapGate } from '../KakaoMap/MapGate';
import * as styles from './StaticMap.css';

/** 기본 확대 수준. 숫자가 작을수록 가까이 본다. 팀 확인 필요(KakaoMap과 같은 값). */
const DEFAULT_LEVEL = 3;

export interface StaticMapProps {
  lat: number;
  lng: number;
  level?: number;
  className?: string;
  /** 스크린리더용 설명. */
  ariaLabel?: string;
  /** 지도 위 투명 버튼이 되어 누를 때 실행된다. 안 주면 클릭만 막는다. */
  onClick?: () => void;
  /** onClick과 함께 줄 때만 오른쪽 아래 칩과 버튼 설명으로 쓴다. */
  actionLabel?: string;
  /** 가운데 핀 안에 넣을 것. 기본은 📍 */
  pin?: ReactNode;
  /** 핀 모양(크기 · 테두리 색)을 덮어쓸 때 */
  pinClassName?: string;
}

export function StaticMap({
  lat,
  lng,
  level = DEFAULT_LEVEL,
  className,
  ariaLabel = '지도 미리보기',
  onClick,
  actionLabel,
  pin = '📍',
  pinClassName,
}: StaticMapProps) {
  return (
    <MapGate className={className}>
      <div className={[styles.wrapper, className].filter(Boolean).join(' ')}>
        <div role="img" aria-label={ariaLabel} className={styles.map}>
          <SdkStaticMap
            // 💡 좌표·확대 수준이 바뀌면 지도를 새로 만든다. (SDK가 props 변경에 반응하는지 확인 전이라 안전하게 key 사용)
            key={`${lat},${lng},${level}`}
            center={{ lat, lng }}
            level={level}
            marker={false}
            className={styles.map}
          />
        </div>
        <div className={[styles.pin, pinClassName].filter(Boolean).join(' ')} aria-hidden="true">
          {pin}
        </div>
        {onClick ? (
          <button
            type="button"
            className={styles.overlayButton}
            onClick={onClick}
            aria-label={actionLabel ?? ariaLabel}
          >
            {actionLabel && <span className={styles.chip}>{actionLabel} ›</span>}
          </button>
        ) : (
          <div className={styles.blocker} aria-hidden="true" />
        )}
      </div>
    </MapGate>
  );
}
