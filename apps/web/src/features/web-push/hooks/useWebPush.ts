// ══════════════════════════════════════════════════════════════
// 👤 담당: A — Orval 훅 조합 및 화면 로직
// 📍 이 파일: apps/web/src/features/web-push/hooks/useWebPush.ts
// 🔨 상태: 구현(2026-12-30) — 알림 설정 `MY11`의 "알림 받기" 스위치.
// 🔗 협력 및 연결 — components/WebPushPage.tsx가 부르고, 자동 생성 훅 useGetMe(`GET /me`) ·
//    usePostMePushSubscriptions(`POST /me/push-subscriptions`) · usePatchMePushSetting(`PATCH /me/push-setting`)과
//    src/lib/web-push.ts(브라우저 기능)를 써요.
// 📚 근거 — 정책 01 §6.6(흐름도: 지원 확인 → 권한 → 구독 저장 / 끄면 push_enabled만 FALSE), 07 §4.2(서버 데이터는 TanStack Query가 가짐)
// ══════════════════════════════════════════════════════════════
//
// 스위치가 켜져 보이는 조건(둘 다 맞아야 해요)
//   ① 서버 설정 `GET /me`의 `pushEnabled`가 true   ② 이 브라우저에 알림 권한(허용)과 구독이 있음
//   → 다른 기기에서 껐거나 브라우저 설정에서 권한을 꺼도 화면이 실제 상태와 어긋나지 않아요.
//
// 켜기 순서(정책 흐름도 그대로)
//   지원 안 함 → 스낵바 / 권한 거부(denied) → 안내 시트 / 아직 안 물어봄(default) → 브라우저 팝업 → 허용이면 계속, 거부면 안내 시트
//   → `/sw.js` 등록 → 구독 만들기(`subscribe`) → 서버에 저장(`POST`, push_enabled = TRUE)
// 끄기: `PATCH { enabled: false }` 한 번(구독은 그대로 둬서 다시 켜면 바로 써요).
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';

import {
  getGetMeQueryKey,
  useGetMe,
  usePatchMePushSetting,
  usePostMePushSubscriptions,
  type GetMeResponseDto,
} from '@gilnyang/api/user';
import { enqueueSnackbar } from '@gilnyang/ui';

import {
  getCurrentSubscription,
  isIosWithoutHomeScreen,
  isPushSupported,
  subscribeToPush,
  toSubscriptionPayload,
} from '@/lib/web-push';

import { MY_HOME_PATH, WEB_PUSH_TEXT } from '../constants';

/** 이 브라우저의 알림 상태예요. 아직 읽는 중이면 null로 둬요. */
interface BrowserState {
  supported: boolean;
  permission: NotificationPermission;
  /** 이 브라우저에 푸시 구독이 있는지 */
  subscribed: boolean;
  /** iPhone·iPad인데 홈 화면에 추가하지 않은 상태(안내 문구를 보여 줘요) */
  iosHint: boolean;
}

async function readBrowserState(): Promise<BrowserState> {
  const supported = isPushSupported();
  return {
    supported,
    permission: supported ? Notification.permission : 'default',
    subscribed: supported ? Boolean(await getCurrentSubscription().catch(() => null)) : false,
    iosHint: isIosWithoutHomeScreen(),
  };
}

export function useWebPush() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const me = useGetMe({ query: { staleTime: 60_000 } });
  const subscribeMutation = usePostMePushSubscriptions();
  const settingMutation = usePatchMePushSetting();

  const [browser, setBrowser] = useState<BrowserState | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const refreshBrowser = useCallback(() => {
    void readBrowserState().then(setBrowser);
  }, []);

  // 화면을 열 때 한 번, 그리고 브라우저 설정을 바꾸고 돌아왔을 때(탭이 다시 보일 때) 다시 읽어요.
  useEffect(() => {
    refreshBrowser();
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshBrowser();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refreshBrowser]);

  /** 서버 설정을 내 정보 캐시에 바로 반영해요(`GET /me`를 다시 부르지 않아도 스위치가 바뀌어요). */
  const setPushEnabledCache = (pushEnabled: boolean) => {
    queryClient.setQueryData<GetMeResponseDto>(getGetMeQueryKey(), (old) =>
      old ? { ...old, pushEnabled } : old,
    );
  };

  /** 스위치가 켜져 보이는지 */
  const checked = Boolean(
    me.data?.pushEnabled && browser?.permission === 'granted' && browser.subscribed,
  );

  const turnOn = async (state: BrowserState) => {
    if (!state.supported) {
      enqueueSnackbar(WEB_PUSH_TEXT.unsupported);
      return;
    }

    let permission = Notification.permission;
    if (permission === 'denied') {
      setSheetOpen(true);
      return;
    }
    if (permission === 'default') {
      permission = await Notification.requestPermission();
      refreshBrowser();
      if (permission === 'denied') setSheetOpen(true);
      // 팝업을 그냥 닫은 경우(default)에는 아무것도 하지 않아요.
      if (permission !== 'granted') return;
    }

    const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    try {
      if (!vapidPublicKey) throw new Error('NEXT_PUBLIC_VAPID_PUBLIC_KEY가 설정되지 않았어요.');
      const payload = toSubscriptionPayload(await subscribeToPush(vapidPublicKey));
      if (!payload) throw new Error('브라우저 구독에 키가 없어요.');
      await subscribeMutation.mutateAsync({ data: payload });
      setPushEnabledCache(true);
      refreshBrowser();
    } catch (error) {
      console.error('웹 푸시 구독에 실패했어요.', error);
      enqueueSnackbar(WEB_PUSH_TEXT.turnOnFailed);
    }
  };

  const turnOff = async () => {
    try {
      await settingMutation.mutateAsync({ data: { enabled: false } });
      setPushEnabledCache(false);
    } catch {
      enqueueSnackbar(WEB_PUSH_TEXT.turnOffFailed);
    }
  };

  /** 스위치를 눌렀을 때 불러요. 처리 중에는 다시 눌러도 무시해요. */
  const toggle = async () => {
    if (busy || !browser || !me.data) return;
    setBusy(true);
    try {
      if (checked) await turnOff();
      else await turnOn(browser);
    } finally {
      setBusy(false);
    }
  };

  /** 이전 화면으로 돌아가요. 주소를 바로 열어 기록이 없으면 MY 홈으로 가요. */
  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.replace(MY_HOME_PATH);
  };

  return {
    me,
    /** 스위치를 그려도 되는지(내 정보와 브라우저 상태를 모두 읽었는지) */
    ready: Boolean(me.data) && browser !== null,
    checked,
    busy,
    iosHint: browser?.iosHint ?? false,
    sheetOpen,
    closeSheet: () => setSheetOpen(false),
    toggle,
    goBack,
  };
}
