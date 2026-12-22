'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 돌봄 메모 시트 (`㊲-6` 작성 · 수정, `㊲-8` 비운 채 저장 안내, `㊳-4` 지난 날짜 읽기 전용)
// 📍 이 파일: apps/web/src/features/care-logs/components/CareMemoSheet.tsx
// 🔨 상태: 구현(2026-12-22) — 200자(이모지 1자) 입력 차단 + 카운터, 저장 중 잠금, 실패 시 입력 유지.
// 📚 정책 04 §6.4 · Figma 정책 메모 252:363 · 592:816 · 595:702 · 592:1020
// ══════════════════════════════════════════════════════════════
import { useState } from 'react';

import type { CareLogsDaySpotDto } from '@gilnyang/api/user';
import { countGraphemes, TEXT_LENGTH } from '@gilnyang/shared';
import { BottomSheet, Button } from '@gilnyang/ui';

import { formatDayLabel } from '../care-date';
import * as styles from './CareMemoSheet.css';

const MEMO_MAX = TEXT_LENGTH.careMemo.max;

export interface CareMemoSheetProps {
  /** 열린 밥자리. null이면 닫혀 있어요. */
  spot: CareLogsDaySpotDto | null;
  date: string;
  /** 오늘이면 작성 · 수정, 아니면 읽기 전용 */
  editable: boolean;
  saving: boolean;
  onClose: () => void;
  onSave: (spotId: number, content: string) => void;
}

export function CareMemoSheet({
  spot,
  date,
  editable,
  saving,
  onClose,
  onSave,
}: CareMemoSheetProps) {
  return (
    <BottomSheet
      open={spot !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={editable ? '오늘의 돌봄 메모' : `${formatDayLabel(date)}의 돌봄 메모`}
      description={editable && spot ? `${formatDayLabel(date)} · ${spot.alias}` : spot?.alias}
      loading={saving}
      footer={
        editable && spot ? undefined : (
          <Button variant="neutral" fullWidth onClick={onClose}>
            닫기
          </Button>
        )
      }
    >
      {spot &&
        (editable ? (
          // spotId를 key로 둬서 다른 밥자리를 열면 입력이 새로 시작돼요.
          <MemoEditor key={spot.spotId} spot={spot} saving={saving} onSave={onSave} />
        ) : (
          <>
            <p className={styles.readonlyBox}>{spot.memo?.content}</p>
            <p className={styles.note}>지난 날짜의 메모는 수정할 수 없어요.</p>
          </>
        ))}
    </BottomSheet>
  );
}

function MemoEditor({
  spot,
  saving,
  onSave,
}: {
  spot: CareLogsDaySpotDto;
  saving: boolean;
  onSave: (spotId: number, content: string) => void;
}) {
  const initial = spot.memo?.content ?? '';
  const [content, setContent] = useState(initial);
  const length = countGraphemes(content);
  // 저장은 내용이 바뀌었을 때만 (0자로 비운 것도 바뀐 것)
  const changed = content !== initial;

  return (
    <div className={styles.editor}>
      <textarea
        className={styles.textarea}
        value={content}
        placeholder={'오늘 밥자리에서 있었던 일을 남겨 보세요.\n예) 물그릇이 엎어져 있었어요.'}
        disabled={saving}
        aria-label="돌봄 메모"
        onChange={(e) => {
          // 200자를 넘기는 입력은 받지 않아요(이모지 1개 = 1자).
          if (countGraphemes(e.target.value) <= MEMO_MAX) setContent(e.target.value);
        }}
      />
      <p className={styles.counter}>
        {length}/{MEMO_MAX}
      </p>
      {/* 원래 메모가 있는데 다 지웠을 때 (㊲-8) */}
      {content === '' && initial !== '' && (
        <p className={styles.note}>비운 채 저장하면 이 날의 메모가 지워져요.</p>
      )}
      <Button
        fullWidth
        size="lg"
        disabled={!changed}
        loading={saving}
        loadingText="저장 중…"
        onClick={() => onSave(spot.spotId, content)}
      >
        저장
      </Button>
    </div>
  );
}
