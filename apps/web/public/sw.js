// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 웹 푸시 서비스 워커
// 📍 이 파일: apps/web/public/sw.js
// 🔨 상태: 구현(2026-12-30) — 푸시 받기 · 알림 클릭 시 이동. 서버 발송은 아직 연결 전이라 개발자도구로 시험해요.
// 🔗 협력 및 연결 — 화면 쪽은 src/lib/web-push.ts가 이 파일을 등록하고(`/sw.js`), features/web-push가 구독해요.
// 📚 근거 — 정책 01 §6.6(`sw.js`는 A: 푸시 받기 · 알림 클릭 시 이동), 07 §3(Service Worker · Push · Notification API)
// ══════════════════════════════════════════════════════════════
//
// 서비스 워커는 "탭이 닫혀 있어도 브라우저가 대신 깨워 주는 백그라운드 직원"이에요.
// 이 파일은 일반 화면 코드가 아니라 브라우저가 따로 실행해서 import·번들러·TypeScript를 쓰지 않아요.
//
// 서비스 워커가 하는 일 : 푸시가 오면 알림을 띄운다, 알림을 누르면 화면을 연다 -> 2가지 동작
// 서버가 보내는 푸시 내용(payload) :
//   — 서버 발송 PR이 이 모양을 지켜요
//   { "title": "알림 제목", "body": "알림 내용", "url": "/notices/12", "tag": "선택: 같은 값이면 알림 1개로 합쳐 줘요" }
//   - title만 필수예요(없으면 `길냥`). url은 이 사이트 안 경로만 써요(다른 주소면 홈으로 가요).
//   - 공지 푸시는 url이 `/notices/:id`예요.

const DEFAULT_TITLE = '길냥';
const ICON = '/icons/icon-192.png';
const HOME = '/';

// 새 버전의 서비스 워커가 올라오면 기다리지 않고 바로 교체해요(화면 코드를 바꿔도 낡은 워커가 남지 않게).
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

/** 서버가 보낸 내용을 읽어요. JSON이 아니거나 비어 있어도 알림은 띄워야 해서(안 띄우면 브라우저가 구독을 끊어요) 오류를 던지지 않아요. */
function readPayload(event) {
  if (!event.data) return {};
  try {
    const json = event.data.json();
    return json && typeof json === 'object' ? json : {};
  } catch {
    return { body: event.data.text() };
  }
}

/** 이 사이트 안의 경로만 허용해요. 다른 사이트 주소나 잘못된 값이면 홈이에요. */
function safeUrl(value) {
  try {
    const url = new URL(typeof value === 'string' ? value : HOME, self.location.origin);
    return url.origin === self.location.origin
      ? url.href
      : new URL(HOME, self.location.origin).href;
  } catch {
    return new URL(HOME, self.location.origin).href;
  }
}

// 푸시가 도착하면 시스템 알림을 띄워요.
self.addEventListener('push', (event) => {
  const payload = readPayload(event);
  const title = typeof payload.title === 'string' && payload.title ? payload.title : DEFAULT_TITLE;
  const options = {
    body: typeof payload.body === 'string' ? payload.body : '',
    icon: ICON,
    data: { url: safeUrl(payload.url) },
  };
  if (typeof payload.tag === 'string' && payload.tag) options.tag = payload.tag;

  event.waitUntil(self.registration.showNotification(title, options));
});

// 알림을 누르면 열려 있는 길냥 탭을 해당 화면으로 옮기고, 없으면 새 탭으로 열어요.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = safeUrl(event.notification.data && event.notification.data.url);

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const existing = windows.find(
        (client) => new URL(client.url).origin === self.location.origin,
      );
      if (existing) {
        try {
          await existing.focus();
          await existing.navigate(target);
          return;
        } catch {
          // navigate가 없거나 막힌 브라우저에서는 아래에서 새 창으로 열어요.
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});
