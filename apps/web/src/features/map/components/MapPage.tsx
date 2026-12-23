// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 화면 조합
// 📍 이 파일: apps/web/src/features/map/components/MapPage.tsx
// 🔨 상태: 1단계 구현 (지도 · 고양이 핀 · 수호집사 밥자리 핀과 칩 · 재검색 · ♡/내 위치/＋ 버튼 · 0마리 시트 ①-1 · 하단 고양이 목록 · ④ 카드 오버레이).
// 🔗 협력 및 연결 — hooks/useMap.ts, CatListSheet.tsx, CatOverlay.tsx, MapPage.css.ts, @gilnyang/map(KakaoMap·LocationPermissionSheet), @gilnyang/ui(Button).
// 📚 근거 — 03 §4 화면 ①~③·①-1, §6.2 홈 지도, §6.3 카드 오버레이.
//
// 이 파일에 아직 없는 것: 밥자리 핀 탭 → 상세(3주차), 🚨 핀(핀 API에 구분 값 없음, 팀 확인 필요).
// 핀은 🐱 이모지 (02 §6.x: 지도 핀에는 실사 사진을 쓰지 않는다).
// 비로그인이 ♡ · ＋를 누르면 /login으로 보낸다 (♡ 동작은 정책에 없어 C가 정함, 팀 확인 필요).
// 아이콘은 heroicons로 대체 (Figma 에셋과 모양이 다르면 교체).

'use client';

import { useCallback, useState } from 'react';

import { useRouter } from 'next/navigation';
import { CatOverlay } from './CatOverlay';

import {
  ArrowPathIcon,
  HeartIcon,
  PlusIcon,
  ViewfinderCircleIcon,
} from '@heroicons/react/24/outline';
import { CustomOverlayMap } from 'react-kakao-maps-sdk';

import { KakaoMap, LocationPermissionSheet } from '@gilnyang/map';
import { Button } from '@gilnyang/ui';

import { DEFAULT_CENTER, useMap } from '../hooks/useMap';

import { CatListSheet, type SheetStage } from './CatListSheet';

import * as styles from './MapPage.css';

export function MapPage() {
  const router = useRouter();
  const [permissionOpen, setPermissionOpen] = useState(false);
  const map = useMap();
  // 수호집사만 🐱 칩으로 고양이를 끌 수 있다.
  const catsVisible = map.showCats || !map.isGuardian;
  const [sheetStage, setSheetStage] = useState<SheetStage>('default');
  const listShown = catsVisible && !map.isEmpty && map.cats.length > 0;
  // ④ 카드 오버레이: 핀 · 목록 줄에서 고른 고양이.
  const [selectedCatId, setSelectedCatId] = useState<number | null>(null);
  const closeOverlay = useCallback(() => setSelectedCatId(null), []);

  // 비로그인은 로그인(⓪)으로 보낸다. (정책 03 §6.2 0마리 시트: "비로그인이면 ⓪")
  const goOrLogin = (href: string) => router.push(map.isLoggedIn ? href : '/login');

  return (
    <div className={styles.page} data-sheet={listShown ? sheetStage : 'default'}>
      <KakaoMap
        center={DEFAULT_CENTER}
        onCreate={map.handleCreate}
        onIdle={map.handleIdle}
        className={styles.map}
      >
        {(catsVisible ? map.pins : []).map((pin) => (
          <CustomOverlayMap
            key={pin.catId}
            position={{ lat: pin.lat, lng: pin.lng }}
            xAnchor={0.5}
            yAnchor={0.5}
          >
            <button
              type="button"
              className={styles.pin}
              aria-label="고양이 핀"
              onClick={() => setSelectedCatId(pin.catId)}
            >
              🐱
            </button>
          </CustomOverlayMap>
        ))}
        {(map.showSpots ? map.spotPins : []).map((pin) => (
          <CustomOverlayMap
            key={`spot-${pin.id}`}
            position={{ lat: pin.lat, lng: pin.lng }}
            xAnchor={0.5}
            yAnchor={0.5}
          >
            <button type="button" className={styles.spotPin} aria-label="밥자리 핀">
              🍚
            </button>
          </CustomOverlayMap>
        ))}
      </KakaoMap>

      <div className={styles.chips}>
        {map.isGuardian ? (
          <>
            <button
              type="button"
              className={styles.chip({ active: map.showCats })}
              aria-pressed={map.showCats}
              onClick={map.toggleCats}
            >
              🐱 고양이
            </button>
            <button
              type="button"
              className={styles.chip({ active: map.showSpots })}
              aria-pressed={map.showSpots}
              onClick={map.toggleSpots}
            >
              🍚 밥자리
            </button>
          </>
        ) : (
          <div className={styles.chip({ active: true })}>🐱 고양이</div>
        )}
      </div>

      {map.canResearch && (
        <button type="button" className={styles.research} onClick={map.research}>
          <ArrowPathIcon className={styles.researchIcon} aria-hidden="true" />
          현재 지도에서 재검색
        </button>
      )}

      <button
        type="button"
        className={styles.floatButton({ position: 'heart', active: map.caredOnly })}
        aria-label="내가 챙기는 고양이만 보기"
        aria-pressed={map.caredOnly}
        onClick={() => (map.isLoggedIn ? map.toggleCaredOnly() : router.push('/login'))}
      >
        <HeartIcon className={styles.floatIcon} aria-hidden="true" />
      </button>
      <button
        type="button"
        className={styles.floatButton({ position: 'gps' })}
        aria-label="내 위치로 이동"
        onClick={() => map.moveToMyLocation(() => setPermissionOpen(true))}
      >
        <ViewfinderCircleIcon className={styles.floatIcon} aria-hidden="true" />
      </button>
      <button
        type="button"
        className={styles.plusButton}
        aria-label="냥이 기록하기"
        onClick={() => goOrLogin('/cats/new')}
      >
        <PlusIcon className={styles.plusIcon} aria-hidden="true" />
      </button>

      {listShown && (
        <CatListSheet
          cats={map.cats}
          stage={sheetStage}
          onStageChange={setSheetStage}
          onSelect={setSelectedCatId}
        />
      )}

      {catsVisible && map.isEmpty && (
        <section className={styles.emptySheet} aria-label="주변 고양이 없음">
          <div className={styles.emptyHandle} aria-hidden="true" />
          <p className={styles.emptyEmoji} aria-hidden="true">
            🔍
          </p>
          <p className={styles.emptyTitle}>근처에는 아직 냥이가 없어요</p>
          <p className={styles.emptyBody}>처음 만난 냥이를 도감에 기록해 볼까요?</p>
          <div className={styles.emptyButton}>
            <Button fullWidth onClick={() => goOrLogin('/cats/new')}>
              첫 냥이 기록하기
            </Button>
          </div>
        </section>
      )}

      {selectedCatId !== null && (
        <CatOverlay key={selectedCatId} catId={selectedCatId} onClose={closeOverlay} />
      )}
      <LocationPermissionSheet open={permissionOpen} onClose={() => setPermissionOpen(false)} />
    </div>
  );
}
