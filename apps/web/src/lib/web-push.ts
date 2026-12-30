// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 웹 푸시 브라우저 도우미
// 📍 이 파일: apps/web/src/lib/web-push.ts
// 🔨 상태: 구현(2026-12-30) — 알림 설정 `MY11`과 로그아웃이 함께 써요.
// 🔗 협력 및 연결 — features/web-push/hooks/useWebPush.ts(구독), features/users·suspended의 로그아웃 훅(이 브라우저 endpoint 전달),
//    public/sw.js(등록 대상)
// 📚 근거 — 정책 01 §6.6(지원 확인 → 권한 → 구독), §6.7(로그아웃 때 이 브라우저의 구독 삭제)
// ══════════════════════════════════════════════════════════════
//
// 브라우저의 내장된 기능(`navigator.serviceWorker`·`PushManager`·`Notification`)을
// 직접 부르는 함수만 모아 뒀어요.
// 화면·훅은 여기 함수만 부르면 돼요. 모든 함수는 브라우저에서만 호출해요(서버 렌더링 중에는 부르지 않아요).

export const SERVICE_WORKER_PATH = '/sw.js';

/** 서버 `POST /me/push-subscriptions`가 받는 모양이에요. */
export interface PushSubscriptionPayload {
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** 이 브라우저가 웹 푸시를 쓸 수 있는지 확인해요(서비스 워커 · 푸시 · 알림이 모두 있어야 해요). */
export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

/**
 * iPhone·iPad인데 홈 화면에 추가하지 않은 상태인지 확인해요.
 * iOS는 홈 화면에 추가한 앱에서만 웹 푸시가 돼서(정책 01 §6.6) 이때는 안내 문구를 보여 줘요.
 */
export function isIosWithoutHomeScreen(): boolean {
  if (typeof window === 'undefined') return false;
  // iPadOS 13+는 Mac처럼 보여서 터치 점 수로 함께 확인해요.
  const isIos =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return isIos && !isStandalone;
}

/** VAPID 공개키(URL-safe base64 글자)를 `subscribe()`가 받는 바이트 배열로 바꿔요. */
export function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const standard = padded.replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(standard);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

/** 브라우저의 구독 객체를 서버가 받는 `{ endpoint, p256dh, auth }`로 바꿔요. 키가 빠져 있으면 null이에요. */
export function toSubscriptionPayload(
  subscription: PushSubscription,
): PushSubscriptionPayload | null {
  const json = subscription.toJSON();
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;
  if (!json.endpoint || !p256dh || !auth) return null;
  return { endpoint: json.endpoint, p256dh, auth };
}

/** `/sw.js`를 브라우저에 등록하고 사용할 준비가 될 때까지 기다려요. 이미 등록돼 있으면 그대로 돌려줘요. */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration> {
  await navigator.serviceWorker.register(SERVICE_WORKER_PATH);
  return navigator.serviceWorker.ready;
}

/**
 * 이 브라우저의 푸시 구독을 돌려줘요. 구독이 없으면 null이에요.
 * 서비스 워커를 새로 등록하지 않고 이미 등록된 것만 봐요(알림 설정을 열 때마다 등록하지 않으려고요).
 */
export async function getCurrentSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration(SERVICE_WORKER_PATH);
  return registration ? registration.pushManager.getSubscription() : null;
}

/**
 * 로그아웃 때 서버에 알려 줄 "이 브라우저의 구독 endpoint"예요. 없거나 읽지 못하면 undefined예요.
 * 로그아웃은 막히면 안 돼서 어떤 오류도 던지지 않아요(못 읽으면 구독 삭제만 건너뛰고 로그아웃해요).
 */
export async function getCurrentPushEndpoint(): Promise<string | undefined> {
  try {
    return (await getCurrentSubscription())?.endpoint;
  } catch {
    return undefined;
  }
}

/** 이 브라우저의 구독을 가져오고, 없으면 새로 만들어요(알림 권한이 허용된 뒤에 불러요). */
export async function subscribeToPush(vapidPublicKey: string): Promise<PushSubscription> {
  const registration = await registerServiceWorker();
  const existing = await registration.pushManager.getSubscription();
  if (existing) return existing;
  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
  });
}
