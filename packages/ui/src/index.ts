// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 공용 UI 패키지 진입점
// 📍 이 파일: packages/ui/src/index.ts
// 사용자 앱과 어드민 공통 UI. 지도는 @gilnyang/map, 어드민 표 데이터 연결은 apps/admin에서 관리한다.
// ══════════════════════════════════════════════════════════════
export { AppLayout } from './layouts/AppLayout';
export type { AppLayoutProps } from './layouts/AppLayout';
export { AdminLayout, type AdminLayoutProps } from './layouts/AdminLayout';
export {
  AdminSidebar,
  type AdminMenuId,
  type AdminMenuItem,
  type AdminSidebarLinkProps,
  type AdminSidebarProps,
} from './navigation/AdminSidebar';
export {
  AdminAccount,
  type AdminAccountProps,
  type AdminAccountState,
} from './components/AdminAccount';
export {
  AdminTable,
  AdminTableEmpty,
  AdminTableSkeleton,
  type AdminTableProps,
  type AdminTableEmptyProps,
  type AdminTableSkeletonProps,
} from './components/AdminTable';
export { ADMIN_PAGE_SIZE, Pagination, type PaginationProps } from './components/Pagination';
export { Button } from './components/Button';
export type { ButtonAppearance, ButtonProps, ButtonSize, ButtonVariant } from './components/Button';
export { Modal } from './components/Modal';
export type { ModalConfirmVariant, ModalProps } from './components/Modal';
export { BottomSheet } from './components/BottomSheet';
export type { BottomSheetProps } from './components/BottomSheet';
export { SafeImage, type SafeImageProps, type SafeImageRenderProps } from './components/SafeImage';
export { Skeleton, type SkeletonProps } from './components/Skeleton';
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
