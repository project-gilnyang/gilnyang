// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 브라우저용 axios 인스턴스 (orval 훅이 요청을 보낼 때 쓰는 "택배 기사")
// 📍 이 파일: packages/api/src/client/axios-instance.ts
// 🔨 상태: 기본형 구현(2026-12-20) + 전역 인터셉터 연결(2026-12-23, 503·403·401 갱신은 refresh-interceptor.ts).
// 🔗 협력 및 연결 — orval.config.ts(`mutator`로 이 파일의 `customInstance`를 연결), refresh-interceptor.ts(아래 맨 끝에서 설치).
// 📚 근거 — 07 §4.1(axios 인스턴스 1개, orval 훅이 이 인스턴스를 쓰도록 `mutator`), §4.9(같은 주소·쿠키 자동 전송).
// ══════════════════════════════════════════════════════════════
//
// 🧭 이 파일이 하는 일
//    orval이 만든 훅(`useGetCatsMine` 등)은 요청을 직접 보내지 않고 이 파일의 `customInstance`에게 맡겨요.
//    그래서 요청 설정(주소 앞부분, 쿠키, 오류 처리)을 여기 한 곳에서만 바꾸면 모든 API 호출에 적용돼요.
//
//    컴포넌트 → orval 훅(useXxx) → TanStack Query → customInstance(여기) → axios → 서버
//
// 🔑 baseURL을 비워 둔 이유
//    정책 07 §4.1 표에는 baseURL이 `/api/v1`로 적혀 있지만, orval이 읽는 Swagger JSON의 주소가 이미
//    `/api/v1/cats`처럼 앞부분을 포함해요(서버 RouterModule이 붙여서요). 여기서 또 `/api/v1`을 붙이면
//    `/api/v1/api/v1/cats`가 돼요. 그래서 비워 두고 생성된 주소를 그대로 써요(사용자 결정 전 제안, 정책 미개정).
//    web·admin은 같은 도메인의 rewrites로 서버에 연결되므로 쿠키는 브라우저가 자동으로 보내요(`withCredentials` 불필요).
//
// 🛡️ 전역 인터셉터 (2026-12-23, 이 파일 맨 아래에서 설치)
//    - 503 `MAINTENANCE` → 점검 화면, 403 `USER_SUSPENDED` → 정지 화면
//    - 401 → refresh 1회 → 원래 요청 다시 보내기(동시에 401이 여러 개 나도 refresh는 한 번만)
//    자세한 규칙은 refresh-interceptor.ts에 있어요. 그 밖의 오류(404·409·400 등)는 호출한 화면이 그대로 받아요.

import axios, { type AxiosError, type AxiosRequestConfig } from 'axios';

import { installApiInterceptors } from './refresh-interceptor';

/** 브라우저에서 쓰는 axios 인스턴스. 전역 응답 인터셉터가 이 인스턴스에 붙어 있어요(아래). */
export const axiosInstance = axios.create({ baseURL: '' });

// 모듈이 불러와질 때 바로 설치해요(컴포넌트 useEffect에서 설치하면 먼저 나간 요청이 빠져요).
installApiInterceptors(axiosInstance);

/**
 * orval이 호출하는 함수예요(`orval.config.ts`의 `mutator.name`과 같은 이름).
 * 응답에서 `data`만 꺼내 돌려줘서 훅이 `{ data }`를 한 번 더 벗기지 않아도 돼요.
 * `options`는 호출하는 쪽이 요청마다 덧붙이는 설정이에요(예: 업로드 진행률 `onUploadProgress`).
 */
export const customInstance = <T>(
  config: AxiosRequestConfig,
  options?: AxiosRequestConfig,
): Promise<T> => axiosInstance({ ...config, ...options }).then(({ data }) => data as T);

/** orval이 훅의 오류 타입으로 써요. 서버 오류 본문(`{ code, message }`)은 `error.response?.data`에 있어요. */
export type ErrorType<Error> = AxiosError<Error>;

/** orval이 요청 본문 타입으로 써요. 지금은 그대로 쓰고, 나중에 변환이 필요하면 여기서 바꿔요. */
export type BodyType<BodyData> = BodyData;
