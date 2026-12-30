// ══════════════════════════════════════════════════════════════
// 👤 담당: A — Orval 훅 조합 및 화면 로직
// 📍 이 파일: apps/web/src/features/users/hooks/useUsers.ts
// 🔨 상태: 구현(2026-12-29) — MY 홈(`MY1`~`MY4`) · 로그아웃(`MY12`) · 탈퇴(`MY13`).
// 🔗 협력 및 연결 — components/UsersPage.tsx가 부르고, 자동 생성 훅 useGetMe(`GET /me`)·
//    useGetNotificationsUnreadCount(`GET /notifications/unread-count`)·usePostAuthLogout·useDeleteUsersMe를 써요.
// 📚 근거 — 01 §6.7(로그아웃: 캐시를 비우고 비로그인 홈 `①`, 스낵바 없음 / 탈퇴: 커밋 → 쿠키 삭제 → 비로그인 홈 `①`),
//           07 §4.2(서버 데이터는 TanStack Query가 가짐 — useState에 복사하지 않음)
// ══════════════════════════════════════════════════════════════
//
// 이 훅이 하는 일
//   1) 내 정보(`GET /me`)와 알림 빨간 점(`GET /notifications/unread-count`)을 불러와요.
//      빨간 점 조회가 실패해도 화면은 그대로 두고 점만 숨겨요.
//   2) `logout()` · `withdraw()`: 요청이 성공하면 "다시 불러오지 않게 막고 → 캐시를 비우고 → 홈으로" 이동해요.
//      캐시를 비운 직후 이 화면이 다시 그려지면 `GET /me`가 401로 실패해 로그인 안내가 잘못 뜰 수 있어서,
//      먼저 `enabled`를 꺼서(leaving) 새로 불러오지 않게 해요.
//      요청이 실패하면 오류를 그대로 던져요(확인 모달이 받아서 스낵바를 띄워요).
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';

import {
  useDeleteUsersMe,
  useGetMe,
  useGetNotificationsUnreadCount,
  usePostAuthLogout,
} from '@gilnyang/api/user';

import { getCurrentPushEndpoint } from '@/lib/web-push';

import { MY_HREF } from '../constants';

export function useMyHome() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [leaving, setLeaving] = useState(false);

  //공통 설정 QueryProvider에 staleTime 옵션이 없음 따라서 여기서 직접 설정해야됨
  const me = useGetMe({ query: { staleTime: 60_000, enabled: !leaving } });
  const unread = useGetNotificationsUnreadCount({
    query: { staleTime: 30_000, enabled: !leaving },
  });

  const logoutMutation = usePostAuthLogout(); //로그아웃 API
  const withdrawMutation = useDeleteUsersMe(); //탈퇴 API

  /** 요청이 성공한 뒤에 부릅니다. 새로 불러오기를 막고, 이전 사용자의 데이터를 지우고, 홈으로 가요. */
  const finishLeaving = () => {
    setLeaving(true);
    queryClient.clear();
    router.replace(MY_HREF.home);
  };

  return {
    me,
    hasUnread: (unread.data?.totalCount ?? 0) > 0,
    logout: async () => {
      // 이 브라우저의 웹 푸시 구독 endpoint를 함께 보내면 서버가 그 구독만 지워요(없으면 구독 삭제 없이 로그아웃).
      const endpoint = await getCurrentPushEndpoint();
      await logoutMutation.mutateAsync({ data: endpoint ? { endpoint } : {} });
      finishLeaving();
    },
    withdraw: async () => {
      await withdrawMutation.mutateAsync();
      finishLeaving();
    },
  };
}
