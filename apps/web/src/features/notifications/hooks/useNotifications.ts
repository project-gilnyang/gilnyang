// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 알림함 Orval 훅 조합 및 화면 로직
// 📍 이 파일: apps/web/src/features/notifications/hooks/useNotifications.ts
// 🔨 상태: 구현(2026-12-30) — 알림함 `MY9`·`MY9-2`·`MY10`.
// 🔗 협력 및 연결 — components/NotificationsPage.tsx · ActivityNotificationList.tsx가 부르고,
//    자동 생성 함수 getNotifications · usePatchNotificationsIdRead · useGetNotificationsUnreadCount · getFeedingSosSosId를 써요.
// 📚 근거 — 01 §6.5(최신순 커서 무한 스크롤, 항목을 눌렀을 때만 읽음, 빨간 점은 화면 이동·탭 전환·브라우저 복귀 때 갱신 — 실시간 아님),
//           07 §4.2(서버 데이터는 TanStack Query가 가짐)
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일
//   · useNotificationTab: 탭을 주소(`?tab=notice`)에 담아요. 바꿀 때는 `replace`라 뒤로 가기 기록이 쌓이지 않고,
//     공지 상세에서 뒤로 오면 공지 탭이 그대로예요.
//   · useActivityNotifications: 활동 알림 목록(커서 무한 스크롤).
//   · useNotificationClick: 알림을 눌렀을 때의 흐름이에요.
//       ① 안 읽은 알림이면 화면에서 먼저 "읽음"으로 바꾸고(낙관적 처리) 읽음 요청은 뒤에서 보내요. 이동은 요청을 기다리지 않아요.
//       ② SOS 알림이면 이동 전에 SOS 상세를 조회해서, 이미 끝난 요청이면 이동하지 않고 알림함에 남아 스낵바를 띄워요(`MY9-2`).
//          조회가 실패하면(권한 없음 등) 이동해요. 상세 화면이 `㉟` 같은 안내를 하니까요.
//       ③ 그 밖에는 알림이 가리키는 화면으로 이동해요.
'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useInfiniteQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';

import {
  getFeedingSosSosId,
  getGetFeedingSosSosIdQueryKey,
  getGetNotificationsQueryKey,
  getGetNotificationsUnreadCountQueryKey,
  getNotifications,
  useGetNotificationsUnreadCount,
  usePatchNotificationsIdRead,
  type GetNotificationsResponseDto,
  type GetNotificationsUnreadCountResponseDto,
  type NotificationItemDto,
} from '@gilnyang/api/user';
import { enqueueSnackbar } from '@gilnyang/ui';

import { CLOSED_REQUEST_MESSAGE, NOTIFICATIONS_HREF, type NotificationTab } from '../constants';
import { notificationHref, sosIdToCheck, staysInList } from '../notification-target';

const PAGE_SIZE = 20;

/** 활동 알림 목록의 캐시 이름표예요. 읽음 처리 때 같은 이름표로 목록을 직접 고쳐요. */
const ACTIVITY_QUERY_KEY = [...getGetNotificationsQueryKey(), 'infinite'] as const;

type ActivityData = InfiniteData<GetNotificationsResponseDto, number | undefined>;

export function useNotificationTab() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  const tab: NotificationTab = searchParams.get('tab') === 'notice' ? 'notice' : 'activity';

  const selectTab = (next: NotificationTab) => {
    if (next === tab) return;
    router.replace(NOTIFICATIONS_HREF[next]);
    // 탭을 바꿀 때 빨간 점을 다시 불러와요(01 §6.5).
    void queryClient.invalidateQueries({ queryKey: getGetNotificationsUnreadCountQueryKey() });
  };

  return { tab, selectTab };
}

/** 탭 점(활동·공지)용 안 읽은 개수예요. 알림함을 열 때마다 새로 불러와요(staleTime 기본 0). */
export function useUnreadCounts() {
  return useGetNotificationsUnreadCount();
}

//알림함의 활동 탭 알림만 불러옴, 무한스크롤 적용
export function useActivityNotifications() {
  return useInfiniteQuery({
    queryKey: ACTIVITY_QUERY_KEY,
    queryFn: ({ pageParam, signal }) =>
      getNotifications({ cursor: pageParam, limit: PAGE_SIZE }, undefined, signal),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

//활동 알림 탭을 클릭했을 때
export function useNotificationClick() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const readMutation = usePatchNotificationsIdRead();
  /** 이동 전에 SOS 상세를 확인하는 중인 알림 id예요. 그동안 다른 알림을 누르지 못하게 해요. */
  const [checkingId, setCheckingId] = useState<number | null>(null);

  /** 화면에서 먼저 읽음으로 바꾸고, 서버 요청은 뒤에서 보내요. 요청이 실패해도 다음에 불러올 때 서버 값으로 맞춰져요. */
  const markRead = (item: NotificationItemDto) => {
    //1. 알림 목록에서 선택한 알림의 isRead -> true로 변경하고 캐시를 새로 저장
    queryClient.setQueryData<ActivityData>(
      ACTIVITY_QUERY_KEY,
      (old) =>
        old && {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            items: page.items.map((i) => (i.id === item.id ? { ...i, isRead: true } : i)),
          })),
        },
    );

    //2. 알림 마크 개수를 줄이고 개수 관련 캐시를 새로 저장
    queryClient.setQueryData<GetNotificationsUnreadCountResponseDto>(
      getGetNotificationsUnreadCountQueryKey(),
      (old) =>
        old && {
          ...old,
          activityCount: Math.max(0, old.activityCount - 1),
          totalCount: Math.max(0, old.totalCount - 1),
        },
    );
    //3. 서버에 API 전송 - PATCH /notifications/:id/read를 보냄
    readMutation.mutate(
      { id: item.id },
      {
        //낙관적 읽기: 요청의 성공 실패와 상관없이 서버에서 새로 반영된 안읽은 알림 개수를 받아온다
        onSettled: () =>
          void queryClient.invalidateQueries({
            queryKey: getGetNotificationsUnreadCountQueryKey(),
          }),
      },
    );
  };

  const open = async (item: NotificationItemDto) => {
    //checkingId: sos알림을 확인할 때 먼저 sos알림 상태를 확인하는 state변수로 이게 있으면 확인중이기 때문에 return으로 가만히 있음
    if (checkingId !== null) return;
    //isRead 속성이 false여서 조건문이 true가 되면 다시 markRead로 돌려보냄
    if (!item.isRead) markRead(item);

    const href = notificationHref(item.targetType, item.targetId);
    if (!href) return; // 가리키는 곳이 없는 알림은 읽음 처리만 해요.

    const sosId = sosIdToCheck(item);
    if (sosId !== null) {
      setCheckingId(item.id);
      try {
        const sos = await queryClient.fetchQuery({
          queryKey: getGetFeedingSosSosIdQueryKey(sosId),
          queryFn: ({ signal }) => getFeedingSosSosId(sosId, undefined, signal),
          staleTime: 0,
        });
        if (staysInList(item.type, sos)) {
          enqueueSnackbar(CLOSED_REQUEST_MESSAGE);
          return;
        }
      } catch {
        // 조회하지 못하면 이동해요. 상세 화면이 `㉟` 같은 안내를 해요.
      } finally {
        setCheckingId(null);
      }
    }
    router.push(href);
  };

  return { open, checkingId };
}
