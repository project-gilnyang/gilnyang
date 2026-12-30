// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 전역 응답 인터셉터 (503 점검 · 403 정지 · 401 갱신)
// 📍 이 파일: packages/api/src/client/refresh-interceptor.ts
// 🔨 상태: 구현(2026-12-23) — 갱신은 사용자 앱(web) 전용. 어드민은 refresh가 없어서(8시간 access만) 어드민 API(`/api/admin/v1`)의 401은 갱신하지 않고
//         admin 앱에 "운영자 로그인이 풀렸다"고 알리기만 해요(onAdminUnauthenticated, 2026-12-23 `A1`).
// 🔗 협력 및 연결 — axios-instance.ts(생성 직후 installApiInterceptors를 불러요), index.ts(setApiErrorHandlers 내보내기),
//                   apps/web providers/ApiErrorHandlerBridge.tsx(이동 · 캐시 비우기를 등록해요),
//                   apps/admin providers/AdminApiErrorHandlerBridge.tsx(어드민 401 이동을 등록해요)
// 📚 근거 — 07 §4.1(전역 인터셉터 표) · §4.9(갱신 흐름), 01 §6.2(refresh), 01 §8(`USER_SUSPENDED` · `MAINTENANCE`)
// ══════════════════════════════════════════════════════════════
//
// 🧭 이 파일이 하는 일
//   모든 API 요청(orval 훅 → axios 인스턴스)의 "응답"을 한 곳에서 지켜보다가, 아래 세 가지는 화면마다 처리하지 않고 여기서 처리해요.
//
//   응답                      | 하는 일
//   --------------------------|-----------------------------------------------------------
//   503 + code MAINTENANCE    | 점검 화면으로 이동해 달라고 web에 알려요 (onMaintenance)
//   403 + code USER_SUSPENDED | 정지 화면으로 이동해 달라고 web에 알려요 (onSuspended)
//   401                       | `POST /auth/refresh`를 한 번 보내고, 성공하면 원래 요청을 다시 보내요.
//                             | 실패하면 로그인이 풀렸다고 web에 알려요 (onUnauthenticated)
//   401 (어드민 API)         | 갱신 없이 운영자 로그인이 풀렸다고 admin에 알려요 (onAdminUnauthenticated).
//                             | 로그인 요청(`POST /auth/login`) 자체의 401은 비밀번호가 틀린 것이라 알리지 않아요.
//
//   그 밖의 응답(404 · 409 · 400 등)은 건드리지 않아요. 호출한 화면이 처리해요.
//
// 🔁 401 갱신 규칙 (정책 07 §4.9)
//   - 동시에 요청이 여러 개 401을 받아도 refresh는 **딱 한 번**만 보내고 결과를 모두 같이 써요(refreshPromise 공유).
//   - 갱신 뒤 다시 보낸 요청이 또 401이면 더 갱신하지 않고 그대로 실패시켜요(`_retried` 표시) — 무한 반복 방지.
//   - `refresh` 요청 자체의 401은 다시 갱신하지 않아요. `logout`의 401도 마찬가지예요.
//   - refresh가 **401**로 실패했을 때만 "로그인이 풀렸다"로 봐요(만료 · 90일 · 탈퇴 · 서명 오류).
//     네트워크 오류로 실패한 건 로그인이 풀린 게 아니라서 알리지 않아요.
//   - refresh가 **403 USER_SUSPENDED**로 실패하면(정지, 쿠키는 그대로) 이 요청도 아래 정지 처리를 지나가므로
//     정지 화면으로 보내요. 원래 요청에는 refresh의 403을 돌려줘서, 화면이 "정지"로 읽게 해요.
//
// ⚠️ 설치 시점: 컴포넌트의 useEffect가 아니라 **이 모듈이 불러와질 때** 바로 설치해요(axios-instance.ts 맨 아래).
//    자식 컴포넌트의 요청이 부모의 useEffect보다 먼저 나가는데, axios는 요청을 보낼 때 인터셉터 목록을 정하기 때문이에요.
//    이동 같은 앱 동작은 web이 나중에 `setApiErrorHandlers`로 등록해요(응답은 비동기라 등록이 먼저 끝나 있어요).
import { isAxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';

declare module 'axios' {
  interface AxiosRequestConfig {
    /** 갱신 후 다시 보낸 요청이라는 표시예요. 이 요청이 또 401이어도 다시 갱신하지 않아요. */
    _retried?: boolean;
  }
}

/** 서버 오류 코드(`@gilnyang/shared`의 ERROR_CODES와 같은 값이에요. 의존성을 늘리지 않으려고 값만 적었어요). */
const CODE_MAINTENANCE = 'MAINTENANCE';
const CODE_USER_SUSPENDED = 'USER_SUSPENDED';

const REFRESH_PATH = '/api/v1/auth/refresh';
/** 401이 와도 갱신하지 않는 요청이에요. */
const NO_REFRESH_PATHS: readonly string[] = [REFRESH_PATH, '/api/v1/auth/logout'];

/** web이 등록하는 앱 동작이에요. 등록하지 않은 동작은 그냥 건너뛰어요. */
export interface ApiErrorHandlers {
  /** 503 MAINTENANCE — 점검 화면으로 이동 */
  onMaintenance: () => void;
  /** 403 USER_SUSPENDED — 정지 화면으로 이동 */
  onSuspended: () => void;
  /** refresh까지 401로 실패 — 로그인이 풀림(캐시 비우기 + 비로그인 홈으로 이동은 web이 정해요) */
  onUnauthenticated: () => void;
  /** 어드민 API가 401 — 운영자 로그인이 풀림(admin 앱이 캐시를 비우고 `/login`으로 이동해요). 로그인 요청의 401은 알리지 않아요. */
  onAdminUnauthenticated: () => void;
}

let handlers: Partial<ApiErrorHandlers> = {};

/**
 * 앱 동작을 등록해요. 돌려주는 함수를 부르면 등록을 풀어요(React `useEffect`의 정리 함수로 쓰세요).
 *
 * @example
 * useEffect(() => setApiErrorHandlers({ onMaintenance: () => router.replace('/maintenance') }), [router]);
 */
export function setApiErrorHandlers(next: Partial<ApiErrorHandlers>): () => void {
  handlers = next;
  return () => {
    // 다른 곳이 이미 덮어썼다면 그걸 지우지 않아요.
    if (handlers === next) handlers = {};
  };
}

/** 어드민 API 주소의 앞부분이에요. 어드민은 refresh가 없어요(access 8시간만, 정책 07 §7.5). */
const ADMIN_API_PREFIX = '/api/admin/v1';
/** 어드민 로그인 요청이에요. 이 요청의 401은 "비밀번호가 틀림"이라 로그인이 풀린 것으로 보지 않아요. */
const ADMIN_LOGIN_PATH = `${ADMIN_API_PREFIX}/auth/login`;

/**
 * 쿼리스트링을 뗀 요청 주소가 갱신 제외 대상인지 봐요.
 * 어드민 API는 사용자용 refresh를 부르면 안 돼서(어드민 서버에는 없는 주소라 404가 나와 원래 401이 가려져요) 제외해요.
 */
function isNoRefreshRequest(url: string | undefined): boolean {
  if (!url) return false;
  const path = url.split('?')[0] ?? url;
  return NO_REFRESH_PATHS.includes(path) || path.startsWith(ADMIN_API_PREFIX);
}

/** 쿼리스트링을 뗀 요청 주소가 "로그인 요청을 뺀 어드민 API"인지 봐요. */
function isAdminSessionRequest(url: string | undefined): boolean {
  if (!url) return false;
  const path = url.split('?')[0] ?? url;
  return path.startsWith(ADMIN_API_PREFIX) && path !== ADMIN_LOGIN_PATH;
}

function readErrorCode(data: unknown): unknown {
  return typeof data === 'object' && data !== null && 'code' in data
    ? (data as { code: unknown }).code
    : undefined;
}

/** 진행 중인 refresh 요청이에요. 동시에 401이 여러 개여도 이 하나를 같이 기다려요. */
let refreshPromise: Promise<void> | null = null;

function refreshSession(instance: AxiosInstance): Promise<void> {
  refreshPromise ??= instance
    .post(REFRESH_PATH)
    .then(
      () => undefined,
      (refreshError: unknown) => {
        // 알림은 요청마다가 아니라 refresh 한 번에 한 번만 보내요(요청 여러 개가 같은 실패를 기다리기 때문이에요).
        // 로그인이 풀린 것(401)만 알려요. 정지(403)·점검(503)은 refresh 요청이 위 인터셉터에서 이미 처리했고,
        // 네트워크 오류는 로그인과 무관해요.
        if (isAxiosError(refreshError) && refreshError.response?.status === 401) {
          handlers.onUnauthenticated?.();
        }
        throw refreshError;
      },
    )
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

/** 인스턴스에 전역 응답 인터셉터를 설치해요. 인스턴스당 한 번만 불러요(axios-instance.ts). */
export function installApiInterceptors(instance: AxiosInstance): void {
  instance.interceptors.response.use(undefined, async (error: unknown) => {
    // 응답 자체가 없는 오류(네트워크 끊김 등)와 우리가 처리하지 않는 오류는 그대로 돌려줘요.
    if (!isAxiosError(error) || !error.response || !error.config) return Promise.reject(error);

    const { status, data } = error.response;
    const config: InternalAxiosRequestConfig = error.config;
    const code = readErrorCode(data);

    if (status === 503 && code === CODE_MAINTENANCE) {
      handlers.onMaintenance?.();
      return Promise.reject(error);
    }
    if (status === 403 && code === CODE_USER_SUSPENDED) {
      handlers.onSuspended?.();
      return Promise.reject(error);
    }

    // 어드민은 갱신이 없으니 401이면 곧바로 알려요(요청마다 부르므로 중복 이동은 받는 쪽이 막아요).
    if (status === 401 && isAdminSessionRequest(config.url)) {
      handlers.onAdminUnauthenticated?.();
      return Promise.reject(error);
    }

    if (status !== 401 || config._retried || isNoRefreshRequest(config.url)) {
      return Promise.reject(error);
    }

    try {
      await refreshSession(instance);
    } catch (refreshError) {
      // (로그인이 풀렸다는 알림은 refreshSession 안에서 refresh 한 번에 한 번만 보냈어요.)
      // 화면이 실패 이유를 정확히 읽도록, 응답이 있는 refresh 오류를 돌려줘요(없으면 원래 오류).
      return Promise.reject(
        isAxiosError(refreshError) && refreshError.response ? refreshError : error,
      );
    }

    return instance.request({ ...config, _retried: true });
  });
}
