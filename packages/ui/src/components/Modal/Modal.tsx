// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 공용 UI 컴포넌트
// 📍 이 파일: packages/ui/src/components/Modal/Modal.tsx
// 🔨 상태: 공통 Modal 구현 — 정책 00 §4.2, 05 §3.2, 07 §3.2 기준.
// 🔗 협력 및 연결 — Modal.css.ts, Button, packages/theme.
// ══════════════════════════════════════════════════════════════
'use client';

import * as Dialog from '@radix-ui/react-dialog';
import clsx from 'clsx';
import { useCallback, useId, useRef, useState, type ReactNode } from 'react';

import { useSnackbarStore } from '../../stores/snackbar.store';
import { Button } from '../Button';
import { SnackbarAnnouncementRegion } from '../Snackbar/SnackbarAnnouncementRegion';
import {
  actions,
  body,
  button as modalButton,
  cancelButton,
  content,
  description as descriptionStyle,
  header,
  overlay,
  singleAction,
  title as titleStyle,
} from './Modal.css';

/** 확인 동작 목적에 따른 버튼 색상입니다. */
export type ModalConfirmVariant = 'neutral' | 'primary' | 'danger';

/**
 * Controlled 공통 Modal의 속성입니다.
 * @property open 부모가 관리하는 표시 상태입니다.
 * @property onOpenChange 취소·닫기 요청을 부모에게 전달합니다.
 * @property title 접근 가능한 모달 제목입니다.
 * @property description 선택 설명입니다.
 * @property children 제목·설명 아래에 배치할 사용자 정의 콘텐츠입니다.
 * @property confirmText 확인 버튼 문구입니다. 기본값은 '확인'입니다.
 * @property cancelText 지정하면 취소·확인 버튼을 함께 표시합니다.
 * @property confirmVariant 확인 버튼 색상입니다. 기본값은 'neutral'입니다.
 * @property onConfirm 확인 동작입니다. 제공하면 Modal은 성공 후에도 자동으로 닫지 않습니다.
 * @property onError 확인 동작의 동기 예외·비동기 실패를 전달합니다. 생략하면 console.error로 기록합니다.
 * @property loading 제출 중 상태로, 닫기 및 중복 제출을 막습니다. 기본값은 false입니다.
 * @property loadingText 제출 중 확인 버튼에 표시할 문구입니다.
 * @property confirmDisabled 확인 버튼만 비활성화합니다. 기본값은 false입니다.
 * @property className 모달 패널에 추가할 클래스입니다.
 */
export interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children?: ReactNode;
  confirmText?: string;
  cancelText?: string;
  confirmVariant?: ModalConfirmVariant;
  onConfirm?: () => void | Promise<void>;
  onError?: (error: unknown) => void;
  loading?: boolean;
  loadingText?: string;
  confirmDisabled?: boolean;
  className?: string;
}

/**
 * 사용자·관리자 화면에서 공유하는 controlled 확인/안내 모달입니다.
 *
 * @remarks
 * 중첩 모달은 정책상 사용하지 않습니다. 부모가 `open`을 관리하며, `onConfirm`을 전달한 경우
 * API 성공 후 부모가 `onOpenChange(false)`로 닫습니다. 제출 중에는 취소·Escape·외부 클릭을 막습니다.
 *
 * @example 안내형, 확인형, 사용자 콘텐츠
 * ```tsx
 * <Modal open={open} onOpenChange={setOpen} title="저장했어요" />
 * <Modal open={open} onOpenChange={setOpen} title="삭제할까요?" cancelText="취소"
 *   confirmVariant="danger" onConfirm={deleteItem} />
 * <Modal open={open} onOpenChange={setOpen} title="초대 코드 발급" cancelText="취소"
 *   onConfirm={createInvite}><InviteForm /></Modal>
 * ```
 */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmText = '확인',
  cancelText,
  confirmVariant = 'neutral',
  onConfirm,
  onError,
  loading = false,
  loadingText,
  confirmDisabled = false,
  className,
}: ModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const overlayId = useId();
  const overlayContentRef = useCallback(
    (element: HTMLDivElement | null) => {
      const state = useSnackbarStore.getState();
      if (element) state.registerOverlay(overlayId);
      else state.unregisterOverlay(overlayId);
    },
    [overlayId],
  );
  const isBusy = loading || submitting;

  const requestOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && (isBusy || submittingRef.current)) return;
    onOpenChange(nextOpen);
  };

  const handleConfirm = () => {
    if (isBusy || confirmDisabled || submittingRef.current) return;

    if (!onConfirm) {
      onOpenChange(false);
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);

    const finishSubmission = () => {
      submittingRef.current = false;
      setSubmitting(false);
    };

    const reportError = (error: unknown) => {
      if (onError) {
        onError(error);
      } else {
        console.error('[Modal] onConfirm failed. Pass onError to handle this error.', error);
      }
    };

    void (async () => {
      try {
        await onConfirm();
      } catch (error) {
        reportError(error);
      } finally {
        finishSubmission();
      }
    })();
  };

  return (
    <Dialog.Root open={open} onOpenChange={requestOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={overlay} />
        <Dialog.Content
          ref={overlayContentRef}
          className={clsx(content, className)}
          onEscapeKeyDown={(event) => {
            if (isBusy || submittingRef.current) event.preventDefault();
          }}
          onInteractOutside={(event) => {
            if (isBusy || submittingRef.current) event.preventDefault();
          }}
          onOpenAutoFocus={() => {
            const activeElement = document.activeElement;
            returnFocusRef.current =
              activeElement instanceof HTMLElement && activeElement !== document.body
                ? activeElement
                : null;
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const target = returnFocusRef.current;
            returnFocusRef.current = null;

            if (target?.isConnected && !target.matches(':disabled') && !target.closest('[inert]')) {
              target.focus({ preventScroll: true });
            }
          }}
          {...(description ? {} : { 'aria-describedby': undefined })}
        >
          <div className={body}>
            <div className={header}>
              <Dialog.Title className={titleStyle}>{title}</Dialog.Title>
              {description && (
                <Dialog.Description className={descriptionStyle}>{description}</Dialog.Description>
              )}
            </div>
            {children}
          </div>

          <div className={clsx(actions, !cancelText && singleAction)}>
            {cancelText && (
              <Button
                className={clsx(modalButton, cancelButton)}
                fullWidth
                disabled={isBusy}
                onClick={() => requestOpenChange(false)}
                variant="secondary"
              >
                {cancelText}
              </Button>
            )}
            <Button
              className={modalButton}
              fullWidth
              loading={isBusy}
              loadingText={loadingText}
              disabled={confirmDisabled}
              onClick={handleConfirm}
              variant={confirmVariant}
            >
              {confirmText}
            </Button>
          </div>
          <SnackbarAnnouncementRegion overlayId={overlayId} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
