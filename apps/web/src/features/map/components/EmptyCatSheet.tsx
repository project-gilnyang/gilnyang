// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 화면 조합
// 📍 이 파일: apps/web/src/features/map/components/EmptyCatSheet.tsx
// 🔨 상태: 구현 (주변 0마리 시트 ①-1: 접힘/기본 2단계).
// 🔗 협력 및 연결 — MapPage.tsx가 사용. 시트 · 손잡이 모양은 CatListSheet.css를 같이 쓴다. @gilnyang/ui(Button).
// 📚 근거 — 03 §4 화면 ①-1, §6.2. 접기는 정책 · Figma에 없고 고양이 목록과 같게 함 (2026-12-23 사용자 결정, 정책 미개정).
//
// 단계: 접힘(TabBar 위 손잡이 30px) · 기본(261px, 처음). 끌거나 손잡이를 눌러 바꾼다. 펼침은 없다.

'use client';

import { Drawer } from 'vaul';

import { Button } from '@gilnyang/ui';

import { useDragAwareClick } from '../hooks/useDragAwareClick';

import * as sheetStyles from './CatListSheet.css';
import * as styles from './EmptyCatSheet.css';

export type EmptySheetStage = 'collapsed' | 'default';

// 고양이 목록(CatListSheet)의 접힘 · 기본 높이와 같다.
const SNAP_POINTS: Record<EmptySheetStage, string> = {
  collapsed: '106px',
  default: '261px',
};

interface EmptyCatSheetProps {
  stage: EmptySheetStage;
  onStageChange: (stage: EmptySheetStage) => void;
  onRecord: () => void;
}

export function EmptyCatSheet({ stage, onStageChange, onRecord }: EmptyCatSheetProps) {
  const { rememberPress, wasDragged } = useDragAwareClick();

  return (
    <Drawer.Root
      open
      modal={false}
      dismissible={false}
      snapPoints={[SNAP_POINTS.collapsed, SNAP_POINTS.default]}
      activeSnapPoint={SNAP_POINTS[stage]}
      setActiveSnapPoint={(point) =>
        onStageChange(point === SNAP_POINTS.collapsed ? 'collapsed' : 'default')
      }
    >
      <Drawer.Portal>
        <Drawer.Content className={sheetStyles.sheet} aria-describedby={undefined}>
          <Drawer.Title className={sheetStyles.visuallyHidden}>주변 고양이 없음</Drawer.Title>
          <button
            type="button"
            className={sheetStyles.handle}
            aria-label={stage === 'collapsed' ? '안내 올리기' : '안내 접기'}
            onPointerDown={rememberPress}
            onClick={(event) => {
              if (wasDragged(event)) return;
              onStageChange(stage === 'collapsed' ? 'default' : 'collapsed');
            }}
          >
            <span className={sheetStyles.handleBar} aria-hidden="true" />
          </button>
          <div className={styles.content({ stage })}>
            <p className={styles.emoji} aria-hidden="true">
              🔍
            </p>
            <p className={styles.title}>근처에는 아직 냥이가 없어요</p>
            <p className={styles.body}>처음 만난 냥이를 도감에 기록해 볼까요?</p>
            <div className={styles.button}>
              <Button fullWidth onClick={onRecord}>
                첫 냥이 기록하기
              </Button>
            </div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
