// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 화면 조합
// 📍 이 파일: apps/web/src/features/map/components/CatListSheet.tsx
// 🔨 상태: 1단계 구현 (지도 하단 주변 고양이 목록: 썸네일 · 배지 · 이름 · 한 줄 안부 · 접힘/기본/펼침 3단계).
// 🔗 협력 및 연결 — MapPage.tsx가 사용. B의 CatCardArt · ATTRIBUTE_DISPLAYS(@gilnyang/cat-card, 수정하지 않음).
// 📚 근거 — Figma ② 하단 시트, 12-21 B와 합의(GET /map/cats 앞쪽 20마리, 배지 3종, 누끼 + AI 배경 썸네일).
//
// 늘 떠 있는 목록이라 딤 · 닫기가 있는 공통 BottomSheet는 쓰지 않고, vaul(07)을 딤 · 닫기 없이 직접 쓴다.
// 단계: 접힘(TabBar 위 손잡이 30px) · 기본(261px, 처음) · 펼침(화면 전체). 끌거나 손잡이를 눌러 바꾼다.
// 3단계 동작은 정책 · Figma에 없어 C가 정함 (팀 공유 필요).
// 줄을 누르면 onSelect로 알려 MapPage가 ④ 카드 오버레이를 연다. 끌다가 놓은 것은 누르기로 보지 않는다.

import { useRef } from 'react';

import { Drawer } from 'vaul';

import type { MapCatSummaryDto } from '@gilnyang/api/user';
import { ATTRIBUTE_DISPLAYS, CatCardArt } from '@gilnyang/cat-card';

import * as styles from './CatListSheet.css';

export type SheetStage = 'collapsed' | 'default' | 'full';

// 접힘 106px = TabBar가 덮는 76px + 손잡이 30px.
const SNAP_POINTS: Record<SheetStage, string | number> = {
  collapsed: '106px',
  default: '261px',
  full: 1,
};
const STAGES: SheetStage[] = ['collapsed', 'default', 'full'];
const STAGE_LABEL: Record<SheetStage, string> = {
  collapsed: '목록 올리기',
  default: '목록 전체 화면으로 보기',
  full: '목록 접기',
};

interface CatListSheetProps {
  cats: MapCatSummaryDto[];
  stage: SheetStage;
  onStageChange: (stage: SheetStage) => void;
  onSelect: (catId: number) => void;
}

export function CatListSheet({ cats, stage, onStageChange, onSelect }: CatListSheetProps) {
  // 💡 손잡이 · 줄을 끌고 놓으면 click도 나므로, 움직였으면 누르기로 보지 않는다.
  const pressedYRef = useRef<number | null>(null);

  const rememberPress = (event: React.PointerEvent) => {
    pressedYRef.current = event.clientY;
  };

  // 키보드로 누르면 detail이 0이라 끌기로 보지 않는다.
  const wasDragged = (event: React.MouseEvent) => {
    const moved = pressedYRef.current !== null && Math.abs(event.clientY - pressedYRef.current) > 5;
    pressedYRef.current = null;
    return event.detail !== 0 && moved;
  };

  const handleClick = (event: React.MouseEvent) => {
    if (wasDragged(event)) return;
    onStageChange(STAGES[(STAGES.indexOf(stage) + 1) % STAGES.length]!);
  };

  return (
    <Drawer.Root
      open
      modal={false}
      dismissible={false}
      snapPoints={STAGES.map((s) => SNAP_POINTS[s])}
      activeSnapPoint={SNAP_POINTS[stage]}
      setActiveSnapPoint={(point) => {
        const next = STAGES.find((s) => SNAP_POINTS[s] === point);
        if (next) onStageChange(next);
      }}
    >
      <Drawer.Portal>
        <Drawer.Content className={styles.sheet} aria-describedby={undefined}>
          <Drawer.Title className={styles.visuallyHidden}>주변 고양이 목록</Drawer.Title>
          <button
            type="button"
            className={styles.handle}
            aria-label={STAGE_LABEL[stage]}
            onPointerDown={rememberPress}
            onClick={handleClick}
          >
            <span className={styles.handleBar} aria-hidden="true" />
          </button>
          <ul className={styles.list({ stage })}>
            {cats.map((cat) => {
              const attribute = ATTRIBUTE_DISPLAYS[cat.attribute];
              return (
                <li key={cat.catId} className={styles.row}>
                  <div className={styles.thumbnail}>
                    <CatCardArt card={{ ...cat, artBgUrl: cat.artBgUrl ?? null }} />
                  </div>
                  <div className={styles.text}>
                    <div className={styles.badges}>
                      {cat.isRare && (
                        <span className={styles.badge({ tone: 'rare' })}>💎 레어</span>
                      )}
                      <span className={styles.badge({ tone: 'attribute' })}>
                        {attribute.emoji} {attribute.label}
                      </span>
                      {cat.earCut === 'YES' && (
                        <span className={styles.badge({ tone: 'tnr' })}>TNR</span>
                      )}
                    </div>
                    <p className={styles.name}>{cat.name}</p>
                    {cat.note && <p className={styles.note}>{cat.note}</p>}
                  </div>
                  <button
                    type="button"
                    className={styles.rowButton}
                    aria-label={`${cat.name} 카드 보기`}
                    onPointerDown={rememberPress}
                    onClick={(event) => {
                      if (!wasDragged(event)) onSelect(cat.catId);
                    }}
                  />
                </li>
              );
            })}
          </ul>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
