'use client';

// 👤 담당: C — 지도 공통 컴포넌트 (정책 03 §6.1)
// 📍 이 파일: packages/map/src/components/KakaoMap/KakaoMap.tsx
//
// react-kakao-maps-sdk 초기화 · 키 로딩 · 공통 옵션을 맡는 지도 래퍼. 쓰는 곳: 홈 ①~③, LocationPicker, A6-3.
//
// ⚠️ 클러스터 모듈 금지: MarkerClusterer를 import하지 않고,
//    useKakaoLoader의 libraries 옵션에 'clusterer'를 넣지 않는다. (정책 03 §6.1, 07 §3.7)
//
// 💡 크기는 부모가 정한다(지도는 부모 영역을 100%로 채운다). 부모에 height를 주지 않으면 높이가 0이다.
// 💡 MapMarker·Circle 등은 앱에서 react-kakao-maps-sdk로 직접 가져와 children에 넣는다.
// 💡 props 이름·기본값(level=3 등)은 정책에 없어 제안한 값이다. B·D가 쓰기 전에 팀 확인이 필요하다.
import type { ReactNode } from 'react';
import { Map } from 'react-kakao-maps-sdk';

import * as styles from './KakaoMap.css';
import { MapGate } from './MapGate';

/** 기본 확대 수준. 숫자가 작을수록 가까이 본다. 팀 확인 필요(SDK 기본값을 따름). */
const DEFAULT_LEVEL = 3;

export interface KakaoMapProps {
  center: { lat: number; lng: number };
  level?: number;
  draggable?: boolean;
  zoomable?: boolean;
  className?: string;
  /** 지도 객체가 만들어졌을 때. 홈 '이 지역 재검색'이 화면 범위(getBounds)를 읽는 데 쓴다. */
  onCreate?: (map: kakao.maps.Map) => void;
  onDragEnd?: (map: kakao.maps.Map) => void;
  onIdle?: (map: kakao.maps.Map) => void;
  children?: ReactNode;
}

export function KakaoMap({
  center,
  level = DEFAULT_LEVEL,
  draggable = true,
  zoomable = true,
  className,
  onCreate,
  onDragEnd,
  onIdle,
  children,
}: KakaoMapProps) {
  return (
    <MapGate className={className}>
      <Map
        center={center}
        level={level}
        draggable={draggable}
        zoomable={zoomable}
        onCreate={onCreate}
        onDragEnd={onDragEnd}
        onIdle={onIdle}
        className={[styles.map, className].filter(Boolean).join(' ')}
      >
        {children}
      </Map>
    </MapGate>
  );
}
