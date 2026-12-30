// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 웹 푸시 내용(payload) 계약
// 📍 이 파일: apps/server/src/web-push/web-push.types.ts
// 🔨 상태: 구현(2026-12-30, 브랜치 feat/web-push-send)
// 🔗 협력 및 연결 — public/sw.js(받는 쪽), web-push.sender.ts(보내는 쪽), notifications/notification-push-payload.ts(내용 만들기)
// 📚 근거 — 정책 01 §6.5·§6.6, apps/web/public/sw.js 머리 주석(푸시 내용 계약)
// ══════════════════════════════════════════════════════════════
//
// 서버가 푸시로 보내는 내용이에요. `public/sw.js`가 이 모양을 그대로 읽어서 알림을 띄워요.
//   - title: 필수. 없으면 sw.js가 `길냥`으로 보여 줘요.
//   - body : 알림 본문(선택).
//   - url  : 눌렀을 때 이동할 **이 사이트 안 경로**(선택). 다른 사이트 주소를 넣으면 sw.js가 홈으로 보내요.
//   - tag  : 같은 값이면 알림이 1개로 합쳐져요(선택).
export interface PushPayload {
  title: string;
  body?: string;
  url?: string;
  tag?: string;
}
