# 06. 길냥 API 한 장 목록 (81개)

> **API를 찾아볼 때 쓰는 목록이에요.** 각 API의 자세한 정책 · 요청/응답 예시는 **주인 담당 문서**에 있어요.
> 실제 필드 이름 · 타입은 백엔드 **Swagger가 최종 기준**이에요(이 문서와 다르면 Swagger를 따르고 이 문서를 고쳐 주세요).
> 기준: [00 공통](./00_공통_아키텍처_및_Cron_규칙.md) · [01 A](./01_A_인증_회원_운영어드민.md) · [02 B](./02_B_도감_AI_공용업로드.md) · [03 C](./03_C_지도_밥자리_위치.md) · [04 D](./04_D_SOS_돌봄일지_승급.md) · [05 E](./05_E_인프라_공통UI_콘텐츠어드민.md) · R&R 분배표(2026.12.04) · 최종 정리 2026.12.04

---

## 0. 한눈에 보기

| 담당     | 영역                                                     | 사용자 앱 | 어드민 | 합계   | 문서  |
| -------- | -------------------------------------------------------- | --------- | ------ | ------ | ----- |
| **A**    | 인증 · 회원 · 알림 · 웹 푸시 · 점검 / `A1` · `A3` · `A5` | 14        | 9      | 23     | 01 §8 |
| **B**    | 공용 업로드 · 도감 · AI · 고양이 상세 · 안부             | 11        | 0      | 11     | 02 §8 |
| **C**    | 지도 핀 · 밥자리 · 동네 검색 · 활동 동네 / `A6`          | 11        | 4      | 15     | 03 §8 |
| **D**    | 급식 SOS · 돌봄 일지 · 승급                              | 16        | 0      | 16     | 04 §8 |
| **E**    | 공지 · 초대 코드 / `A2` · `A4` · `A7`                    | 4         | 12     | 16     | 05 §8 |
| **합계** |                                                          | **56**    | **25** | **81** |       |

> 변경 이력: 2026.12.02 재분배(총량 같음) → 2026.12.03 `POST /auth/refresh` 추가로 77 → **78** → 2026.12.04 R&R(A~E)로 담당만 다시 나눔(총량 같음). → 2026-12-23 C `GET /map/cats` 추가로 **79** → 2026-12-23 D `POST /guardian/invite-codes/check` 추가로 **80** → 2026-12-31 A 소셜 로그인을 `POST` 1개에서 `GET` 시작 · 콜백 2개로 나눠 **81**(구현은 2026-12-22, 01 §6.2).
> 팀에서 "약 77개"로 알고 있던 숫자는 refresh API가 추가되기 전 값이에요. **지금은 81개가 맞아요.**
> 💡 소셜 로그인은 브라우저가 주소로 이동하는 GET 2개(시작 · 콜백)라서 axios · Swagger · orval에는 없어요. 개발용 우회 로그인(`/dev/...`)은 운영에 없어서 세지 않아요.

---

## 1. 공통 규칙

### 1.1 주소 · 인증

| 구분      | 주소 앞부분                         | 인증 쿠키                                                | 점검(503)                      |
| --------- | ----------------------------------- | -------------------------------------------------------- | ------------------------------ |
| 사용자 앱 | `gilnyang.com/api/v1/*`             | `__Host-gn_at`(30분) · `__Secure-gn_rt`(14일, 최대 90일) | 적용 (`GET /maintenance` 제외) |
| 어드민    | `admin.gilnyang.com/api/admin/v1/*` | `__Host-gn_admin_at`(8시간, refresh 없음)                | **제외**                       |

- 앱과 API는 Next.js `rewrites`로 **같은 주소** — CORS 없음, NestJS는 외부에 공개하지 않아요. 도메인 이름은 예시예요.
- 쿠키는 브라우저가 자동으로 보내요. 프론트는 토큰을 저장하거나 `Authorization` 헤더를 붙이지 않아요.
- 토큰에는 사용자 ID만 있어요. 역할 · 상태는 서버가 DB에서 매번 확인해요.

### 1.2 가드 약어 (이 문서 표에서 사용 — 모두 A가 만듦)

| 약어    | 가드                  | 실패                                                    |
| ------- | --------------------- | ------------------------------------------------------- |
| **M**   | `maintenanceGuard`    | `503 MAINTENANCE`                                       |
| **A**   | `authGuard` (DB 조회) | `401`                                                   |
| **oA**  | `optionalAuth`        | — (비로그인도 통과). 정지 사용자면 `403 USER_SUSPENDED` |
| **S**   | `suspendedUserGuard`  | `403 USER_SUSPENDED`                                    |
| **G**   | `guardianGuard`       | `403`                                                   |
| **Adm** | `adminAuthGuard`      | `401`                                                   |

### 1.3 오류 응답 형식 · 화면

```json
{ "code": "STATE_CHANGED", "message": "상태가 바뀌었어요. 다시 확인해 주세요." }
```

| HTTP                 | 뜻                                           | 처리 위치 | 화면                                                                |
| -------------------- | -------------------------------------------- | --------- | ------------------------------------------------------------------- |
| `503`                | 점검 중 (`startAt`, `endAt`, `message` 포함) | 전역 (A)  | `㊽-1`                                                              |
| `403 USER_SUSPENDED` | 정지 계정                                    | 전역 (A)  | `㊽-2`                                                              |
| `401`                | 토큰 없음 · 만료                             | 전역 (A)  | refresh 1회 → 실패하면 `①` (어드민 `A1`)                            |
| `404`                | 없음 · 삭제 · 권한 밖 (있는지 숨김)          | 각 화면   | `㉟` (예외: `㉞`). `㊱` · `㊱-1`은 `200` + `closeReason` (04 §6.11) |
| `409`                | 동시에 바뀜 · 상태 충돌                      | 각 화면   | 새로고침 + 스낵바                                                   |
| `400`                | 검증 실패 · 날짜 지남 · 14일 제한            | 각 화면   | 서버 문구 스낵바                                                    |

> ✅ `code` 값은 `packages/shared/src/errors/error-codes.ts`(틀 E, 각자 추가)에 모아요(2026-12-15 확정, 00 §12 X2).

### 1.4 API 계약 만들기 (✅ 2026.12.03)

```mermaid
flowchart LR
    A["NestJS DTO<br/>class-validator + @ApiProperty"] --> B["Swagger 문서<br/>/api/v1 · /api/admin/v1 따로"]
    B --> C["orval 생성 (설정 A)"]
    C --> D["packages/api<br/>타입 · TanStack Query 훅 ·<br/>zod 스키마 · 서버용 fetch 함수"]
    D --> E["프론트에서 import"]
```

| 규칙    | 내용                                                                                                                |
| ------- | ------------------------------------------------------------------------------------------------------------------- |
| 순서    | **백엔드 먼저** 만들고 Swagger를 처음부터 붙여요                                                                    |
| 생성물  | `packages/api`는 **직접 고치지 않아요.** API를 바꾼 담당이 orval을 다시 돌려 PR에 포함 (CI가 차이를 검사 — 08 §8.2) |
| 글자 수 | 프론트 · 백엔드 모두 `countGraphemes`(이모지 1자). `MaxLength` · zod `.max()` 금지                                  |

### 1.5 이미지 주소 응답 규칙 (✅ 2026.12.03)

| 이미지                                              | 응답 값                                                                                                                          |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 고양이 누끼 · AI 배경                               | `https://img.gilnyang.com/...` 고정 주소                                                                                         |
| 밥자리 사진 · 승급 B 증빙 · 프로필 사진 · 원본 사진 | DB에는 S3 키 → **권한을 확인한 응답에서만** 5분 서명 URL (B의 `ImageUrlService.sign`). 프론트는 저장하지 않고 만료되면 다시 조회 |

### 1.6 ⚠️ 주소 등록 순서

| 먼저 등록                          | 나중에 등록                         | 담당 | 이유                      |
| ---------------------------------- | ----------------------------------- | ---- | ------------------------- |
| `GET /api/v1/cats/mine`            | `GET /api/v1/cats/:catId`           | B    | 반대면 `mine`를 ID로 읽음 |
| `GET /api/v1/feeding-spots/nearby` | `GET /api/v1/feeding-spots/:spotId` | C    | 같은 이유                 |

> `/feeding-spots/:spotId/sos` · `/care-log` · `/care-memo`는 **D의 컨트롤러**, `/feeding-spots`와 `/feeding-spots/:spotId`는 **C의 컨트롤러**예요. 앞부분이 같으니 경로를 끝까지 써서 등록해요.

---

## 2. 사용자 앱 API (56개, 앞에 `/api/v1`)

### 2.1 A — 인증 · 회원 · 알림 · 웹 푸시 · 점검 (14개)

| #   | Method | 주소                             | 가드     | 하는 일                                                                                                                                                                                          |
| --- | ------ | -------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | GET    | `/auth/oauth/:provider/login`    | **없음** | 소셜 로그인 시작. `returnTo`(위저드 Step 0만)를 받고 `state` · PKCE 임시 쿠키 2개를 심은 뒤 카카오 · 네이버로 302. 브라우저 주소 이동이라 axios · Swagger · orval 제외, 점검 가드 없음 (01 §6.2) |
| 1-1 | GET    | `/auth/oauth/:provider/callback` | **없음** | 카카오 · 네이버 로그인/가입. 14일 재가입 차단 `⓪-2`, 정지는 쿠키 발급 후 `/suspended`, 신규 자동 닉네임(가입이 닫혀 있으면 `SIGNUP_CLOSED`), 모든 실패는 JSON이 아니라 `/login?error=` 이동      |
| 2   | POST   | `/auth/refresh`                  | M        | refresh 쿠키 → 서명 · 90일 상한 · `status = ACTIVE` 확인 → 새 쿠키 2개(**204 본문 없음**). 정지면 `403 USER_SUSPENDED`(쿠키 유지), 그 밖의 실패 `401` + 쿠키 삭제                                |
| 3   | POST   | `/auth/logout`                   | M, A     | 쿠키 2개 삭제 + 이 브라우저 웹 푸시 구독 삭제 (**204 본문 없음**)                                                                                                                                |
| 4   | DELETE | `/users/me`                      | M, A, S  | 탈퇴 (익명화 · 14일 해시 · B · C · D · E 함수 호출). 코드는 `UsersModule`이 아닌 탈퇴 전용 module (00 §6.5). 성공 **204 본문 없음** + 쿠키 2개 삭제                                              |
| 5   | GET    | `/me`                            | M, A, S  | 내 정보 + 최근 승급 신청 상태 + `pushEnabled` (`MY1`~`MY4`, `MY11`). `Cache-Control: no-store`                                                                                                   |
| 6   | PATCH  | `/me/profile`                    | M, A, S  | 닉네임 2~10자 · 사진(바뀐 것만 보내는 부분 수정, 응답은 `GET /me` 모양). 중복 · 금칙어 → `MY6`                                                                                                   |
| 7   | GET    | `/notifications`                 | M, A, S  | 활동 알림 (커서 무한 스크롤)                                                                                                                                                                     |
| 8   | PATCH  | `/notifications/:id/read`        | M, A, S  | 한 건 읽음                                                                                                                                                                                       |
| 9   | GET    | `/notifications/unread-count`    | M, A, S  | 빨간 점 (활동 + 공지)                                                                                                                                                                            |
| 10  | POST   | `/me/push-subscriptions`         | M, A, S  | 웹 푸시 구독 (`endpoint` UPSERT, `push_enabled = TRUE`). 성공 204                                                                                                                                |
| 11  | DELETE | `/me/push-subscriptions`         | M, A     | 이 브라우저 구독 삭제(`endpoint`). 성공 204                                                                                                                                                      |
| 12  | PATCH  | `/me/push-setting`               | M, A, S  | 알림 받기 켜기 · 끄기(`{ enabled }`, 구독 행은 유지). 성공 204                                                                                                                                   |
| 13  | GET    | `/maintenance`                   | **없음** | 점검 여부 (점검 중에도 응답)                                                                                                                                                                     |

### 2.2 B — 공용 업로드 · 도감 · AI · 고양이 상세 · 안부 (11개)

| #   | Method | 주소                               | 가드    | 하는 일                                                                                                                                  |
| --- | ------ | ---------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | POST   | `/uploads/images`                  | M, A, S | **공용 업로드**: 프로필 · 승급 B 증빙 · 밥자리 사진(`purpose` 선택, 파일 필드 `file`, 20MB 초과 `413`) → EXIF 제거 → 비공개 버킷 → S3 키 |
| 2   | POST   | `/cat-analyses`                    | M, A, S | 도감 사진 1장 + 현장인증 + 촬영 월(선택, 1~12) → AI 분석 시작 (해시는 서버 계산, 1시간 유효, 파일 필드 `file`, 20MB 초과 `413`)          |
| 3   | GET    | `/cat-analyses/:analysisId`        | M, A    | 진행 상태 · 결과 (폴링)                                                                                                                  |
| 4   | POST   | `/cat-analyses/:analysisId/cancel` | M, A    | `취소하고 돌아가기`                                                                                                                      |
| 5   | POST   | `/cats`                            | M, A, S | 발급 (분석 작업 1회 소비 · 도감 번호 · 레어 · 응급 알림)                                                                                 |
| 6   | PATCH  | `/cats/:catId`                     | M, A, S | 내 카드 수정 (사진 · 응급 · 레어 제외)                                                                                                   |
| 7   | GET    | `/cats/mine`                       | M, A, S | 안부 탭 — 내가 등록한 고양이 (`sort=latest\|oldest`, `cursor` · `limit` 기본 20 · 최대 50, `totalCount`, 숨김 배지 포함)                 |
| 8   | GET    | `/cats/:catId`                     | M, oA   | 상세. SEO 서버 렌더링(비로그인) + 브라우저 재조회(개인화). 숨김은 작성자만. 좌표는 작성자 본인만 정확한 값, 그 밖에는 흐린 값            |
| 9   | DELETE | `/cats/:catId`                     | M, A, S | 내 카드 소프트 삭제                                                                                                                      |
| 10  | POST   | `/cats/:catId/care`                | M, A, S | 안부 챙기기 + `care_count + 1`                                                                                                           |
| 11  | DELETE | `/cats/:catId/care`                | M, A, S | 해제 + `care_count - 1`                                                                                                                  |

### 2.3 C — 지도 · 밥자리 · 동네 (11개)

| #   | Method | 주소                      | 가드       | 하는 일                                                                                                                      |
| --- | ------ | ------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 1   | GET    | `/map/pins`               | M, oA      | **고양이 핀만** (화면 범위, `caredOnly`, 최대 300 + `truncated`). B `publicFilter`로 정지 · 숨김 · 삭제 제외. 좌표는 흐린 값 |
| 2   | GET    | `/feeding-spots/nearby`   | M, A, G, S | 3km 안 밥자리 핀 (**지도 밥자리 핀의 유일한 출처**, 최대 300 · `truncated`)                                                  |
| 3   | POST   | `/feeding-spots`          | M, A, G, S | 등록 (사진 1~3 · 별칭 ≤20 · 메모 ≤200 · 서버 3km 검증)                                                                       |
| 4   | GET    | `/feeding-spots/:spotId`  | M, A, G, S | 상세 + `view`(D `getSpotSosView`). 이웃 응답에 `address` 없음                                                                |
| 5   | PATCH  | `/feeding-spots/:spotId`  | M, A, G, S | 수정 (활성 SOS면 위치 변경 `400`)                                                                                            |
| 6   | DELETE | `/feeding-spots/:spotId`  | M, A, G, S | 삭제 (쿼리 `expectedSosStatus=NONE\|OPEN\|ACCEPTED` → `409`, D 함수로 SOS 마감 · 오늘 기록 정리)                             |
| 7   | GET    | `/neighborhoods/search`   | M, A, S    | 법정동 검색 (위저드 · 마이 공용)                                                                                             |
| 8   | GET    | `/me/neighborhoods`       | M, A, G, S | 활동 동네                                                                                                                    |
| 9   | POST   | `/me/neighborhoods`       | M, A, G, S | 동네 2 추가 (+14일)                                                                                                          |
| 10  | PATCH  | `/me/neighborhoods/:slot` | M, A, G, S | 동네 바꾸기 (14일 안이면 `400`)                                                                                              |
| 11  | GET    | `/map/cats`               | M, oA      | 하단 목록용 고양이 요약 (쿼리는 `map/pins`와 같음, 화면 중심에서 가까운 순 최대 20마리, 좌표 없음)                           |

### 2.4 D — 급식 SOS · 돌봄 일지 · 승급 (16개)

| #   | Method | 주소                                  | 가드       | 하는 일                                                                                |
| --- | ------ | ------------------------------------- | ---------- | -------------------------------------------------------------------------------------- |
| 1   | POST   | `/feeding-spots/:spotId/sos`          | M, A, G, S | SOS 작성 (밥자리당 활성 1개 · 오늘~다음 주 일요일 · 지난 시간대 `400` · 3km 이웃 알림) |
| 2   | GET    | `/feeding-sos/:sosId`                 | M, A, G, S | 상세 (`canView` + 수락자 예외, `㊱` · `㊱-1` · `㉟`)                                   |
| 3   | POST   | `/feeding-sos/:sosId/close`           | M, A, G, S | 요청자 마감 (`expectedStatus` → `409`)                                                 |
| 4   | POST   | `/feeding-sos/:sosId/accept`          | M, A, G, S | 수락 (원자 UPDATE, 남이 먼저면 `409` → `㉑`)                                           |
| 5   | POST   | `/feeding-sos/:sosId/give-up`         | M, A, G, S | 포기 → `OPEN` (자정 전)                                                                |
| 6   | POST   | `/feeding-sos/:sosId/complete`        | M, A, G, S | 완료 → 이웃 급식 기록 + C `changeFeedCount` (대상일 당일)                              |
| 7   | POST   | `/feeding-sos/:sosId/cancel-complete` | M, A, G, S | 완료 취소 (자정 전 · 새 SOS 있으면 `⑳-2`)                                              |
| 8   | GET    | `/care-logs/calendar`                 | M, A, G, S | 달력 범위 + 주황 점 날짜                                                               |
| 9   | GET    | `/care-logs?date=`                    | M, A, G, S | 그날 밥자리 · 급식 상태 · 메모 · `hasEverCreatedSpot`                                  |
| 10  | POST   | `/feeding-spots/:spotId/care-log`     | M, A, G, S | 오늘 급식 기록 (`targetDate` ≠ 오늘이면 `400`)                                         |
| 11  | DELETE | `/feeding-spots/:spotId/care-log`     | M, A, G, S | 오늘 급식 해제 (`SOS_NEIGHBOR`는 불가)                                                 |
| 12  | PUT    | `/feeding-spots/:spotId/care-memo`    | M, A, G, S | 오늘 메모 저장 · 수정 · 0자 삭제                                                       |
| 13  | POST   | `/guardian/promote-by-code`           | M, A, S    | 초대 코드 즉시 승급 (C `verifyRegion` → E `consume` → A `promote` → C `setInitial`)    |
| 14  | GET    | `/guardian/applications/me`           | M, A       | 내 심사 중 신청                                                                        |
| 15  | POST   | `/guardian/applications`              | M, A, S    | 승급 B 신청 (사진 1~5 · 소개 20~200 · 동네 1~2)                                        |
| 16  | POST   | `/guardian/invite-codes/check`        | M, A, S    | 초대 코드 확인만 (코드는 쓰지 않음, E `check`) · 발급자 종류 · 표시 이름               |

### 2.5 E — 공지 · 초대 코드 (4개)

| #   | Method | 주소               | 가드       | 하는 일                                    |
| --- | ------ | ------------------ | ---------- | ------------------------------------------ |
| 1   | GET    | `/notices`         | M, A, S    | 공지 목록                                  |
| 2   | GET    | `/notices/:id`     | M, A, S    | 공지 상세 + 읽음 기록 (삭제면 `404`)       |
| 3   | GET    | `/me/invite-codes` | M, A, G, S | 내 코드 + 발급 수 (사용자 비공개)          |
| 4   | POST   | `/me/invite-codes` | M, A, G, S | 발급 (평생 3개, A `incrementInviteIssued`) |

---

## 3. 어드민 API (25개, 앞에 `/api/admin/v1`, 점검 가드 제외)

| 화면 | 주인 | Method | 주소                                 | 가드      | 하는 일                                                                                                       |
| ---- | ---- | ------ | ------------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------- |
| `A1` | A    | POST   | `/auth/login`                        | 요청 제한 | 로그인 (`이메일 또는 비밀번호가 맞지 않아요.`)                                                                |
| `A1` | A    | POST   | `/auth/logout`                       | Adm       | 로그아웃                                                                                                      |
| `A1` | A    | GET    | `/auth/me`                           | Adm       | `Account` 이메일                                                                                              |
| `A3` | A    | GET    | `/users`                             | Adm       | 사용자 목록                                                                                                   |
| `A3` | A    | GET    | `/users/:userId`                     | Adm       | 상세                                                                                                          |
| `A3` | A    | POST   | `/users/:userId/suspend`             | Adm       | 정지 (D 함수로 요청 SOS 마감 · 수락 SOS 재오픈) · 성공 시 204 본문 없음 · 탈퇴 계정은 409 `ALREADY_WITHDRAWN` |
| `A3` | A    | POST   | `/users/:userId/unsuspend`           | Adm       | 정지 해제 · 성공 시 204 본문 없음 · 탈퇴 계정은 409 `ALREADY_WITHDRAWN`                                       |
| `A5` | A    | GET    | `/maintenance`                       | Adm       | 점검 설정                                                                                                     |
| `A5` | A    | PUT    | `/maintenance`                       | Adm       | 점검 저장 (즉시 적용)                                                                                         |
| `A6` | C    | GET    | `/contents/:type`                    | Adm       | 콘텐츠 목록 (`cats` · `feeding-spots`, `전체 N건`)                                                            |
| `A6` | C    | GET    | `/contents/:type/:id`                | Adm       | 상세 (`A6-3` 주소 · 지도 바로 표시)                                                                           |
| `A6` | C    | POST   | `/contents/:type/:id/hide`           | Adm       | 숨김 (B · C `setHidden` · 밥자리면 D `closeActiveBySpot` · 작성자 알림)                                       |
| `A6` | C    | POST   | `/contents/:type/:id/unhide`         | Adm       | 숨김 해제 (모달 없음)                                                                                         |
| `A2` | E    | GET    | `/guardian-applications`             | Adm       | 심사 목록 (`PENDING` 오래된 순, 20건)                                                                         |
| `A2` | E    | GET    | `/guardian-applications/:id`         | Adm       | 상세 (이전 신청 · 증빙 · 동네)                                                                                |
| `A2` | E    | POST   | `/guardian-applications/:id/approve` | Adm       | 즉시 승인 → **D `approve`** (경합 → `409`)                                                                    |
| `A2` | E    | POST   | `/guardian-applications/:id/reject`  | Adm       | 즉시 반려 → **D `reject`** (사유 없음)                                                                        |
| `A4` | E    | GET    | `/notices`                           | Adm       | 공지 목록                                                                                                     |
| `A4` | E    | GET    | `/notices/:id`                       | Adm       | 공지 상세                                                                                                     |
| `A4` | E    | POST   | `/notices`                           | Adm       | 등록 + 웹 푸시 (A `sendNoticePush`)                                                                           |
| `A4` | E    | PATCH  | `/notices/:id`                       | Adm       | 수정 (게시일 유지 · 재알림 없음)                                                                              |
| `A4` | E    | DELETE | `/notices/:id`                       | Adm       | 소프트 삭제                                                                                                   |
| `A7` | E    | GET    | `/invite-codes`                      | Adm       | 운영자 코드 목록                                                                                              |
| `A7` | E    | POST   | `/invite-codes/batch`                | Adm       | 1~10개 발급 (메모 ≤30)                                                                                        |
| `A7` | E    | POST   | `/invite-codes/:id/revoke`           | Adm       | 사용 전 코드 회수                                                                                             |

---

## 4. 나중에 추가될 수 있는 API

| API                                                    | 언제                               | 주인 | 수      |
| ------------------------------------------------------ | ---------------------------------- | ---- | ------- |
| `GET /api/v1/cats/sitemap` (공개 고양이 `id` · 수정일) | 카드가 쌓여 사이트맵 2단계를 할 때 | B    | 79 → 80 |
| 소셜 로그인 GET 콜백                                   | 💡 01 §6.2 결정에 따라             | A    | +1      |
