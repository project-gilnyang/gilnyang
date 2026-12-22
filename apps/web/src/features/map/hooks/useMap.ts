// ══════════════════════════════════════════════════════════════
// 👤 담당: C — Orval 훅 조합 및 화면 로직
// 📍 이 파일: apps/web/src/features/map/hooks/useMap.ts
// 🔨 상태: 1단계 구현 (지도 범위 → 핀 조회 · 재검색 · ♡ 필터 · 내 위치 · 수호집사 밥자리 핀과 칩 · 하단 목록 데이터). 내 위치 허용은 미검증.
// 🔗 협력 및 연결 — MapPage.tsx가 사용. @gilnyang/api/user의 useGetMapPins·useGetMapCats·useGetFeedingSpotsNearby·useGetMe(자동 생성, 직접 수정 금지).
// 📚 근거 — 03 §6.2 홈 지도, 06 API.

// 고양이 핀 최대 300 + truncated; B publicFilter 사용. 밥자리 핀은 nearby API만.
// GET /api/v1/map/pins | 가드 M, oA | **고양이 핀만** (화면 범위, `caredOnly`, 최대 300 + `truncated`). B `publicFilter`로 정지 · 숨김 · 삭제 제외
// 밥자리 핀은 GET /feeding-spots/nearby만 (수호집사만 호출, 고양이 핀과 같은 조회 범위).
// 칩은 고양이 · 밥자리 핀을 각각 켜고 끄며 처음에는 둘 다 켜짐 (정책에 없어 C가 정함, 팀 확인 필요).
// 서버 상태는 TanStack Query. 화면 상태는 useState만 쓴다 (Zustand를 쓰게 되면 persist 금지).
// 비로그인: useGetMe의 401을 "비로그인"으로 보고 넘긴다 (401 갱신 처리는 아직 없음).
// 기본 중심은 서울시청 임시값 — 팀 확인 필요. 내 위치는 버튼을 눌렀을 때만 쓴다.
// TODO: `truncated`(핀 300개 초과) 안내 문구는 정책에 없어 아직 표시하지 않는다.

'use client';

import { useCallback, useRef, useState } from 'react';

import { keepPreviousData } from '@tanstack/react-query';

import {
  useGetFeedingSpotsNearby,
  useGetMapCats,
  useGetMapPins,
  useGetMe,
  type GetMapPinsParams,
} from '@gilnyang/api/user';

export type MapBounds = Pick<GetMapPinsParams, 'swLat' | 'swLng' | 'neLat' | 'neLng'>;

/** 기본 중심: 서울시청 임시값(팀 확인 전). 내 위치는 버튼을 눌렀을 때만 쓴다. */
export const DEFAULT_CENTER = { lat: 37.5663, lng: 126.9779 };

const NO_BOUNDS: MapBounds = { swLat: 0, swLng: 0, neLat: 0, neLng: 0 };

function readBounds(map: kakao.maps.Map): MapBounds {
  const bounds = map.getBounds();
  const sw = bounds.getSouthWest();
  const ne = bounds.getNorthEast();
  const round = (n: number) => Math.round(n * 1e6) / 1e6;
  return {
    swLat: round(sw.getLat()),
    swLng: round(sw.getLng()),
    neLat: round(ne.getLat()),
    neLng: round(ne.getLng()),
  };
}

function isSameBounds(a: MapBounds, b: MapBounds) {
  return a.swLat === b.swLat && a.swLng === b.swLng && a.neLat === b.neLat && a.neLng === b.neLng;
}

export function useMap() {
  const mapRef = useRef<kakao.maps.Map | null>(null);
  // 💡 searchBounds: 실제로 조회한 범위 / viewBounds: 지금 화면 범위. 둘이 다르면 `이 지역 재검색`을 보인다.
  const [searchBounds, setSearchBounds] = useState<MapBounds | null>(null);
  const [viewBounds, setViewBounds] = useState<MapBounds | null>(null);
  const [caredOnly, setCaredOnly] = useState(false);
  const [showCats, setShowCats] = useState(true);
  const [showSpots, setShowSpots] = useState(true);

  // 비로그인이면 401이 나므로 오류를 "비로그인"으로 보고 조용히 넘긴다(재시도 안 함).
  const me = useGetMe({ query: { retry: false, staleTime: 60_000 } });
  const isLoggedIn = me.isSuccess;
  const isGuardian = me.data?.role === 'GUARDIAN_BUTLER';

  // 핀과 하단 목록은 같은 범위 · 같은 ♡ 조건으로 조회한다.
  const catParams = {
    ...(searchBounds ?? NO_BOUNDS),
    ...(caredOnly && isLoggedIn ? { caredOnly: true } : {}),
  };
  const catQueryOptions = {
    query: { enabled: searchBounds !== null, placeholderData: keepPreviousData },
  };
  const pinsQuery = useGetMapPins(catParams, catQueryOptions);
  // 화면 중심에서 가까운 순 최대 20마리 (정렬 · 상한은 서버).
  const catsQuery = useGetMapCats(catParams, catQueryOptions);

  // 💡 수호집사가 아니면 호출하지 않는다(서버는 403). ♡ 필터는 고양이 핀에만 적용한다.
  const spotsQuery = useGetFeedingSpotsNearby(searchBounds ?? NO_BOUNDS, {
    query: { enabled: isGuardian && searchBounds !== null, placeholderData: keepPreviousData },
  });

  const handleIdle = useCallback((map: kakao.maps.Map) => {
    const next = readBounds(map);
    setViewBounds(next);
    setSearchBounds((prev) => prev ?? next); // 처음 한 번은 자동 조회
  }, []);

  // 💡 첫 idle은 react-kakao-maps-sdk가 이벤트를 연결하기 전에 지나갈 수 있어, 생성 때도 범위를 읽는다.
  const handleCreate = useCallback(
    (map: kakao.maps.Map) => {
      mapRef.current = map;
      handleIdle(map);
    },
    [handleIdle],
  );

  const research = useCallback(() => {
    if (viewBounds) setSearchBounds(viewBounds);
  }, [viewBounds]);

  const toggleCaredOnly = useCallback(() => setCaredOnly((prev) => !prev), []);

  const toggleCats = useCallback(() => setShowCats((prev) => !prev), []);
  const toggleSpots = useCallback(() => setShowSpots((prev) => !prev), []);

  /** 내 위치로 이동. 권한이 거부되면 onDenied를 부른다. */
  const moveToMyLocation = useCallback((onDenied: () => void) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        mapRef.current?.panTo(new kakao.maps.LatLng(coords.latitude, coords.longitude));
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) onDenied();
      },
    );
  }, []);

  const pins = pinsQuery.data?.pins ?? [];
  const cats = catsQuery.data?.cats ?? [];
  const spotPins = isGuardian ? (spotsQuery.data?.pins ?? []) : [];
  const canResearch =
    searchBounds !== null && viewBounds !== null && !isSameBounds(searchBounds, viewBounds);
  const isEmpty = pinsQuery.isSuccess && !pinsQuery.isPlaceholderData && pins.length === 0;

  return {
    pins,
    cats,
    spotPins,
    isLoggedIn,
    isGuardian,
    showCats,
    showSpots,
    toggleCats,
    toggleSpots,
    caredOnly,
    canResearch,
    isEmpty,
    handleCreate,
    handleIdle,
    research,
    toggleCaredOnly,
    moveToMyLocation,
  };
}
