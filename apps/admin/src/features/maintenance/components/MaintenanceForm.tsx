// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A5` 왼쪽 "점검 설정" 폼
// 📍 이 파일: apps/admin/src/features/maintenance/components/MaintenanceForm.tsx
// 🔨 상태: 구현(2026-12-24) — Figma `A5` `646:811`
// 🔗 협력 및 연결 — hooks/useMaintenanceForm.ts(상태·저장), MaintenancePreview.tsx(오른쪽 미리보기), MaintenancePage.css.ts
// 📚 근거 — 01 §7.3(`A5`: 수동 켜기/끄기·즉시 적용·문구 100자), Figma `646:811`
//
// 이 파일이 하는 일
//   저장된 설정(`saved`)을 받아 폼과 미리보기를 한 번에 그려요. 입력하는 대로 미리보기가 바뀌어요.
//   저장하면 확인 창 없이 즉시 적용되고(정책), 결과는 스낵바로 알려 줘요.
//
//   [점검 설정 패널]                          [미리보기 패널]
//     · 지금 점검 중이면 노란 안내 (저장된 값 기준)    사용자 ㊽-1 점검 화면 축소판
//     · 점검 중 스위치
//     · 시작/종료 (한국 시간, 선택, 칸을 누르면 달력)
//     · 본문 (선택, 100자)
//     · 저장하기
'use client';

import { useSyncExternalStore, type MouseEvent } from 'react';

import { MAINTENANCE_DEFAULT_MESSAGE } from '@gilnyang/shared';
import type { GetAdminMaintenanceResponseDto } from '@gilnyang/api/admin';
import { Button } from '@gilnyang/ui';

import { ACTIVE_NOTICE, PERIOD_ONE_SIDED_WARNING } from '../constants';
import { useMaintenanceForm } from '../hooks/useMaintenanceForm';
import * as styles from './MaintenancePage.css';
import { MaintenancePreview } from './MaintenancePreview';

interface MaintenanceFormProps {
  /** 서버에 저장돼 있는 현재 설정이에요. */
  saved: GetAdminMaintenanceResponseDto;
}

/** 이 브라우저가 `showPicker`(코드로 달력 열기)를 지원하는지 알아요. 서버 렌더링에서는 항상 false예요. */
function useCanOpenPicker(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => 'showPicker' in HTMLInputElement.prototype,
    () => false,
  );
}

/** 달력 아이콘을 숨겼으니 칸을 눌러도 달력이 열리게 해요. 열 수 없는 환경이면 직접 입력하면 돼요. */
function openPicker(event: MouseEvent<HTMLInputElement>) {
  const input = event.currentTarget;
  if (input.readOnly) return; // 저장 중에는 열지 않아요.

  // "시작/종료" 글자(label)를 눌러도 브라우저가 입력칸에 클릭을 대신 전달해서 이 함수가 불려요.
  // 그때의 클릭 위치는 입력칸 밖(글자 위치 또는 0,0)이라서, 입력칸 안을 직접 눌렀을 때만 달력을 열어요.
  const { left, right, top, bottom } = input.getBoundingClientRect();
  const clickedInside =
    event.clientX >= left &&
    event.clientX <= right &&
    event.clientY >= top &&
    event.clientY <= bottom;
  if (!clickedInside) return;

  try {
    input.showPicker();
  } catch {
    /* 달력을 열 수 없는 환경: 숫자를 직접 입력해요 */
  }
}

export function MaintenanceForm({ saved }: MaintenanceFormProps) {
  // 달력을 코드로 열 수 있을 때만 아이콘을 숨겨요(열 수 없으면 아이콘이 유일한 달력 입구예요).
  const dateInputClass = useCanOpenPicker() ? styles.dateInputIconHidden : styles.dateInput;
  const form = useMaintenanceForm(saved);
  const { isActiveField, startAtField, endAtField, messageField, messageLimit } = form;

  return (
    <div className={styles.content}>
      <form
        className={styles.settingsPanel}
        noValidate
        aria-busy={form.isSaving}
        onSubmit={(event) => {
          event.preventDefault();
          if (form.canSubmit) void form.submit(event);
        }}
      >
        <h2 className={styles.panelTitle}>점검 설정</h2>

        {/* 저장된 값이 "점검 중"일 때만 보여요(입력 중인 스위치 값이 아니라 서버에 저장된 값이에요). */}
        {saved.isActive ? (
          <p className={styles.activeNotice} role="status">
            {ACTIVE_NOTICE}
          </p>
        ) : null}

        {/* 점검 켜기/끄기: 저장 버튼을 눌러야 적용돼요. */}
        <div className={styles.toggleRow}>
          <div className={styles.toggleLabel}>
            <span id="maintenance-active-label" className={styles.toggleTitle}>
              점검 중
            </span>
            <span id="maintenance-active-description" className={styles.toggleDescription}>
              끄고 저장하면 바로 정상 화면으로 돌아가요.
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isActiveField.value}
            aria-labelledby="maintenance-active-label"
            aria-describedby="maintenance-active-description"
            className={styles.switchTrack}
            disabled={form.isSaving}
            ref={isActiveField.ref}
            onClick={() => isActiveField.onChange(!isActiveField.value)}
          >
            <span className={styles.switchKnob} />
          </button>
        </div>

        {/* 시작·종료: 입력칸 값은 항상 한국 시간이에요(브라우저 시간대와 상관없음). 칸을 누르면 달력이 열려요. */}
        <div className={styles.times}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="maintenance-start">
              시작 (선택)
            </label>
            <input
              id="maintenance-start"
              type="datetime-local"
              className={dateInputClass}
              aria-invalid={form.periodError !== null}
              readOnly={form.isSaving}
              onClick={openPicker}
              {...startAtField}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="maintenance-end">
              종료 (선택)
            </label>
            <input
              id="maintenance-end"
              type="datetime-local"
              className={dateInputClass}
              min={startAtField.value || undefined}
              aria-invalid={form.periodError !== null}
              aria-describedby={form.periodError ? 'maintenance-period-error' : undefined}
              readOnly={form.isSaving}
              onClick={openPicker}
              {...endAtField}
            />
          </div>
        </div>
        {form.periodError ? (
          <p id="maintenance-period-error" className={styles.errorText} role="alert">
            {form.periodError}
          </p>
        ) : null}
        <p className={styles.hint}>
          시작 · 종료를 둘 다 입력하면 점검 화면에 시간이 보이고, 비우면 시간 상자를 숨겨요.
        </p>
        {form.isOneSided ? <p className={styles.warningText}>{PERIOD_ONE_SIDED_WARNING}</p> : null}

        {/* 본문(안내 문구): 비우면 기본 문구가 나가요. 이모지 1개를 1자로 세어 100자까지예요. */}
        <div className={styles.field}>
          <label className={styles.label} htmlFor="maintenance-message">
            본문 (선택)
          </label>
          <textarea
            id="maintenance-message"
            className={styles.messageInput}
            name={messageField.name}
            placeholder={MAINTENANCE_DEFAULT_MESSAGE.replace('\n', ' ')}
            readOnly={form.isSaving}
            aria-describedby="maintenance-message-count"
            {...messageLimit.inputProps}
          />
          <span id="maintenance-message-count" className={styles.counter}>
            {messageLimit.count}/{messageLimit.max}
          </span>
        </div>
        <p className={styles.hint}>
          비우면 위 기본 문구가 보여요. 제목{' '}
          <strong className={styles.hintStrong}>지금은 점검 중이에요</strong>는 바꿀 수 없어요.
        </p>

        <div className={styles.actions}>
          <Button
            type="submit"
            appearance="admin"
            size="md"
            className={styles.submitButton}
            loading={form.isSaving}
            disabled={!form.canSubmit}
          >
            저장하기
          </Button>
        </div>
      </form>

      <MaintenancePreview message={form.preview.message} period={form.preview.period} />
    </div>
  );
}
