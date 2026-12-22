// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 공용 UI 패키지 진입점
// 📍 이 파일: packages/ui/src/index.ts
// 🔨 상태: AppLayout, Button, Modal, BottomSheet, TabBar, Snackbar, TermsNotice, EmptyState, ErrorState, NotFoundPage, useCharLimit 공개 export. 지도는 @gilnyang/map 소유.
// 🔗 협력 및 연결 — layouts/AppLayout, components/Button·Modal·BottomSheet·Snackbar·TermsNotice·EmptyState·ErrorState·NotFoundPage, navigation/TabBar, hooks/useCharLimit
// ══════════════════════════════════════════════════════════════
export { AppLayout } from './layouts/AppLayout';
export type { AppLayoutProps } from './layouts/AppLayout';
export { Button } from './components/Button';
export type { ButtonAppearance, ButtonProps, ButtonSize, ButtonVariant } from './components/Button';
export { Modal } from './components/Modal';
export type { ModalConfirmVariant, ModalProps } from './components/Modal';
export { BottomSheet } from './components/BottomSheet';
export type { BottomSheetProps } from './components/BottomSheet';
export { TabBar } from './navigation/TabBar';
export type { TabBarItem, TabBarItemId, TabBarLinkProps, TabBarProps } from './navigation/TabBar';
export { Snackbar, SnackbarHost } from './components/Snackbar';
export type { SnackbarHostProps, SnackbarProps } from './components/Snackbar';
export { enqueueSnackbar } from './stores/snackbar.store';
export { TermsNotice } from './components/TermsNotice';
export type { TermsNoticeLinkProps, TermsNoticeProps } from './components/TermsNotice';
export { EmptyState } from './components/EmptyState';
export type { EmptyStateProps } from './components/EmptyState';
export { ErrorState } from './components/ErrorState';
export type { ErrorStateProps } from './components/ErrorState';
export { NotFoundPage } from './components/NotFoundPage';
export type { NotFoundPageLinkProps, NotFoundPageProps } from './components/NotFoundPage';
export { useCharLimit } from './hooks/useCharLimit';
export type { UseCharLimitOptions, UseCharLimitResult } from './hooks/useCharLimit';
