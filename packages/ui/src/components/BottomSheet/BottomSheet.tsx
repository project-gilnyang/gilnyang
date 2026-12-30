// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 공용 UI 컴포넌트
// 📍 이 파일: packages/ui/src/components/BottomSheet/BottomSheet.tsx
// 🔨 상태: 공통 BottomSheet — 정책 00 §4.2, 05 §3.2·§6.1, 07 §3.6 기준.
// 🔗 협력 및 연결 — BottomSheet.css.ts, Button, packages/theme; 화면별 콘텐츠는 각 담당자 소유.
// ══════════════════════════════════════════════════════════════
'use client';

import * as Drawer from 'vaul';
import * as Dialog from '@radix-ui/react-dialog';
import clsx from 'clsx';
import { useCallback, useId, useRef, type ReactNode } from 'react';

import { useSnackbarStore } from '../../stores/snackbar.store';
import { SnackbarAnnouncementRegion } from '../Snackbar/SnackbarAnnouncementRegion';

import {
  body,
  content,
  description as descriptionStyle,
  footer as footerStyle,
  handle,
  header,
  overlay,
  title as titleStyle,
  visuallyHidden,
} from './BottomSheet.css';

/**
 * 사용자 앱에서 공유하는 controlled BottomSheet의 속성입니다.
 * @property open 부모가 관리하는 표시 상태입니다.
 * @property onOpenChange 닫기 요청을 부모에게 전달합니다.
 * @property title 접근성 이름이며 hideTitle이어도 스크린리더에서 읽힙니다.
 * @property description 선택적 접근성 설명입니다.
 * @property hideTitle 제목을 시각적으로 숨깁니다. 기본값은 false입니다.
 * @property children 화면 담당자가 구성하는 본문입니다.
 * @property footer 선택적 하단 액션 영역입니다.
 * @property dismissible 딤·Escape·아래 드래그 닫기를 허용합니다. 기본값은 true입니다.
 * @property loading 제출 중 사용자 닫기 동작을 막습니다. 기본값은 false입니다.
 * @property className Content에 추가할 클래스입니다.
 */
export interface BottomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  hideTitle?: boolean;
  children: ReactNode;
  footer?: ReactNode;
  dismissible?: boolean;
  loading?: boolean;
  className?: string;
}

/**
 * 사용자 앱의 접근성 있는 하단 시트입니다.
 * 잠깐 띄우는 모달 시트 전용. 지도 위에 계속 떠 있는 시트(예: 홈 지도 CatListSheet)는 vaul을 직접 쓴다
 *
 * @remarks
 * 부모가 `open` 상태와 저장 동작을 관리합니다. 제출 중에는 `loading`을 켜고, 성공 후 부모가
 * `open={false}`로 닫습니다. 도메인 로직은 `children`과 `footer`를 제공하는 화면에 둡니다.
 * Modal과 BottomSheet를 겹쳐 열지 않습니다.
 *
 * @example 액션 시트와 안내 시트
 * ```tsx
 * <BottomSheet open={open} onOpenChange={setOpen} title="고양이 더보기" hideTitle>
 *   <ActionList />
 * </BottomSheet>
 * <BottomSheet open={open} onOpenChange={setOpen} title="위치 권한 안내"
 *   description="브라우저 설정에서 위치를 허용해 주세요." footer={<Button fullWidth>확인</Button>}>
 *   <p>지도를 움직여 직접 찾을 수도 있어요.</p>
 * </BottomSheet>
 * ```
 *
 * @example 입력 시트의 저장 상태
 * ```tsx
 * <BottomSheet open={open} onOpenChange={setOpen} title="돌봄 메모" loading={isPending}
 *   footer={<Button fullWidth loading={isPending} onClick={save}>저장</Button>}>
 *   <textarea />
 * </BottomSheet>
 * ```
 */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  description,
  hideTitle = false,
  children,
  footer,
  dismissible = true,
  loading = false,
  className,
}: BottomSheetProps) {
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
  const canDismiss = dismissible && !loading;

  return (
    <Drawer.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !canDismiss) return;
        onOpenChange(nextOpen);
      }}
      dismissible={canDismiss}
      repositionInputs
      autoFocus
    >
      <Drawer.Portal>
        <Drawer.Overlay className={overlay} />
        <Drawer.Content
          ref={overlayContentRef}
          className={clsx(content, className)}
          onOpenAutoFocus={() => {
            const activeElement = document.activeElement;
            returnFocusRef.current =
              activeElement instanceof HTMLElement && activeElement !== document.body
                ? activeElement
                : null;
          }}
          onCloseAutoFocus={(event) => {
            // Controlled 시트에는 Drawer.Trigger가 없으므로 호출 요소를 직접 복원한다.
            event.preventDefault();
            const target = returnFocusRef.current;
            returnFocusRef.current = null;

            if (
              target?.isConnected &&
              !target.matches(':disabled, [aria-disabled="true"]') &&
              !target.closest('[inert]')
            ) {
              target.focus({ preventScroll: true });
            }
          }}
          {...(description ? {} : { 'aria-describedby': undefined })}
        >
          <Drawer.Handle
            className={handle}
            onClick={(event) => {
              if (!canDismiss) event.preventDefault();
            }}
          />
          {hideTitle && !description ? (
            <Dialog.Title className={visuallyHidden}>{title}</Dialog.Title>
          ) : (
            <header className={header}>
              <Dialog.Title className={clsx(titleStyle, hideTitle && visuallyHidden)}>
                {title}
              </Dialog.Title>
              {description && (
                <Dialog.Description className={descriptionStyle}>{description}</Dialog.Description>
              )}
            </header>
          )}
          <div className={body}>{children}</div>
          {footer != null && <div className={footerStyle}>{footer}</div>}
          <SnackbarAnnouncementRegion overlayId={overlayId} />
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
