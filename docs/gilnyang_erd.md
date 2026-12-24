# 길냥 서비스 ERD & PostgreSQL 스키마 설계서

> 작성일: 2026-12-02 · 기준 DB: **PostgreSQL 15+**
> 근거 문서: [gilnyang_handoff.md](./gilnyang_handoff.md) 및 Figma (`uvfHVVj1tv1O3BlU710dKI`) 확정 정책

---

## 1. 설계 원칙 (길냥 정책 반영)

### 1.1 계정 분리 (`users` vs `admins`)

- **`users`**: 카카오·네이버 소셜 로그인 전용 (`BUTLER` / `GUARDIAN_BUTLER`).
- **`admins`**: 이메일·비밀번호 로그인 전용, DB 시드 스크립트로 발급, 서비스 점검(`503`) 중에도 독립 접근 가능하도록 테이블·세션 분리.

### 1.2 삭제 · 파기 정책 (데이터 성격별 분류)

| 분류                      | 대상 테이블                                                                                                        | 방식                                           | 이유                                                                                                                  |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **핵심 콘텐츠**           | `cats`, `feeding_spots`, `feeding_spot_images`, `notices`                                                          | **소프트 딜리트 (`deleted_at`)**               | 도감 번호(`NO. 001`) 재사용 금지, 삭제된 밥자리 과거 기록(`㉞`·`㊳`) 열람, 공지 삭제 시 `㉟` 분기                     |
| **회원 · 개인정보**       | `users`                                                                                                            | **익명화(`WITHDRAWN`) + 개인정보 `NULL` 파기** | 닉네임 즉시 해제 · 소셜 정보 즉시 파기 원칙 준수 + 냥이 카드(`탈퇴한 사용자`) · 어드민(`A3-5`) 연결 유지              |
| **임시 차단 · 개인 알림** | `withdrawn_rejoin_blocks`, `notifications`, `web_push_subscriptions`, `notice_reads`                               | **물리 삭제**                                  | 14일 재가입 차단 해시 만료 후 영구 파기, 탈퇴/로그아웃 시 개인 알림·푸시 구독 파기, 탈퇴 시 공지 읽음 기록 파기       |
| **임시 AI 분석 작업**     | `cat_analyses`                                                                                                     | **만료 후 물리 삭제**                          | `㉜-1` 분석 결과 임시 보관 (`used_at` 이후 또는 `expires_at` 경과 미사용 건 배치 정리)                                |
| **반복 토글 · 일지**      | `cat_cares`, `care_logs`, `care_memos`                                                                             | **물리 삭제**                                  | 안부 챙기기/급식 완료/돌봄 메모(0자 저장) 반복 토글 시 유니크 키 충돌 방지                                            |
| **활동 동네 · 승급 신청** | `user_neighborhoods`, `guardian_applications`, `guardian_application_images`, `guardian_application_neighborhoods` | **탈퇴 시 물리 삭제**                          | 탈퇴 처리 트랜잭션에서 회원의 활동 동네와 승급 B 신청(사진 · 신청 동네 포함)을 지움. 신청 사진 S3 파일은 커밋 후 삭제 |

### 1.3 PostgreSQL 특화 포인트

1. **부분 유니크 인덱스 (Partial Unique Index)**:
   - `users(nickname) WHERE nickname IS NOT NULL`: 탈퇴 시 `nickname = NULL` 처리되어 즉시 다른 유저가 재사용 가능.
   - `users(provider, social_id) WHERE provider IS NOT NULL AND social_id IS NOT NULL`: 탈퇴 시 소셜 정보 `NULL` 처리되어 14일 이후 동일 소셜 계정으로 새 계정 가입 가능.
   - `feeding_sos(spot_id) WHERE status IN ('OPEN', 'ACCEPTED')`: **밥자리당 진행 중 SOS 최대 1건** 제약을 DB 레벨에서 원자적으로 보장 (`완료 취소` vs `새 SOS 등록` 동시성 충돌 방지).
2. **도감 순번(`NO. 001`) 동시성 안전**:
   - `users.next_catalog_no` 카운터를 두고 `UPDATE users SET next_catalog_no = next_catalog_no + 1 WHERE id = $1 RETURNING next_catalog_no - 1`로 발급하면 동시 등록 시 번호 중복이나 삭제 후 재사용이 절대 발생하지 않음.
3. **위치 기반 반경 3km 조회**:
   - 기본 `DOUBLE PRECISION` (`lat`, `lng`) + 필요 시 `PostGIS` 확장(`GEOGRAPHY(Point, 4326)` + `GIST` 인덱스)으로 반경 3km 조회 최적화 가능.

---

## 2. 전체 ERD 다이어그램

```mermaid
erDiagram
    users ||--o{ user_neighborhoods : "활동 동네 (최대 2)"
    users ||--o{ guardian_applications : "Track B 심사"
    guardian_applications ||--o{ guardian_application_images : "증빙 사진 (1~5)"
    guardian_applications ||--o{ guardian_application_neighborhoods : "신청 동네 (1~2)"
    users ||--o{ invite_codes : "발급/사용"
    users ||--o{ cat_analyses : "AI 분석 요청"
    cat_analyses ||--o| cats : "최종 카드 확정"
    users ||--o{ cats : "도감 등록"
    users ||--o{ cat_cares : "안부 챙기기"
    cats ||--o{ cat_cares : "챙김 받음"

    users ||--o{ feeding_spots : "밥자리 등록"
    feeding_spots ||--o{ feeding_spot_images : "사진 (1~3)"
    feeding_spots ||--o{ care_logs : "급식 기록 (1일 1회)"
    feeding_spots ||--o{ care_memos : "돌봄 메모 (1일 1개)"
    feeding_spots ||--o{ feeding_sos : "급식 SOS"

    users ||--o{ notifications : "활동 알림"
    users ||--o{ web_push_subscriptions : "웹 푸시 구독"
    users ||--o{ notice_reads : "공지 읽음"
    notices ||--o{ notice_reads : "읽음 기록"

    admins ||--o{ guardian_applications : "심사"
    admins ||--o{ invite_codes : "운영자 발급"
    admins ||--o{ notices : "공지 작성"
    admins ||--o{ maintenance_settings : "점검 설정"
    admins ||--o{ cats : "숨김 처리"
    admins ||--o{ feeding_spots : "숨김 처리"
```

---

## 3. 테이블 명세 (총 21개)

### ① 회원 · 인증 · 수호집사 승급

#### 1) `users` (서비스 회원)

| 컬럼                       | 타입                               | 제약                               | 설명                                                                     |
| -------------------------- | ---------------------------------- | ---------------------------------- | ------------------------------------------------------------------------ |
| `id`                       | `INT GENERATED ALWAYS AS IDENTITY` | `PK`                               | 회원 ID                                                                  |
| `provider`                 | `VARCHAR(20)`                      | `NULL` 허용                        | `'KAKAO'` \| `'NAVER'` (탈퇴 시 `NULL` 파기)                             |
| `social_id`                | `VARCHAR(128)`                     | `NULL` 허용                        | 소셜 고유 ID (탈퇴 시 `NULL` 파기)                                       |
| `nickname`                 | `VARCHAR(10)`                      | `NULL` 허용                        | 2~10자 한글/영문/숫자/밑줄 (가입 시 자동 조합, 탈퇴 시 `NULL` 즉시 해제) |
| `profile_image_url`        | `TEXT`                             | `NULL` 허용                        | `NULL`이면 기본 이미지(🐱)                                               |
| `role`                     | `VARCHAR(20)`                      | `NOT NULL DEFAULT 'BUTLER'`        | `'BUTLER'` \| `'GUARDIAN_BUTLER'`                                        |
| `status`                   | `VARCHAR(20)`                      | `NOT NULL DEFAULT 'ACTIVE'`        | `'ACTIVE'` \| `'SUSPENDED'` \| `'WITHDRAWN'`                             |
| `push_enabled`             | `BOOLEAN`                          | `NOT NULL DEFAULT FALSE`           | 알림 받기 통합 토글(`MY11`)                                              |
| `next_catalog_no`          | `INTEGER`                          | `NOT NULL DEFAULT 1`               | 다음 발급할 도감 번호 (`NO.001`부터, 재사용 없음)                        |
| `invite_code_issued_count` | `SMALLINT`                         | `NOT NULL DEFAULT 0, CHECK (0..3)` | 수호집사 초대 코드 누적 발급 횟수 (평생 최대 3개 동시성 방어)            |
| `promoted_at`              | `TIMESTAMPTZ`                      | `NULL` 허용                        | 수호집사 승급 일시                                                       |
| `promotion_type`           | `VARCHAR(20)`                      | `NULL` 허용                        | `'INVITE_CODE'` \| `'EVIDENCE'`                                          |
| `suspended_at`             | `TIMESTAMPTZ`                      | `NULL` 허용                        | 계정 정지 일시 (`A3-3` 표시)                                             |
| `withdrawn_at`             | `TIMESTAMPTZ`                      | `NULL` 허용                        | 회원 탈퇴 일시 (`A3-5` 표시)                                             |
| `created_at`               | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`           | 가입 일시                                                                |
| `updated_at`               | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`           | 수정 일시                                                                |

- **부분 유니크 · 조회 인덱스**:
  - `uq_users_social`: `UNIQUE (provider, social_id) WHERE provider IS NOT NULL AND social_id IS NOT NULL`
  - `uq_users_nickname`: `UNIQUE (nickname) WHERE nickname IS NOT NULL`
  - `idx_users_status`: `INDEX (status)` (정지 `SUSPENDED` 콘텐츠 비노출 필터용)

#### 2) `withdrawn_rejoin_blocks` (탈퇴 후 14일 재가입 차단)

| 컬럼                | 타입                               | 제약                     | 설명                                                |
| ------------------- | ---------------------------------- | ------------------------ | --------------------------------------------------- |
| `id`                | `INT GENERATED ALWAYS AS IDENTITY` | `PK`                     | 식별 ID                                             |
| `rejoin_block_hash` | `CHAR(64)`                         | `NOT NULL, UNIQUE`       | `SHA-256(provider + ':' + social_id + server_salt)` |
| `expires_at`        | `TIMESTAMPTZ`                      | `NOT NULL`               | `탈퇴일 + 14일` (경과 후 배치로 물리 삭제)          |
| `created_at`        | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()` | 생성 일시                                           |

#### 3) `user_neighborhoods` (수호집사 활동 동네 · 최대 2곳)

| 컬럼           | 타입                               | 제약                               | 설명                                            |
| -------------- | ---------------------------------- | ---------------------------------- | ----------------------------------------------- |
| `id`           | `INT GENERATED ALWAYS AS IDENTITY` | `PK`                               | 동네 설정 ID                                    |
| `user_id`      | `INT`                              | `NOT NULL, FK -> users(id)`        | 수호집사 회원 ID                                |
| `slot`         | `SMALLINT`                         | `NOT NULL, CHECK (slot IN (1, 2))` | `1`: 동네 1(필수), `2`: 동네 2(선택, 삭제 불가) |
| `region_code`  | `VARCHAR(20)`                      | `NOT NULL`                         | 법정동 코드 (중복 선택 방지용)                  |
| `region_name`  | `VARCHAR(60)`                      | `NOT NULL`                         | 법정동명 (예: `마포구 연남동`)                  |
| `lat`          | `DOUBLE PRECISION`                 | `NOT NULL`                         | 동네 중심 위도 (반경 3km 기준)                  |
| `lng`          | `DOUBLE PRECISION`                 | `NOT NULL`                         | 동네 중심 경도                                  |
| `locked_until` | `TIMESTAMPTZ`                      | `NOT NULL`                         | 설정/변경 직후 `+14일` (동네별 쿨타임)          |
| `created_at`   | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`           | 최초 설정 일시                                  |
| `updated_at`   | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`           | 변경 일시                                       |

- **유니크 인덱스**:
  - `UNIQUE (user_id, slot)`
  - `UNIQUE (user_id, region_code)` (같은 동네 중복 선택 DB 차단)

#### 4) `guardian_applications` (Track B 돌봄 활동 증빙 심사)

복합 이모지를 한 글자로 세기 위해 `intro`는 `TEXT`에 저장한다. 서버 DTO에서 `countGraphemes`로 길이를 검사한다.

| 컬럼                   | 타입                               | 제약                         | 설명                                        |
| ---------------------- | ---------------------------------- | ---------------------------- | ------------------------------------------- |
| `id`                   | `INT GENERATED ALWAYS AS IDENTITY` | `PK`                         | 신청 ID                                     |
| `user_id`              | `INT`                              | `NOT NULL, FK -> users(id)`  | 신청자 ID                                   |
| `intro`                | `TEXT`                             | `NOT NULL`                   | 돌봄 활동 소개 (20~200자)                   |
| `status`               | `VARCHAR(20)`                      | `NOT NULL DEFAULT 'PENDING'` | `'PENDING'` \| `'APPROVED'` \| `'REJECTED'` |
| `reviewed_by_admin_id` | `INT`                              | `NULL, FK -> admins(id)`     | 처리 운영자 ID                              |
| `reviewed_at`          | `TIMESTAMPTZ`                      | `NULL` 허용                  | 승인/반려 처리 일시                         |
| `created_at`           | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`     | 신청 일시                                   |

- **부분 유니크 인덱스**: `UNIQUE (user_id) WHERE status = 'PENDING'` (동시 중복 신청 차단)

#### 5) `guardian_application_images` (Track B 증빙 사진 · 1~5장)

| 컬럼             | 타입                               | 제약                                                          | 설명                                     |
| ---------------- | ---------------------------------- | ------------------------------------------------------------- | ---------------------------------------- |
| `id`             | `INT GENERATED ALWAYS AS IDENTITY` | `PK`                                                          | 이미지 ID                                |
| `application_id` | `INT`                              | `NOT NULL, FK -> guardian_applications(id) ON DELETE CASCADE` | 신청 ID                                  |
| `image_url`      | `TEXT`                             | `NOT NULL`                                                    | 리사이즈(2048px)된 WebP의 S3 키 (비공개) |
| `sort_order`     | `SMALLINT`                         | `NOT NULL, CHECK (sort_order BETWEEN 1 AND 5)`                | 정렬 순서                                |

#### 5-1) `guardian_application_neighborhoods` (Track B 신청 동네 · 1~2곳)

| 컬럼             | 타입                               | 제약                                                          | 설명                                 |
| ---------------- | ---------------------------------- | ------------------------------------------------------------- | ------------------------------------ |
| `id`             | `INT GENERATED ALWAYS AS IDENTITY` | `PK`                                                          | 신청 동네 ID                         |
| `application_id` | `INT`                              | `NOT NULL, FK -> guardian_applications(id) ON DELETE CASCADE` | 신청 ID                              |
| `slot`           | `SMALLINT`                         | `NOT NULL, CHECK (slot IN (1, 2))`                            | `1`: 동네 1(필수), `2`: 동네 2(선택) |
| `region_code`    | `VARCHAR(20)`                      | `NOT NULL`                                                    | 법정동 코드                          |
| `region_name`    | `VARCHAR(60)`                      | `NOT NULL`                                                    | 법정동명                             |
| `lat`            | `DOUBLE PRECISION`                 | `NOT NULL`                                                    | 동네 중심 위도                       |
| `lng`            | `DOUBLE PRECISION`                 | `NOT NULL`                                                    | 동네 중심 경도                       |

- **유니크 인덱스**: `UNIQUE (application_id, slot)`, `UNIQUE (application_id, region_code)` (어드민 `APPROVED` 시 `user_neighborhoods`로 복사 + 14일 락 적용)

#### 6) `invite_codes` (초대 코드 · 수호집사 & 운영자 공용)

| 컬럼              | 타입                               | 제약                        | 설명                                                              |
| ----------------- | ---------------------------------- | --------------------------- | ----------------------------------------------------------------- |
| `id`              | `INT GENERATED ALWAYS AS IDENTITY` | `PK`                        | 코드 ID                                                           |
| `code`            | `VARCHAR(16)`                      | `NOT NULL, UNIQUE`          | `GN-XXXX-XXXX` 형식                                               |
| `issuer_type`     | `VARCHAR(10)`                      | `NOT NULL`                  | `'USER'` \| `'ADMIN'`                                             |
| `issuer_user_id`  | `INT`                              | `NULL, FK -> users(id)`     | 수호집사 발급자 (평생 누적 3개 한도)                              |
| `issuer_admin_id` | `INT`                              | `NULL, FK -> admins(id)`    | 운영자 발급자 (`A7`)                                              |
| `memo`            | `VARCHAR(30)`                      | `NULL` 허용                 | 운영자용 발급 대상 메모 (최대 30자)                               |
| `status`          | `VARCHAR(10)`                      | `NOT NULL DEFAULT 'UNUSED'` | `'UNUSED'` \| `'USED'` \| `'REVOKED'` (수호집사 코드는 폐기 불가) |
| `used_by_user_id` | `INT`                              | `NULL, FK -> users(id)`     | 사용한 회원 ID (수호집사 앱에서는 비노출, 어드민 A7에서만 표시)   |
| `used_at`         | `TIMESTAMPTZ`                      | `NULL` 허용                 | 사용 일시                                                         |
| `revoked_at`      | `TIMESTAMPTZ`                      | `NULL` 허용                 | 운영자 폐기 일시                                                  |
| `created_at`      | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`    | 발급 일시                                                         |

---

### ② 고양이 도감 · 안부 챙기기

#### 7) `cat_analyses` (AI 분석 · 배경 생성 임시 작업 · `㉜-1 → ㉝`)

| 컬럼                  | 타입           | 제약                                          | 설명                                                                                            |
| --------------------- | -------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `id`                  | `UUID`         | `PK DEFAULT gen_random_uuid()`                | 분석 작업 ID (`analysis_id`, 클라이언트에 노출)                                                 |
| `user_id`             | `INT`          | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | 요청 회원 ID                                                                                    |
| `status`              | `VARCHAR(25)`  | `NOT NULL DEFAULT 'PROCESSING'`               | `'PROCESSING'` \| `'SUCCEEDED'` \| `'FAILED_RECOGNITION'` (`㉜-2`) \| `'FAILED_ERROR'` (`㉜-3`) |
| `source_image_url`    | `TEXT`         | `NOT NULL`                                    | 리사이즈(2048px)된 원본 WebP의 S3 키 (비공개)                                                   |
| `image_hash`          | `CHAR(64)`     | `NOT NULL`                                    | 서버가 정리한 원본 사진(WebP)의 SHA-256 (동일 사진 재등록 레어 추첨 제외용)                     |
| `is_field_verified`   | `BOOLEAN`      | `NOT NULL DEFAULT FALSE`                      | 현장인증 여부 (`㉜` 촬영 여부 — 서버 보관)                                                      |
| `cutout_image_url`    | `TEXT`         | `NULL` 허용                                   | 누끼 이미지 URL                                                                                 |
| `art_bg_url`          | `TEXT`         | `NULL` 허용                                   | AI 아트 창 배경 URL (20초 초과/실패 시 `NULL` → 기본 그라데이션)                                |
| `body_bg_url`         | `TEXT`         | `NULL` 허용                                   | 카드 본문(`Body`) AI 배경 URL (20초 초과/실패 시 `NULL` → 기본 그라데이션)                      |
| `suggested_name`      | `VARCHAR(12)`  | `NULL` 허용                                   | AI 이름 초안                                                                                    |
| `suggested_coat_code` | `VARCHAR(30)`  | `NULL` 허용                                   | AI 모색 판정                                                                                    |
| `suggested_attribute` | `VARCHAR(10)`  | `NULL` 허용                                   | AI 속성 판정                                                                                    |
| `suggested_ear_cut`   | `VARCHAR(10)`  | `NULL` 허용                                   | AI 귀컷 추정 (미판정 시 `'UNKNOWN'`)                                                            |
| `suggested_note`      | `VARCHAR(100)` | `NULL` 허용                                   | AI 한 줄 안부 초안                                                                              |
| `used_at`             | `TIMESTAMPTZ`  | `NULL` 허용                                   | `POST /cats` 완료 시 마킹 (중복 제출 방지)                                                      |
| `expires_at`          | `TIMESTAMPTZ`  | `NOT NULL`                                    | 만료 시각 (생성 + 1시간, 미사용 고아 이미지 배치 정리)                                          |
| `created_at`          | `TIMESTAMPTZ`  | `NOT NULL DEFAULT NOW()`                      | 요청 일시                                                                                       |

#### 8) `cats` (고양이 도감 카드)

| 컬럼                 | 타입                               | 제약                           | 설명                                                                             |
| -------------------- | ---------------------------------- | ------------------------------ | -------------------------------------------------------------------------------- |
| `id`                 | `INT GENERATED ALWAYS AS IDENTITY` | `PK`                           | 냥이 카드 ID                                                                     |
| `author_id`          | `INT`                              | `NOT NULL, FK -> users(id)`    | 작성자 ID (탈퇴 시 `users.status = 'WITHDRAWN'`으로 유지 → `탈퇴한 사용자` 표기) |
| `analysis_id`        | `UUID`                             | `NULL, FK -> cat_analyses(id)` | 연결된 AI 분석 작업 ID (`UNIQUE WHERE analysis_id IS NOT NULL`)                  |
| `catalog_no`         | `INTEGER`                          | `NOT NULL`                     | 내 도감 순번 (`NO. 001`~, 삭제 후 재사용 없음)                                   |
| `name`               | `VARCHAR(12)`                      | `NOT NULL`                     | 고양이 이름 (1~12자, 금칙어 없음)                                                |
| `coat_code`          | `VARCHAR(30)`                      | `NOT NULL`                     | 모색 13종 코드                                                                   |
| `attribute`          | `VARCHAR(10)`                      | `NOT NULL`                     | `'SUN'` \| `'FOREST'` \| `'WATER'` \| `'MOON'`                                   |
| `ear_cut`            | `VARCHAR(10)`                      | `NOT NULL`                     | `'NONE'` \| `'YES'` \| `'UNKNOWN'`                                               |
| `note`               | `VARCHAR(100)`                     | `NULL` 허용                    | 특징 & 한 줄 안부 (0~100자)                                                      |
| `lat`                | `DOUBLE PRECISION`                 | `NOT NULL`                     | 마주친 위치 위도                                                                 |
| `lng`                | `DOUBLE PRECISION`                 | `NOT NULL`                     | 마주친 위치 경도                                                                 |
| `region_name`        | `VARCHAR(40)`                      | `NOT NULL`                     | 카드 표기용 법정동 (`구+동`, 예: `마포구 연남동`)                                |
| `is_rare`            | `BOOLEAN`                          | `NOT NULL DEFAULT FALSE`       | 레어 여부 (기본 2%, 현장인증 4%, 동일 사진 0% 추첨)                              |
| `is_field_verified`  | `BOOLEAN`                          | `NOT NULL DEFAULT FALSE`       | 현장인증 여부 (카메라 촬영 등록 시 `TRUE`)                                       |
| `is_emergency`       | `BOOLEAN`                          | `NOT NULL DEFAULT FALSE`       | 긴급 체크 여부 (작성자 제외 반경 3km 수호집사 알림 발송용)                       |
| `image_hash`         | `CHAR(64)`                         | `NOT NULL`                     | 서버가 정리한 원본 사진(WebP)의 SHA-256 (동일 사진 재등록 시 레어 추첨 제외용)   |
| `cutout_image_url`   | `TEXT`                             | `NOT NULL`                     | 누끼 고양이 이미지 URL                                                           |
| `art_bg_url`         | `TEXT`                             | `NULL` 허용                    | AI 아트 창 배경 URL (`NULL`이면 속성별 기본 그라데이션)                          |
| `body_bg_url`        | `TEXT`                             | `NULL` 허용                    | 카드 본문(`Body`) AI 배경 URL (`NULL`이면 속성별 기본 그라데이션)                |
| `care_count`         | `INTEGER`                          | `NOT NULL DEFAULT 0`           | 안부 챙김 수 캐시 (`>= 5`면 `🔥 동네 인기냥`)                                    |
| `is_hidden_by_admin` | `BOOLEAN`                          | `NOT NULL DEFAULT FALSE`       | 운영자 숨김 여부 (`A6`, 계정 정지 숨김과 별도)                                   |
| `hidden_by_admin_id` | `INT`                              | `NULL, FK -> admins(id)`       | 숨김 처리 운영자                                                                 |
| `hidden_at`          | `TIMESTAMPTZ`                      | `NULL` 허용                    | 숨김 일시 (`A6-5` 표시)                                                          |
| `deleted_at`         | `TIMESTAMPTZ`                      | `NULL` 허용                    | 작성자 삭제 일시 (소프트 딜리트, 모든 곳 비노출)                                 |
| `created_at`         | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`       | 등록 일시                                                                        |
| `updated_at`         | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`       | 수정 일시                                                                        |

- **유니크 · 조회 인덱스**:
  - `UNIQUE (author_id, catalog_no)`
  - `UNIQUE (analysis_id) WHERE analysis_id IS NOT NULL`
  - `INDEX (image_hash)` (동일 사진 재등록 레어 추첨 제외 조회용)

#### 9) `cat_cares` (♡ 계속 안부 챙기기)

| 컬럼         | 타입                               | 제약                        | 설명                          |
| ------------ | ---------------------------------- | --------------------------- | ----------------------------- |
| `id`         | `INT GENERATED ALWAYS AS IDENTITY` | `PK`                        | 챙기기 ID                     |
| `user_id`    | `INT`                              | `NOT NULL, FK -> users(id)` | 회원 ID                       |
| `cat_id`     | `INT`                              | `NOT NULL, FK -> cats(id)`  | 냥이 카드 ID                  |
| `created_at` | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`    | 추가 일시 (해제 시 물리 삭제) |

- **유니크 인덱스**: `UNIQUE (user_id, cat_id)`

---

### ③ 밥자리 · 돌봄 일지 · 급식 SOS

#### 10) `feeding_spots` (수호집사 비밀 밥자리)

복합 이모지를 한 글자로 세기 위해 `alias`·`memo`는 `TEXT`에 저장한다. 서버 DTO에서 `countGraphemes`로 길이를 검사한다.

| 컬럼                 | 타입                               | 제약                        | 설명                                                      |
| -------------------- | ---------------------------------- | --------------------------- | --------------------------------------------------------- |
| `id`                 | `INT GENERATED ALWAYS AS IDENTITY` | `PK`                        | 밥자리 ID                                                 |
| `author_id`          | `INT`                              | `NOT NULL, FK -> users(id)` | 등록 수호집사 ID                                          |
| `alias`              | `TEXT`                             | `NOT NULL`                  | 별칭 (1~20자)                                             |
| `memo`               | `TEXT`                             | `NULL` 허용                 | 밥자리 메모 (고정 정보, 0~200자)                          |
| `lat`                | `DOUBLE PRECISION`                 | `NOT NULL`                  | 상세 위치 위도                                            |
| `lng`                | `DOUBLE PRECISION`                 | `NOT NULL`                  | 상세 위치 경도                                            |
| `region_name`        | `VARCHAR(40)`                      | `NOT NULL`                  | 법정동 (`구+동`)                                          |
| `address`            | `VARCHAR(120)`                     | `NOT NULL`                  | 상세 주소 (본인 상세·어드민 `A6-3` 노출)                  |
| `total_feed_count`   | `INTEGER`                          | `NOT NULL DEFAULT 0`        | 누적 급식 횟수 (일 단위 1회)                              |
| `is_hidden_by_admin` | `BOOLEAN`                          | `NOT NULL DEFAULT FALSE`    | 운영자 숨김 여부 (`A6`)                                   |
| `hidden_by_admin_id` | `INT`                              | `NULL, FK -> admins(id)`    | 숨김 처리 운영자                                          |
| `hidden_at`          | `TIMESTAMPTZ`                      | `NULL` 허용                 | 숨김 일시                                                 |
| `deleted_at`         | `TIMESTAMPTZ`                      | `NULL` 허용                 | 작성자 삭제 일시 (논리 삭제 — `㉞`·`㊳` 과거 기록 열람용) |
| `created_at`         | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`    | 등록 일시                                                 |
| `updated_at`         | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`    | 수정 일시                                                 |

#### 11) `feeding_spot_images` (밥자리 사진 · 1~3장)

| 컬럼         | 타입                               | 제약                                           | 설명                       |
| ------------ | ---------------------------------- | ---------------------------------------------- | -------------------------- |
| `id`         | `INT GENERATED ALWAYS AS IDENTITY` | `PK`                                           | 사진 ID                    |
| `spot_id`    | `INT`                              | `NOT NULL, FK -> feeding_spots(id)`            | 밥자리 ID                  |
| `image_url`  | `TEXT`                             | `NOT NULL`                                     | 이미지 URL                 |
| `sort_order` | `SMALLINT`                         | `NOT NULL, CHECK (sort_order BETWEEN 1 AND 3)` | `1`이 대표 사진            |
| `deleted_at` | `TIMESTAMPTZ`                      | `NULL` 허용                                    | 수정 시 삭제된 이미지 표시 |

#### 12) `care_logs` (날짜별 급식 기록 · 하루 1회)

| 컬럼             | 타입                               | 제약                                | 설명                                                       |
| ---------------- | ---------------------------------- | ----------------------------------- | ---------------------------------------------------------- |
| `id`             | `INT GENERATED ALWAYS AS IDENTITY` | `PK`                                | 기록 ID                                                    |
| `spot_id`        | `INT`                              | `NOT NULL, FK -> feeding_spots(id)` | 밥자리 ID                                                  |
| `care_date`      | `DATE`                             | `NOT NULL`                          | 급식 날짜 (KST 서버 기준)                                  |
| `fed_by_type`    | `VARCHAR(20)`                      | `NOT NULL`                          | `'OWNER'` (직접 체크) \| `'SOS_NEIGHBOR'` (이웃 급식 `🤝`) |
| `fed_by_user_id` | `INT`                              | `NOT NULL, FK -> users(id)`         | 급식한 수호집사 ID (닉네임 화면 미표시)                    |
| `fed_at`         | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`            | `HH:MM` 표기용 시각 (초기화/완료 취소 시 물리 삭제)        |

- **유니크 인덱스**: `UNIQUE (spot_id, care_date)`

#### 13) `care_memos` (날짜별 돌봄 메모 · 하루 1개)

복합 이모지를 한 글자로 세기 위해 `content`는 `TEXT`에 저장한다. 서버 DTO에서 `countGraphemes`로 길이를 검사한다.

| 컬럼         | 타입                               | 제약                                | 설명                                     |
| ------------ | ---------------------------------- | ----------------------------------- | ---------------------------------------- |
| `id`         | `INT GENERATED ALWAYS AS IDENTITY` | `PK`                                | 메모 ID                                  |
| `spot_id`    | `INT`                              | `NOT NULL, FK -> feeding_spots(id)` | 밥자리 ID                                |
| `author_id`  | `INT`                              | `NOT NULL, FK -> users(id)`         | 작성 수호집사 ID                         |
| `memo_date`  | `DATE`                             | `NOT NULL`                          | 메모 날짜 (KST 오늘만 작성·수정 가능)    |
| `content`    | `TEXT`                             | `NOT NULL`                          | 본문 1~200자 (0자 저장 시 row 물리 삭제) |
| `created_at` | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`            | 작성 일시                                |
| `updated_at` | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`            | 수정 일시                                |

- **유니크 인덱스**: `UNIQUE (spot_id, memo_date)`

#### 14) `feeding_sos` (급식 SOS)

복합 이모지를 한 글자로 세기 위해 `memo`는 `TEXT`에 저장한다. 서버 DTO에서 `countGraphemes`로 길이를 검사한다.

| 컬럼                    | 타입                               | 제약                                | 설명                                                                       |
| ----------------------- | ---------------------------------- | ----------------------------------- | -------------------------------------------------------------------------- |
| `id`                    | `INT GENERATED ALWAYS AS IDENTITY` | `PK`                                | SOS ID                                                                     |
| `spot_id`               | `INT`                              | `NOT NULL, FK -> feeding_spots(id)` | 대상 밥자리 ID                                                             |
| `requester_id`          | `INT`                              | `NOT NULL, FK -> users(id)`         | 요청자(밥자리 작성자) ID                                                   |
| `target_date`           | `DATE`                             | `NOT NULL`                          | 요청일 (오늘 ~ 다음 주 일요일)                                             |
| `time_slot`             | `VARCHAR(20)`                      | `NOT NULL`                          | `'MORNING'` \| `'AFTERNOON'` \| `'EVENING'` \| `'ANY'`                     |
| `memo`                  | `TEXT`                             | `NOT NULL`                          | 이웃 수호집사에게 남길 메모 (10~200자)                                     |
| `status`                | `VARCHAR(20)`                      | `NOT NULL DEFAULT 'OPEN'`           | `'OPEN'` \| `'ACCEPTED'` \| `'COMPLETED'` \| `'CLOSED'` \| `'EXPIRED'`     |
| `close_reason`          | `VARCHAR(20)`                      | `NULL` 허용                         | `'OWNER_CLOSED'` \| `'SPOT_DELETED'` \| `'ADMIN_ACTION'` (`CLOSED`일 때만) |
| `accepted_by_user_id`   | `INT`                              | `NULL, FK -> users(id)`             | 수락자 ID (포기/정지/탈퇴 복귀 시 `NULL`)                                  |
| `accepted_at`           | `TIMESTAMPTZ`                      | `NULL` 허용                         | 수락 일시                                                                  |
| `completed_at`          | `TIMESTAMPTZ`                      | `NULL` 허용                         | 급식 완료 알리기 일시                                                      |
| `closed_at`             | `TIMESTAMPTZ`                      | `NULL` 허용                         | 마감 일시                                                                  |
| `time_slot_notified_at` | `TIMESTAMPTZ`                      | `NULL` 허용                         | 희망 시간대 경과 미완료 알림 1회 발송 시각 (`ANY`는 미사용)                |
| `created_at`            | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`            | 발송 일시                                                                  |

- **부분 유니크 인덱스**: `UNIQUE (spot_id) WHERE status IN ('OPEN', 'ACCEPTED')` (밥자리당 진행 중 SOS 1건 보장)

---

### ④ 알림 · 공지 · 어드민 · 점검

#### 15) `notifications` (알림함 · 활동 탭)

| 컬럼          | 타입                               | 제약                                          | 설명                                                                                                                                                                                                                      |
| ------------- | ---------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`          | `INT GENERATED ALWAYS AS IDENTITY` | `PK`                                          | 알림 ID                                                                                                                                                                                                                   |
| `user_id`     | `INT`                              | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | 수신 회원 ID (탈퇴 시 파기)                                                                                                                                                                                               |
| `type`        | `VARCHAR(30)`                      | `NOT NULL`                                    | `SOS_CREATED`, `SOS_ACCEPTED`, `SOS_COMPLETED`, `SOS_CORRECTED`, `SOS_REOPENED`, `SOS_CLOSED`, `SOS_TIME_PASSED`, `SOS_EXPIRED`, `EMERGENCY_CAT`, `PROMOTION_RESULT`, `INVITE_USED`, `CONTENT_HIDDEN`, `CONTENT_UNHIDDEN` |
| `title`       | `VARCHAR(100)`                     | `NOT NULL`                                    | 알림 제목 (닉네임 미포함)                                                                                                                                                                                                 |
| `target_name` | `VARCHAR(60)`                      | `NOT NULL`                                    | 메타 줄 대상 이름 (밥자리/냥이/동네 등)                                                                                                                                                                                   |
| `target_type` | `VARCHAR(20)`                      | `NULL` 허용                                   | `'SOS'` \| `'SPOT'` \| `'CAT'` \| `'MY_HOME'` \| `'INVITE_CODES'`                                                                                                                                                         |
| `target_id`   | `INT`                              | `NULL` 허용                                   | 이동 대상 PK                                                                                                                                                                                                              |
| `is_read`     | `BOOLEAN`                          | `NOT NULL DEFAULT FALSE`                      | 항목 클릭 시에만 `TRUE`                                                                                                                                                                                                   |
| `created_at`  | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`                      | 생성 일시                                                                                                                                                                                                                 |

#### 15-1) `web_push_subscriptions` (브라우저별 웹 푸시 구독 · `MY11`)

| 컬럼         | 타입                               | 제약                                          | 설명                                                            |
| ------------ | ---------------------------------- | --------------------------------------------- | --------------------------------------------------------------- |
| `id`         | `INT GENERATED ALWAYS AS IDENTITY` | `PK`                                          | 구독 ID                                                         |
| `user_id`    | `INT`                              | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | 구독 회원 ID (탈퇴 시 자동 파기)                                |
| `endpoint`   | `TEXT`                             | `NOT NULL, UNIQUE`                            | 브라우저 푸시 서버 URL (계정 전환 시 `UPSERT`로 `user_id` 갱신) |
| `p256dh`     | `TEXT`                             | `NOT NULL`                                    | `PushSubscription.keys.p256dh` (알림 내용 암호화용)             |
| `auth`       | `TEXT`                             | `NOT NULL`                                    | `PushSubscription.keys.auth` (암호화 인증 키)                   |
| `created_at` | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`                      | 최초 등록 일시                                                  |
| `updated_at` | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`                      | 계정 전환·재구독 갱신 일시                                      |

- **조회 인덱스**: `INDEX (user_id)` (로그아웃 시 현재 `endpoint` 삭제, 만료 `410` 시 해당 행 삭제)

#### 16) `notices` (공지사항 · 어드민 A4 & 공지 탭)

복합 이모지를 한 글자로 세기 위해 제목과 본문은 `TEXT`에 저장한다. 서버 DTO에서 `countGraphemes`로 길이를 검사하며 공백만 있는 입력은 거부한다.

| 컬럼                  | 타입                               | 제약                         | 설명                                                            |
| --------------------- | ---------------------------------- | ---------------------------- | --------------------------------------------------------------- |
| `id`                  | `INT GENERATED ALWAYS AS IDENTITY` | `PK`                         | 공지 ID                                                         |
| `title`               | `TEXT`                             | `NOT NULL`                   | 제목 (최대 40자)                                                |
| `content`             | `TEXT`                             | `NOT NULL`                   | 본문 (최대 2,000자)                                             |
| `created_by_admin_id` | `INT`                              | `NOT NULL, FK -> admins(id)` | 작성 운영자 ID                                                  |
| `deleted_at`          | `TIMESTAMPTZ`                      | `NULL` 허용                  | 삭제 일시 (삭제 시 공지 탭 미노출, 기존 링크/알림 진입 시 `㉟`) |
| `created_at`          | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`     | 게시일 (수정 시 유지)                                           |
| `updated_at`          | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()`     | 수정 일시                                                       |

#### 17) `notice_reads` (유저별 공지 읽음)

| 컬럼        | 타입          | 제약                                            | 설명                       |
| ----------- | ------------- | ----------------------------------------------- | -------------------------- |
| `user_id`   | `INT`         | `PK(복합), FK -> users(id) ON DELETE CASCADE`   | 회원 ID                    |
| `notice_id` | `INT`         | `PK(복합), FK -> notices(id) ON DELETE CASCADE` | 공지 ID                    |
| `read_at`   | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()`                        | 상세(`MY9-3`) 열람 시 기록 |

#### 18) `admins` (운영자 계정)

| 컬럼            | 타입                               | 제약                     | 설명                         |
| --------------- | ---------------------------------- | ------------------------ | ---------------------------- |
| `id`            | `INT GENERATED ALWAYS AS IDENTITY` | `PK`                     | 운영자 ID                    |
| `email`         | `VARCHAR(120)`                     | `NOT NULL, UNIQUE`       | 로그인 이메일 (DB 시드 발급) |
| `password_hash` | `TEXT`                             | `NOT NULL`               | Argon2 / bcrypt 해시         |
| `created_at`    | `TIMESTAMPTZ`                      | `NOT NULL DEFAULT NOW()` | 생성 일시                    |

#### 19) `maintenance_settings` (서비스 점검 · 어드민 A5)

| 컬럼                  | 타입           | 제약                           | 설명                                                         |
| --------------------- | -------------- | ------------------------------ | ------------------------------------------------------------ |
| `id`                  | `SMALLINT`     | `PK DEFAULT 1, CHECK (id = 1)` | 단일 설정 행                                                 |
| `is_active`           | `BOOLEAN`      | `NOT NULL DEFAULT FALSE`       | 점검 여부 수동 토글 (`TRUE`면 사용자 앱 전체 `503` → `㊽-1`) |
| `start_at`            | `TIMESTAMPTZ`  | `NULL` 허용                    | 시작 시각 (둘 다 입력 시에만 시간 상자 표시)                 |
| `end_at`              | `TIMESTAMPTZ`  | `NULL` 허용                    | 종료 시각                                                    |
| `message`             | `VARCHAR(100)` | `NULL` 허용                    | 점검 본문 (최대 100자, `NULL`이면 기본 문구)                 |
| `updated_by_admin_id` | `INT`          | `NULL, FK -> admins(id)`       | 수정 운영자                                                  |
| `updated_at`          | `TIMESTAMPTZ`  | `NOT NULL DEFAULT NOW()`       | 수정 일시                                                    |

---

## 4. PostgreSQL DDL 초안

```sql
-- 1. admins (운영자)
CREATE TABLE admins (
    id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email         VARCHAR(120) NOT NULL UNIQUE,
    password_hash TEXT         NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 2. users (서비스 회원)
CREATE TABLE users (
    id                INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    provider          VARCHAR(20),
    social_id         VARCHAR(128),
    nickname          VARCHAR(10),
    profile_image_url TEXT,
    role              VARCHAR(20)  NOT NULL DEFAULT 'BUTLER' CHECK (role IN ('BUTLER', 'GUARDIAN_BUTLER')),
    status            VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'WITHDRAWN')),
    push_enabled              BOOLEAN      NOT NULL DEFAULT FALSE,
    next_catalog_no           INTEGER      NOT NULL DEFAULT 1,
    invite_code_issued_count  SMALLINT     NOT NULL DEFAULT 0 CHECK (invite_code_issued_count BETWEEN 0 AND 3),
    promoted_at               TIMESTAMPTZ,
    promotion_type            VARCHAR(20)  CHECK (promotion_type IN ('INVITE_CODE', 'EVIDENCE')),
    suspended_at              TIMESTAMPTZ,
    withdrawn_at              TIMESTAMPTZ,
    created_at                TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at                TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_users_social
    ON users (provider, social_id)
    WHERE provider IS NOT NULL AND social_id IS NOT NULL;

CREATE UNIQUE INDEX uq_users_nickname
    ON users (nickname)
    WHERE nickname IS NOT NULL;

CREATE INDEX idx_users_status ON users (status);

-- 3. withdrawn_rejoin_blocks (탈퇴 후 14일 재가입 차단 해시)
CREATE TABLE withdrawn_rejoin_blocks (
    id                INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    rejoin_block_hash CHAR(64)    NOT NULL UNIQUE,
    expires_at        TIMESTAMPTZ NOT NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_withdrawn_rejoin_blocks_expires ON withdrawn_rejoin_blocks (expires_at);

-- 4. user_neighborhoods (활동 동네 최대 2곳)
CREATE TABLE user_neighborhoods (
    id           INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id      INT              NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    slot         SMALLINT         NOT NULL CHECK (slot IN (1, 2)),
    region_code  VARCHAR(20)      NOT NULL,
    region_name  VARCHAR(60)      NOT NULL,
    lat          DOUBLE PRECISION NOT NULL,
    lng          DOUBLE PRECISION NOT NULL,
    locked_until TIMESTAMPTZ      NOT NULL,
    created_at   TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, slot),
    UNIQUE (user_id, region_code)
);

-- 5. guardian_applications (Track B 승급 심사)
CREATE TABLE guardian_applications (
    id                   INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id              INT          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    intro                TEXT         NOT NULL,
    status               VARCHAR(20)  NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    reviewed_by_admin_id INT          REFERENCES admins (id),
    reviewed_at          TIMESTAMPTZ,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_guardian_applications_pending
    ON guardian_applications (user_id)
    WHERE status = 'PENDING';

CREATE TABLE guardian_application_images (
    id             INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    application_id INT      NOT NULL REFERENCES guardian_applications (id) ON DELETE CASCADE,
    image_url      TEXT     NOT NULL,
    sort_order     SMALLINT NOT NULL CHECK (sort_order BETWEEN 1 AND 5)
);

CREATE TABLE guardian_application_neighborhoods (
    id             INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    application_id INT              NOT NULL REFERENCES guardian_applications (id) ON DELETE CASCADE,
    slot           SMALLINT         NOT NULL CHECK (slot IN (1, 2)),
    region_code    VARCHAR(20)      NOT NULL,
    region_name    VARCHAR(60)      NOT NULL,
    lat            DOUBLE PRECISION NOT NULL,
    lng            DOUBLE PRECISION NOT NULL,
    UNIQUE (application_id, slot),
    UNIQUE (application_id, region_code)
);

-- 6. invite_codes (초대 코드)
CREATE TABLE invite_codes (
    id              INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code            VARCHAR(16) NOT NULL UNIQUE,
    issuer_type     VARCHAR(10) NOT NULL CHECK (issuer_type IN ('USER', 'ADMIN')),
    issuer_user_id  INT         REFERENCES users (id),
    issuer_admin_id INT         REFERENCES admins (id),
    memo            VARCHAR(30),
    status          VARCHAR(10) NOT NULL DEFAULT 'UNUSED' CHECK (status IN ('UNUSED', 'USED', 'REVOKED')),
    used_by_user_id INT         REFERENCES users (id),
    used_at         TIMESTAMPTZ,
    revoked_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (
        (issuer_type = 'USER'  AND issuer_user_id  IS NOT NULL AND issuer_admin_id IS NULL AND status <> 'REVOKED') OR
        (issuer_type = 'ADMIN' AND issuer_admin_id IS NOT NULL AND issuer_user_id  IS NULL)
    )
);

CREATE INDEX idx_invite_codes_issuer_user ON invite_codes (issuer_user_id) WHERE issuer_user_id IS NOT NULL;

-- 7. cat_analyses (AI 분석 · 배경 생성 임시 작업)
CREATE TABLE cat_analyses (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             INT         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    status              VARCHAR(25) NOT NULL DEFAULT 'PROCESSING'
                                    CHECK (status IN ('PROCESSING', 'SUCCEEDED', 'FAILED_RECOGNITION', 'FAILED_ERROR')),
    source_image_url    TEXT        NOT NULL,
    image_hash          CHAR(64)    NOT NULL,
    is_field_verified   BOOLEAN     NOT NULL DEFAULT FALSE,
    cutout_image_url    TEXT,
    art_bg_url          TEXT,
    body_bg_url         TEXT,
    suggested_name      VARCHAR(12),
    suggested_coat_code VARCHAR(30),
    suggested_attribute VARCHAR(10),
    suggested_ear_cut   VARCHAR(10),
    suggested_note      VARCHAR(100),
    used_at             TIMESTAMPTZ,
    expires_at          TIMESTAMPTZ NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_cat_analyses_expires ON cat_analyses (expires_at) WHERE used_at IS NULL;

-- 8. cats (고양이 도감)
CREATE TABLE cats (
    id                 INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    author_id          INT              NOT NULL REFERENCES users (id),
    analysis_id        UUID             REFERENCES cat_analyses (id),
    catalog_no         INTEGER          NOT NULL,
    name               VARCHAR(12)      NOT NULL,
    coat_code          VARCHAR(30)      NOT NULL,
    attribute          VARCHAR(10)      NOT NULL CHECK (attribute IN ('SUN', 'FOREST', 'WATER', 'MOON')),
    ear_cut            VARCHAR(10)      NOT NULL CHECK (ear_cut IN ('NONE', 'YES', 'UNKNOWN')),
    note               VARCHAR(100),
    lat                DOUBLE PRECISION NOT NULL,
    lng                DOUBLE PRECISION NOT NULL,
    region_name        VARCHAR(40)      NOT NULL,
    is_rare            BOOLEAN          NOT NULL DEFAULT FALSE,
    is_field_verified  BOOLEAN          NOT NULL DEFAULT FALSE,
    is_emergency       BOOLEAN          NOT NULL DEFAULT FALSE,
    image_hash         CHAR(64)         NOT NULL,
    cutout_image_url   TEXT             NOT NULL,
    art_bg_url         TEXT,
    body_bg_url        TEXT,
    care_count         INTEGER          NOT NULL DEFAULT 0,
    is_hidden_by_admin BOOLEAN          NOT NULL DEFAULT FALSE,
    hidden_by_admin_id INT              REFERENCES admins (id),
    hidden_at          TIMESTAMPTZ,
    deleted_at         TIMESTAMPTZ,
    created_at         TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    UNIQUE (author_id, catalog_no)
);

CREATE UNIQUE INDEX uq_cats_analysis_id ON cats (analysis_id) WHERE analysis_id IS NOT NULL;
CREATE INDEX idx_cats_image_hash ON cats (image_hash);
CREATE INDEX idx_cats_visible ON cats (created_at DESC) WHERE deleted_at IS NULL AND is_hidden_by_admin = FALSE;
CREATE INDEX idx_cats_location ON cats (lat, lng) WHERE deleted_at IS NULL AND is_hidden_by_admin = FALSE;

-- 9. cat_cares (♡ 안부 챙기기)
CREATE TABLE cat_cares (
    id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    INT         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    cat_id     INT         NOT NULL REFERENCES cats (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, cat_id)
);

-- 10. feeding_spots (비밀 밥자리)
CREATE TABLE feeding_spots (
    id                 INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    author_id          INT              NOT NULL REFERENCES users (id),
    alias              TEXT             NOT NULL,
    memo               TEXT,
    lat                DOUBLE PRECISION NOT NULL,
    lng                DOUBLE PRECISION NOT NULL,
    region_name        VARCHAR(40)      NOT NULL,
    address            VARCHAR(120)     NOT NULL,
    total_feed_count   INTEGER          NOT NULL DEFAULT 0,
    is_hidden_by_admin BOOLEAN          NOT NULL DEFAULT FALSE,
    hidden_by_admin_id INT              REFERENCES admins (id),
    hidden_at          TIMESTAMPTZ,
    deleted_at         TIMESTAMPTZ,
    created_at         TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_feeding_spots_author ON feeding_spots (author_id, created_at);
CREATE INDEX idx_feeding_spots_location ON feeding_spots (lat, lng) WHERE deleted_at IS NULL AND is_hidden_by_admin = FALSE;

CREATE TABLE feeding_spot_images (
    id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    spot_id    INT      NOT NULL REFERENCES feeding_spots (id) ON DELETE CASCADE,
    image_url  TEXT     NOT NULL,
    sort_order SMALLINT NOT NULL CHECK (sort_order BETWEEN 1 AND 3),
    deleted_at TIMESTAMPTZ
);

-- 11. care_logs (날짜별 급식 기록 · 하루 1회)
CREATE TABLE care_logs (
    id              INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    spot_id         INT         NOT NULL REFERENCES feeding_spots (id) ON DELETE CASCADE,
    care_date       DATE        NOT NULL,
    fed_by_type     VARCHAR(20) NOT NULL CHECK (fed_by_type IN ('OWNER', 'SOS_NEIGHBOR')),
    fed_by_user_id  INT         NOT NULL REFERENCES users (id),
    fed_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (spot_id, care_date)
);

-- 12. care_memos (날짜별 돌봄 메모 · 하루 1개)
CREATE TABLE care_memos (
    id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    spot_id    INT          NOT NULL REFERENCES feeding_spots (id) ON DELETE CASCADE,
    author_id  INT          NOT NULL REFERENCES users (id),
    memo_date  DATE         NOT NULL,
    content    TEXT         NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE (spot_id, memo_date)
);

-- 13. feeding_sos (급식 SOS)
CREATE TABLE feeding_sos (
    id                  INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    spot_id             INT          NOT NULL REFERENCES feeding_spots (id),
    requester_id        INT          NOT NULL REFERENCES users (id),
    target_date         DATE         NOT NULL,
    time_slot           VARCHAR(20)  NOT NULL CHECK (time_slot IN ('MORNING', 'AFTERNOON', 'EVENING', 'ANY')),
    memo                TEXT         NOT NULL,
    status              VARCHAR(20)  NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'ACCEPTED', 'COMPLETED', 'CLOSED', 'EXPIRED')),
    close_reason        VARCHAR(20)  CHECK (close_reason IN ('OWNER_CLOSED', 'SPOT_DELETED', 'ADMIN_ACTION')),
    accepted_by_user_id   INT          REFERENCES users (id),
    accepted_at           TIMESTAMPTZ,
    completed_at          TIMESTAMPTZ,
    closed_at             TIMESTAMPTZ,
    time_slot_notified_at TIMESTAMPTZ,
    created_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_feeding_sos_active_per_spot
    ON feeding_sos (spot_id)
    WHERE status IN ('OPEN', 'ACCEPTED');

CREATE INDEX idx_feeding_sos_status_date ON feeding_sos (status, target_date);

-- 14. notifications (알림함 · 활동 탭)
CREATE TABLE notifications (
    id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     INT          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    type        VARCHAR(30)  NOT NULL,
    title       VARCHAR(100) NOT NULL,
    target_name VARCHAR(60)  NOT NULL,
    target_type VARCHAR(20),
    target_id   INT,
    is_read     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_created ON notifications (user_id, created_at DESC);

-- 14-1. web_push_subscriptions (브라우저별 웹 푸시 구독)
CREATE TABLE web_push_subscriptions (
    id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    INT         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    endpoint   TEXT        NOT NULL UNIQUE,
    p256dh     TEXT        NOT NULL,
    auth       TEXT        NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_web_push_subscriptions_user_id ON web_push_subscriptions (user_id);

-- 15. notices & notice_reads (공지사항)
CREATE TABLE notices (
    id                  INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title               TEXT          NOT NULL,
    content             TEXT          NOT NULL,
    created_by_admin_id INT           NOT NULL REFERENCES admins (id),
    deleted_at          TIMESTAMPTZ,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notices_active_created ON notices (created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE notice_reads (
    user_id   INT         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    notice_id INT         NOT NULL REFERENCES notices (id) ON DELETE CASCADE,
    read_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, notice_id)
);

-- 16. maintenance_settings (서비스 점검 A5)
CREATE TABLE maintenance_settings (
    id                  SMALLINT     PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    is_active           BOOLEAN      NOT NULL DEFAULT FALSE,
    start_at            TIMESTAMPTZ,
    end_at              TIMESTAMPTZ,
    message             VARCHAR(100),
    updated_by_admin_id INT          REFERENCES admins (id),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
```

---

## 5. 카드 생성 · AI 분석 플로우 (`㉜ → ㉜-1 → ㉝ → ㊺`)

```mermaid
sequenceDiagram
    actor User as 사용자 (집사/수호집사)
    participant App as 웹 클라이언트
    participant API as 백엔드 API
    participant AI as AI 파이프라인 (비전·누끼·배경)
    participant DB as PostgreSQL

    User->>App: 1. ㉜ 사진 촬영 또는 앨범 선택 (1장)
    App->>App: 형식(JPG·PNG·WebP·HEIC)·원본 20MB 검사<br/>긴 변 2048px 리사이즈 & JPG 변환
    App->>API: 2. POST /cat-analyses (사진 + 촬영여부 + 촬영 월)
    API->>DB: cat_analyses 생성 (PROCESSING, image_hash, is_field_verified)
    API-->>App: analysis_id 반환 → ㉜-1 대기 화면 진입

    par AI 분석 & 배경 2종 생성 (비동기 병렬)
        API->>AI: 비전 분석 (고양이 인식·이름·모색·귀컷·한줄안부·계절·장소)
        API->>AI: 누끼 생성 (cutout_image_url)
        API->>AI: AI 배경 1장 생성 → 원본(art) · 카드 본문(body) 2개로 저장 (타임아웃 20초, 사람·글자·로고 필터)
    end

    alt 고양이 미인식 / 다중 고양이 / 흐림
        API->>DB: status = 'FAILED_RECOGNITION'
        App-->>User: ㉜-2 인식 실패 안내 (다른 사진 고르기)
    else 서버 오류 / 전체 시간 초과
        API->>DB: status = 'FAILED_ERROR'
        App-->>User: ㉜-3 오류 안내 (다시 시도하기)
    else 분석 성공 (배경 20초 초과/실패 시 NULL 폴백)
        API->>DB: status = 'SUCCEEDED', cutout/초안 저장 (art/body_bg_url NULL 허용)
        App-->>User: ㉝ 정보 입력 화면 (합성 이미지 + AI 초안 채움)
    end

    User->>App: 3. 이름·모색·귀컷·안부·위치(㊿-3)·긴급체크 확인 후 등록
    App->>API: 4. POST /cats (analysis_id + 사용자 입력값)
    Note over API,DB: 트랜잭션 시작
    API->>DB: cat_analyses 검증 (소유자·SUCCEEDED·used_at IS NULL) 후 used_at 마킹
    API->>DB: users.next_catalog_no 원자적 증가 → catalog_no(NO. 001) 발급
    API->>DB: cats(image_hash) 기존 등록 여부 확인
    API->>API: 레어 추첨 (동일 파일 0%, 기본 2%, 현장인증 4%)
    API->>DB: cats INSERT + is_rare 반영
    opt is_emergency = TRUE
        API->>DB: 마주친 위치 반경 3km 내 수호집사(작성자 제외) notifications INSERT
    end
    Note over API,DB: 트랜잭션 커밋
    API-->>App: 완성 카드 반환 (일반 CatCard 또는 레어 B안)
    App-->>User: ㊺ 새 냥이 카드 획득 오버레이 표시
```

### 카드 생성 플로우 핵심 규칙

1. **서버 권위 값 보호**: `is_field_verified`(현장인증 4% 확률), `image_hash`(동일 사진 레어 제외), `cutout_image_url`, `art_bg_url`, `body_bg_url`은 클라이언트를 거치지 않고 `cat_analyses`에서 서버가 직접 읽어 `cats`로 이관해요.
2. **배경 20초 타임아웃 폴백**: `art_bg_url` / `body_bg_url` 생성만 20초를 넘기거나 실패하면 `NULL`로 저장해 `㉝`로 넘기고, 프론트/카드는 `attribute` 기준 기본 그라데이션을 렌더링해요(등록을 막지 않음).
3. **모색 변경 시 처리 (`㉝` · `㉝-1`)**: 사용자가 모색을 바꿔 `attribute`가 달라지더라도 이미 생성된 `art_bg_url` / `body_bg_url`은 유지하고 카드 테두리·본문 기준 속성만 새 값으로 저장해요.
4. **레어 B안 렌더링**: `is_rare = TRUE`면 `art_bg_url`은 그대로 아트 창에 쓰고, 카드 외곽 금빛 포일 프레임(고정 에셋)과 CSS 홀로그램만 적용해요.
5. **고아 데이터 정리**: `㉜-1` 실패 또는 `㉝` 이탈·새로고침으로 `used_at IS NULL`인 채 `expires_at`(예: 1시간)이 지난 `cat_analyses` 행과 스토리지 파일은 주기적 배치로 삭제해요.

---

## 6. 정합성 · 동시성 규칙 및 미결 사항

### 6.1 정지 · 탈퇴 · 삭제 시 파생 데이터 정합성

1. **계정 정지(`SUSPENDED`) 콘텐츠 비노출**: `cats` · `feeding_spots` 조회 시 작성자의 `users.status`를 확인(`idx_users_status` 활용)하여 `SUSPENDED` 사용자의 게시물을 비노출해요. 정지 해제 시에는 별도 복구 없이 다시 노출되고, 운영자가 `A6`에서 따로 숨긴 `is_hidden_by_admin = TRUE`만 유지돼요.
2. **밥자리 삭제 당일 기록 정리**: 밥자리 삭제 시 *"오늘부터 사라지고 어제까지의 기록만 남는다"*는 정책에 맞춰, 삭제 트랜잭션 안에서 오늘(`CURRENT_DATE` KST) 이미 기록된 `care_logs` · `care_memos`가 있다면 삭제하고 `total_feed_count`도 차감해요.
3. **탈퇴 시 `cat_cares` 처리**: 회원이 탈퇴할 때 본인이 다른 사람의 냥이 카드에 눌러 두었던 `cat_cares` 행은 삭제하고, 해당 카드들의 `cats.care_count`를 `-1` 차감해 `🔥 동네 인기냥(5개 이상)` 집계를 맞춰요. _(반면 탈퇴자가 직접 등록했던 냥이 카드와 그 카드에 타인이 눌러 둔 안부 챙김은 유지)_
4. **수호집사 초대 코드 3개 한도 동시성 방어**: 발급 트랜잭션에서 `users.invite_code_issued_count`를 `+1` 증가시켜 `CHECK (0..3)` 제약으로 동시 요청 4건째를 DB 레벨에서 차단해요.
5. **Track B 승인 시 동네 이관**: `guardian_applications` 승인 트랜잭션에서 `guardian_application_neighborhoods`를 읽어 `user_neighborhoods`에 복사하고 `locked_until = 승인일 + 14일`을 부여해요(심사 중 이미 Track A로 승급했다면 경합 거절).

### 6.2 구현 우선순위 메모 (웹 푸시)

- **`web_push_subscriptions` 테이블은 초기 DB 스키마에 미리 포함**해 두었어요(다른 테이블과 독립된 `users` 자식 테이블이라 영향 없음).
- 단, **실제 브라우저 밖 OS 웹 푸시 발송 연동(`sw.js`, VAPID 키, `web-push` 발송)**은 핵심 기능(지도 · 도감 · SOS · 어드민)을 먼저 완성한 뒤 마지막 폴리싱 단계에서 구현하며, 일정이 빠듯할 경우 1차는 인앱 알림함(`notifications`)만 운영하고 2차로 분리할 수 있어요.
