// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 하단 탭바 MY 아이콘의 빨간 점
// 📍 이 파일: apps/web/src/features/notifications/hooks/useHasUnreadNotification.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — components/TabBarNavigation.tsx(E)가 불러요. MY 홈 벨의 점과 같은 `unread-count`(캐시 공유)를 써요.
// 📚 근거 — 01 §6.5(빨간 점 개수 = 안 읽은 활동 알림 + 안 읽은 공지), Figma 252:337(안 읽은 알림이 있으면 MY 탭 아이콘에 4px 빨간 점)
// ══════════════════════════════════════════════════════════════
'use client';

import { useGetMe, useGetNotificationsUnreadCount } from '@gilnyang/api/user';

/**
 * 안 읽은 알림(활동 + 공지)이 있는지예요. 로그인한 사람만 조회해요.
 * 비로그인이면 `unread-count`가 401이라 불필요한 갱신 요청이 생기므로, 내 정보(`GET /me`)가 성공한 뒤에만 불러요.
 * 탭바가 없는 화면에서는 `enabled`를 false로 넘겨 조회하지 않아요.
 * 점 조회가 실패해도 화면은 그대로 두고 점만 안 보여요.
 */
export function useHasUnreadNotification(enabled = true): boolean {
  const me = useGetMe({
    query: {
      enabled,
      staleTime: 60_000,
      // 로그인하지 않아 401로 실패한 뒤에는 창을 다시 보거나 화면을 옮길 때마다 `/me`·`/auth/refresh`가 또 나가지 않게 해요.
      // 로그인은 서버에서 화면을 새로 열어 들어오고, 로그아웃은 캐시를 비우므로 다시 확인해야 할 일이 없어요.
      retryOnMount: false,
      refetchOnWindowFocus: (query) => query.state.status !== 'error',
    },
  });
  const unread = useGetNotificationsUnreadCount({
    query: { enabled: enabled && me.isSuccess, staleTime: 30_000 },
  });
  return (unread.data?.totalCount ?? 0) > 0;
}
