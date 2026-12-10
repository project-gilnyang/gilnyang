# B. 도감 등록 · AI 파이프라인 · 고양이 상세 · 안부 탭 · 공용 업로드 · Cron ④

> **이 문서는 B 담당자가 이 문서 하나만 읽고 개발할 수 있게 쓴 명세서예요.**
> 공통 규칙 중 B에게 필요한 것은 모두 §3에 옮겨 적었어요.
> 더 깊은 배경: [00 공통](./00_공통_아키텍처_및_Cron_규칙.md) · [06 API](./06_API_엔드포인트_통합명세.md) · [07 프론트 스택](./07_프론트엔드_기술스택.md) · [08 배포](./08_배포_인프라.md)
> 기준: R&R 분배표(2026.12.04, A~E) · 최종 정리 2026.12.04

---

## 0. 이 문서 읽는 법

| 표시 | 뜻 |
|---|---|
| ✅ **확정** | 결정된 정책. 그대로 구현해요. |
| 💡 **제안 — 팀 확인 필요** | 빠져 있던 부분을 채운 제안. 구현 전에 팀 확인. §14에 모음. |
| 🧪 **검증 필요** | 1주차 기술 실험(스파이크)으로 정해야 하는 것 |
| ⚠️ **주의** | 자주 틀리는 곳 |
| `㉜`, `⑤-A`, `㊺` | Figma 화면 이름. 괄호 안 숫자는 Figma 노드 ID(파일 `uvfHVVj1tv1O3BlU710dKI`) |
| A · B · C · D · E | 담당자. A 인증 · 회원 / B 도감 · AI · 업로드 / C 지도 · 밥자리 · 위치 / D SOS · 돌봄 일지 · 승급 / E 인프라 · 공통 UI · 콘텐츠 어드민 |

> 💬 도표는 Mermaid로 그렸어요(GitHub · Notion · VS Code · Obsidian에서 그림으로 보임).

---

## 1. 한눈에 보기

### 1.1 B가 맡는 일

| 구분 | 내용 |
|---|---|
| 📤 **공용 업로드** | 프로필 · 승급 증빙 · 밥자리 사진 업로드 API, `PhotoUploader` 컴포넌트, S3 · `sharp` 공통 모듈, 비공개 이미지 서명 URL `ImageUrlService.sign` |
| 📸 사진 입력 | 도감 촬영 / 앨범 선택, 형식 · 용량 검사, 리사이즈, 위치 정보(EXIF) 제거 |
| 🤖 AI 파이프라인 | 고양이 인식 → 누끼(배경 제거) → **누끼 가운데 정렬** → 모색 · 귀컷 · 이름 · 한 줄 안부 초안 → AI 배경 2장 |
| ✍️ 정보 입력 | 이름 · 모색 13종 · 귀컷 · 한 줄 안부 · 마주친 위치 · 응급 제보 |
| 🎴 도감 발급 | 도감 번호 발급, 레어 판정, 발급 오버레이 `㊺` |
| 🃏 공용 `Card v2` | 358×500 카드 컴포넌트 (C의 지도 카드 오버레이 `④`도 사용) |
| 🐱 고양이 상세 | 남의 글 · 내 글 상세 `⑤-A` · `⑤-B`, 내 글 수정 · 삭제, 운영자 숨김 카드, **검색 노출(SEO) · 공유 미리보기** |
| 💛 안부 챙기기 · 안부 탭 | `CareToggle`(♡), 인기냥 배지, 안부 탭 `㉒` · `㉓` · `㉓-1` |
| 🗄️ 쓰기 주인 | `cats` · `cat_analyses` · `cat_cares`의 **모든 쓰기**는 B만 해요 |
| ⏰ Cron | **Cron ④** 쓰지 않은 분석 결과 · 이미지 정리 |

### 1.2 숫자로 보기

| 항목 | 수 |
|---|---|
| 사용자 앱 API | 11개 (도감 5 + 상세 · 삭제 2 + 안부 3 + 공용 업로드 1) |
| 어드민 API | 0개 (냥이 카드 숨김은 C의 `A6`가 B 함수를 호출) |
| 담당 테이블 | 3개 (`cat_analyses`, `cats`, `cat_cares`) |
| 담당 Cron | 1개 |
| 위험도 | **가장 높음** — AI 결과가 불확실해서 **1주차 스파이크(기술 실험)** 필수 |

### 1.3 전체 흐름 한 장

```mermaid
flowchart LR
    A["㉜ 사진 선택 · 촬영"] --> B["프론트: 검사 · 리사이즈"]
    B --> C["POST /cat-analyses"]
    C --> D["㉜-1 AI 분석 대기<br/>(폴링)"]
    D -- "성공" --> E["㉝ 정보 입력<br/>(AI 초안이 채워져 있음)"]
    D -- "고양이 못 찾음" --> F["㉜-2"]
    D -- "오류" --> G["㉜-3"]
    E --> H["POST /cats"]
    H --> I["㊺ 카드 획득 오버레이"]
    I -- "✕" --> J["㉓ 안부 탭"]
    J -- "타일 탭" --> K["⑤ 고양이 상세"]
```

### 1.4 다른 담당과의 관계

```mermaid
flowchart LR
    B["B<br/>도감 · AI · 상세 · 업로드"]
    B -- "Card v2 · CareToggle · publicFilter · setHidden<br/>PhotoUploader · sign" --> C["C"]
    B -- "PhotoUploader · sign · removeAllByUser" --> A["A"]
    B -- "PhotoUploader · sign" --> D["D"]
    B -- "sign" --> E["E"]
```

> 그림은 B가 **만들어 주는 것**이에요. B가 가져다 쓰는 것: A의 가드 · `notify` · `nextCatalogNo`, C의 `LocationPicker` · `StaticMap` · `findGuardianIdsWithin`, E의 공통 UI · `shared` · 버킷 (§9.2).

---

## 2. 용어 사전

| 용어 | 뜻 |
|---|---|
| 누끼 (cutout) | 사진에서 고양이만 남기고 배경을 투명하게 만든 이미지 |
| 누끼 가운데 정렬 | 누끼 이미지에서 고양이 영역을 찾아 카드 정가운데 · 바닥 기준으로 다시 놓는 작업 (`normalizeCutout`) |
| AI 배경 | 카드 아트 창 배경(`art_bg_url`)과 상세 본문 배경(`body_bg_url`) 2장. AI가 새로 그린 그림 |
| 분석 작업 (`cat_analyses`) | 사진 1장을 AI로 분석한 임시 결과. 1시간 안에 카드 등록에 쓰지 않으면 지워짐 |
| 폴링 | 프론트가 몇 초마다 "끝났어?" 하고 서버에 물어보는 방식 |
| 모색 · 속성 | 털 색 · 무늬 13종 · 카드 색 테마 4종(`SUN ☀️ 햇살` · `FOREST 🌿 풀숲` · `WATER 💧 물가` · `MOON 🌙 달빛`). 모색에 따라 속성이 자동으로 정해짐 |
| 귀컷 | 중성화(TNR)한 길고양이 귀 끝을 자른 표시. `YES` · `NONE` · `UNKNOWN` |
| 현장인증 | 앨범이 아니라 **카메라로 바로 찍어** 등록한 경우. 카드에 `✅ 현장인증` 칩, 레어 확률 2배 |
| 레어 카드 | 낮은 확률로 나오는 금박 + 홀로그램 카드 (B안) |
| `image_hash` | 업로드한 사진 파일의 SHA-256 값. 같은 사진 재등록을 알아보는 데 씀 |
| 도감 번호 | 사람마다 `NO. 001`부터 늘어나는 번호. 삭제해도 다시 쓰지 않음 |
| 안부 챙기기 | 고양이를 "계속 챙기는 목록"에 추가하는 것(`♡`). 좋아요와 비슷 |
| 인기냥 | 안부 챙김 수(`care_count`)가 **5 이상**. `🔥 동네 인기냥` 배지 |
| 운영자 숨김 | 운영자가 `A6`(C 화면)에서 숨긴 카드(`is_hidden_by_admin = TRUE`). 작성자 본인만 볼 수 있음 |
| 정지로 숨김 | 작성자가 정지되어 그 사람의 카드가 모두 안 보이는 상태. 별도 칸 없이 `users.status`로 판단 |
| 서명 URL | 몇 분만 열리는 비공개 이미지 주소 |
| 스파이크 | 본 개발 전에 짧게 해 보는 기술 실험 |
| SEO · 공유 미리보기 | 검색 엔진에 잘 나오게 하는 작업 · 카카오톡 등에 링크를 붙였을 때 뜨는 제목 · 설명 · 이미지 |

---

## 3. B가 꼭 알아야 할 공통 규칙

### 3.1 누가 쓸 수 있나

| 기능 | 비로그인 | 집사 · 수호집사 | 정지된 사용자 |
|---|---|---|---|
| 고양이 상세 보기 | ✅ | ✅ | ❌ (`㊽-2`) |
| 도감 등록 · 내 카드 수정 · 삭제 | ❌ → 로그인 `⓪` | ✅ (수정 · 삭제는 내 카드만) | ❌ |
| 안부 챙기기 `♡` · 안부 탭 | ❌ → 로그인 `⓪` | ✅ | ❌ |
| 사진 업로드(공용) | ❌ | ✅ | ❌ |

### 3.2 가드와 오류 (A 제공)

| 가드 | 실패 시 (전역 처리) |
|---|---|
| `maintenanceGuard` | `503` → `㊽-1` |
| `authGuard` (DB에서 사용자 조회) | `401` → refresh → 실패하면 `①` |
| `optionalAuth` | 비로그인도 통과 (고양이 상세) |
| `suspendedUserGuard` | `403 USER_SUSPENDED` → `㊽-2` |

| HTTP | B에서 나오는 경우 | 화면 |
|---|---|---|
| `400` | 지원하지 않는 형식 · 용량 초과 · 글자 수 위반 · 만료된 분석 | 스낵바 / `㉜`로 |
| `404` | 남의 분석 작업, 없는 · 삭제된 카드, 운영자 숨김(남의 것), 정지된 작성자의 카드, 남의 카드 수정 시도 | `㉟` |
| `409` | 같은 분석 작업으로 카드 두 번 발급 시도 | 안내 |

### 3.3 글자 수 (이모지 1개 = 1자)

| 필드 | 하한 | 상한 | 비고 |
|---|---|---|---|
| 고양이 이름 | 1 (공백만 ❌) | **12** | 금칙어 검사 없음 |
| 특징 & 한 줄 안부 | 0 | **100** | 카운터 `(N/100)` |

- E의 `countGraphemes`로 세요(백엔드는 A의 `@GraphemeLength`). zod `.max()` · `MaxLength`는 쓰지 않아요.
- 상한을 넘으면 더 입력되지 않게 막고 오른쪽에 `(N/최대)`만.

### 3.4 이미지 저장 위치 (✅ 확정) — B가 공통 모듈의 주인

| 이미지 | 버킷 | DB에 저장하는 값 | 화면에서 |
|---|---|---|---|
| 원본 사진 (`source_image_url`) | **비공개** | S3 키 | **어디에도 보여 주지 않음** (배경에 장소 단서) |
| 누끼 (`cutout_image_url`) | 공개 | `https://img.gilnyang.kr/...` | 카드 · 상세 · 공유 이미지 |
| AI 배경 2장 (`art_bg_url`, `body_bg_url`) | 공개 | `https://img.gilnyang.kr/...` | 카드 · 상세 |
| 프로필(A) · 승급 증빙(D) · 밥자리(C) | **비공개** | S3 키 | 주인 담당이 권한 확인 후 B의 `sign`으로 5분 서명 URL |

- 버킷 · IAM 역할 · `img.gilnyang.kr` 연결은 **E**가 만들고, 그 위에서 쓰는 업로드 · 저장 · 서명 코드는 **B**가 만들어요.
- ⚠️ 서명 URL은 몇 분 뒤 만료되므로 **DB · 프론트에 저장 금지**.

### 3.5 `cats` · `cat_cares`는 B만 써요

| 쓰기 | 누가 |
|---|---|
| 등록 · 수정 · 삭제 · 안부 챙김 수 | B 자체 API |
| 운영자 숨김 · 해제 | C의 `A6` → B `CatService.setHidden` |
| 탈퇴자의 안부 챙기기 정리 | A의 탈퇴 → B `CareService.removeAllByUser` |

- **읽기**는 다른 담당도 직접 해도 돼요. 단 **"이 카드를 보여 줘도 되나"** 는 B의 공개 조건(`CatService.publicFilter`, §6.12)으로만 판단해요(C의 지도 핀이 사용).
- `cats` 모델을 바꾸면 PR에 **A(스키마 병합)와 C(지도 조회 영향)** 리뷰를 받아요.

### 3.6 공통 화면 규칙 (요약, 컴포넌트는 E)

| 요소 | 규칙 |
|---|---|
| 모달 확인 버튼 | 일반 `#2A3038` / 진행 `#FF6600` / 삭제 `#FA342C` |
| 스낵바 | `#2A3038` 하나, 성공일 때만 체크 아이콘, 되돌리기 버튼 없음 |
| 이미지 실패 | `#F3F4F5` + `🐱` (`SafeImage`) |
| 실사 고양이 사진 | `④` 카드 · `⑤` 상세 · `㉝` 상단 · `㉓` 큰 타일에만. 지도 핀 · 빈 상태는 `🐱` |
| 임시저장 | 없음 |
| 새로고침 | `㉝`에서 새로고침하면 **`㉜`로** (AI 분석을 다시 해야 해요) |
| AI 라벨 | `㉝` 폼에 `AI` 표시를 **하지 않아요** |

---

## 4. 화면 목록

### 4.1 도감 등록 (`03 구역`)

| 화면 | 이름 | Figma |
|---|---|---|
| `㉜` | 사진 선택 · 촬영 | `125:213` |
| `㉜-1` | AI 분석 중 (4단계 로딩) | `147:251` |
| `㉜-2` | 고양이 인식 실패 | `267:332` |
| `㉜-3` | 분석 · 서버 오류 | `267:384` |
| `㉜-4` | 지원하지 않는 형식 · 용량 오류 | `271:332` |
| `㉝` | 도감 정보 입력 | `127:228` |
| `㉝-1` | 내 카드 정보 수정 | `280:414` |
| `㉝-2` | 이름 비었을 때 버튼 비활성 | `630:674` |
| `㊺` | 카드 발급 완료 오버레이 | `188:318` |
| 참고 | 모색 13종 표 | `127:339` |

> 마주친 위치 시트 `㊿-3`은 C의 `LocationPicker`를 써요.

### 4.2 `Card v2` 변형

| 변형 | Figma |
|---|---|
| 일반 4속성 (햇살 · 풀숲 · 물가 · 달빛) | `191:325` / `191:366` / `191:407` / `191:448` |
| 레어 B안 (금박 프레임 + CSS 홀로그램) | `191:489` |
| 긴 이름(12자) · 긴 동네(12자) | `193:320` |
| 귀컷 없음 / 귀컷 미확인 | `277:343` / `277:381` |

### 4.3 고양이 상세 (`02 구역`)

| 화면 | 이름 | Figma |
|---|---|---|
| `⑤-A` | 남의 글 상세 (기본 / 챙기는 중) | `48:39` / `122:250` |
| `⑤-A-1` | 안부 챙기기 실패 | `397:611` |
| `⑤-B` | 내 글 상세 (기본 / 챙기는 중) | `69:2` / `122:287` |
| `⑤-1` | 내 글 `⋮` 액션 시트 | `280:343` |
| `⑤-2` | 삭제 확인 모달 | `280:377` |
| `⑤-3` | 삭제 후 이전 화면 + 스낵바 | `282:365` |
| `⑤-4` | 운영자 숨김 카드 (작성자만) | `662:686` |

### 4.4 안부 탭 (`04 구역`)

| 화면 | 이름 | Figma |
|---|---|---|
| `㉒` | 안부 탭 빈 상태 (`🐱`) | `96:3` |
| `㉓` | 안부 탭 타일 목록 | `96:37` |
| `㉓-1` | 숨김 타일 (`숨김` 배지) | `662:750` |

> 집사가 돌봄 탭을 눌렀을 때의 `㉔`는 D예요.

---

## 5. 데이터

### 5.1 테이블 관계

```mermaid
erDiagram
    users ||--o{ cat_analyses : "분석 요청"
    users ||--o{ cats : "등록"
    cat_analyses ||--o| cats : "카드 1장으로 사용"
    users ||--o{ cat_cares : "안부 챙기기"
    cats ||--o{ cat_cares : "챙김 받음"
```

### 5.2 상태 변화 (`cat_analyses.status`)

```mermaid
stateDiagram-v2
    [*] --> PROCESSING: POST /cat-analyses
    PROCESSING --> SUCCEEDED: 인식 + 누끼 + 초안 성공<br/>(배경은 실패해도 됨)
    PROCESSING --> FAILED_RECOGNITION: 고양이 없음 · 여러 마리 · 흐림
    PROCESSING --> FAILED_ERROR: AI 서버 오류 · 전체 시간 초과
    SUCCEEDED --> 사용됨: POST /cats (used_at 기록)
    SUCCEEDED --> 만료: 1시간 안에 등록 안 함
    FAILED_RECOGNITION --> 만료
    FAILED_ERROR --> 만료
    만료 --> [*]: Cron ④가 행 · 이미지 삭제
    사용됨 --> [*]
```

### 5.3 `cat_analyses` — AI 분석 임시 작업

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | UUID | 분석 작업 ID (프론트에 노출) |
| `user_id` | BIGINT | 요청한 사람 |
| `status` | VARCHAR | `PROCESSING` · `SUCCEEDED` · `FAILED_RECOGNITION` · `FAILED_ERROR` |
| `source_image_url` | TEXT | 원본(리사이즈된 JPG)의 **S3 키** — 비공개 |
| `image_hash` | CHAR(64) | 업로드 파일 SHA-256 |
| `is_field_verified` | BOOLEAN | 카메라 촬영이면 `TRUE` |
| `cutout_image_url` | TEXT | **가운데 정렬까지 끝난** 누끼 (공개) |
| `art_bg_url` · `body_bg_url` | TEXT | AI 배경. 20초 넘거나 실패하면 `NULL` |
| `suggested_name` (12) · `suggested_coat_code` · `suggested_attribute` · `suggested_ear_cut` · `suggested_note` (100) | | AI 초안 |
| `used_at` | TIMESTAMPTZ | 카드 등록에 쓰인 시각 (한 번만 쓰게) |
| `expires_at` | TIMESTAMPTZ | **생성 + 1시간** |
| `created_at` | | |

### 5.4 `cats` — 도감 카드

| 컬럼 | 설명 |
|---|---|
| `author_id` | 작성자. 탈퇴해도 행은 남음 → `탈퇴한 사용자` |
| `analysis_id` | 연결된 분석 작업 (`UNIQUE` — 한 분석으로 카드 1장만) |
| `catalog_no` | `NO. 001`~. `UNIQUE(author_id, catalog_no)` |
| `name`(12) · `coat_code` · `attribute` · `ear_cut` · `note`(100) | 사용자 입력 |
| `lat` · `lng` · `region_name` | 마주친 위치. `region_name`은 `구 + 동` (예: `마포구 연남동`) |
| `is_rare` · `is_field_verified` · `is_emergency` | 레어 · 현장인증 · 응급 제보 |
| `image_hash` | 분석 작업에서 복사. `INDEX` |
| `cutout_image_url` · `art_bg_url` · `body_bg_url` | 분석 작업에서 복사 |
| `care_count` | 안부 챙김 수 (`≥ 5` 인기냥) |
| `is_hidden_by_admin` · `hidden_by_admin_id` · `hidden_at` | 운영자 숨김 |
| `deleted_at` | 작성자 삭제 (소프트) |

### 5.5 `cat_cares` — 안부 챙기기

| 컬럼 | 제약 · 주의 |
|---|---|
| `id`, `user_id`, `cat_id`, `created_at` | `UNIQUE(user_id, cat_id)`. 해제하면 **물리 삭제** |

### 5.6 도감 번호 발급 (A 함수)

```sql
-- A UserService.nextCatalogNo(tx, userId) 내부 — B는 이 함수를 호출만 해요
UPDATE users
SET next_catalog_no = next_catalog_no + 1
WHERE id = $1
RETURNING next_catalog_no - 1 AS issued_no;
```

| 규칙 | 이유 |
|---|---|
| 한 문장으로 +1 하고 이전 값을 받음 | 동시에 2장 등록해도 번호가 겹치지 않음 |
| 삭제해도 번호를 당기거나 다시 쓰지 않음 | 도감 번호는 "몇 번째로 만난 고양이"라는 기록 |
| 표시 | 3자리 0 채움(`NO. 001`), 1000부터 4자리 |

### 5.7 "이 고양이를 보여 줘도 되나?" 판단표

> 상세 · 안부 탭 · **C의 지도 핀** 모두 이 표를 따라요. **`users.status`를 꼭 같이 조회**해요. B가 `CatService.publicFilter()`로 조건을 한 곳에 만들어 C에게 제공해요.

| 고양이 상태 | 지도 핀 · `④` (C) | 상세 (남이 볼 때) | 상세 (작성자 본인) | 남의 안부 탭 |
|---|---|---|---|---|
| 정상 | ✅ | ✅ `⑤-A` | ✅ `⑤-B` | ✅ |
| 작성자 **탈퇴** | ✅ | ✅ 작성자 `탈퇴한 사용자`, `⋮` 없음 | — | ✅ |
| 작성자 **정지** | ❌ | ❌ `㉟` | ❌ (`㊽-2`) | ❌ 목록에서 빠짐 |
| **운영자 숨김** | ❌ | ❌ `㉟` | ✅ `⑤-4` 회색 배너 | ✅ `㉓-1` `숨김` 배지 |
| 작성자가 **삭제** | ❌ | ❌ `㉟` | ❌ `㉟` | ❌ 목록에서 빠짐 |

```sql
-- publicFilter가 만드는 공통 조건 (예시)
WHERE c.deleted_at IS NULL
  AND c.is_hidden_by_admin = FALSE
  AND u.status IN ('ACTIVE', 'WITHDRAWN')   -- 정지(SUSPENDED) 작성자는 숨김
```

---

## 6. 기능별 정책

### 6.1 공용 업로드 — API · `PhotoUploader` · 서명 URL (1~2주차, C · D · A가 기다림)

```mermaid
flowchart LR
    A["PhotoUploader<br/>(파일 선택)"] --> B{"JPG · PNG · WebP · HEIC?<br/>원본 20MB 이하?"}
    B -- "아니요" --> X["그 사진만 건너뛰고 스낵바"]
    B -- "예" --> C["HEIC면 heic2any (동적 import)<br/>browser-image-compression 2048px · JPG"]
    C --> D["POST /uploads/images<br/>(axios onUploadProgress)"]
    D --> E["서버: sharp로 EXIF 제거 →<br/>비공개 버킷 저장"]
    E --> F["응답: S3 키"]
```

| `PhotoUploader` 규칙 | 내용 |
|---|---|
| 허용 형식 | JPG · PNG · WebP · HEIC (HEIC는 JPG로 변환, HEIC를 골랐을 때만 동적 import) |
| 용량 | **원본** 20MB 초과면 그 사진만 건너뛰고 스낵바 |
| 리사이즈 | 긴 변 약 2048px, JPG (`browser-image-compression`) |
| 위치 정보 | 프론트 재인코딩 때 EXIF가 빠지고, 서버 `sharp`가 한 번 더 제거 |
| 개수 초과 | 앞에서부터 남은 자리만큼만, 안내 없이 |
| 업로드 중 | 사진마다 스피너, 제출 버튼 비활성 |
| 실패 | 그 사진을 목록에서 빼고 스낵바 `사진을 올리지 못했어요. 다시 시도해 주세요.` |
| 저장 | **비공개 버킷**, 응답은 S3 키 |

| 쓰는 곳 | 최대 장수 | 담당 |
|---|---|---|
| 프로필 (`MY5-1`) | 1 | A |
| 승급 B 증빙 | 5 | D |
| 밥자리 (`㊷` · `㊹`) | 3 | C |

| `ImageUrlService.sign(key)` | 내용 |
|---|---|
| 하는 일 | 비공개 S3 키 → **5분** 서명 URL |
| 권한 확인 | **부르는 쪽 책임**. 예: 밥자리는 C가 `canView` 통과 후, 증빙은 E의 `A2`가, 프로필은 A가 |
| `next/image` | 서명 URL은 `unoptimized` (곧 만료되는 주소라 최적화 캐시가 의미 없음) |

> 도감 사진(`㉜`)은 공용 업로드가 아니라 `POST /cat-analyses`가 직접 받아요(§6.2).

⚠️ **AI 스파이크가 늦어지면**: 2주차 말까지 배경 제거 업체가 확정되지 않으면 공용 업로드는 **C가 넘겨받고** B는 AI에 집중해요(R&R 리스크 대응).

### 6.2 사진 선택 · 전처리 (`㉜`, `㉜-4`)

```mermaid
flowchart TD
    A["㉜ 촬영 또는 앨범 (1장만)"] --> B{"형식이 JPG · PNG · WebP · HEIC?"}
    B -- "아니요" --> X1["㉜-4 스낵바: 지원하지 않는 사진 형식이에요. 다른 사진을 골라 주세요.<br/>선택 초기화"]
    B -- "예" --> C{"원본 20MB 이하?"}
    C -- "아니요" --> X2["스낵바: 사진 용량이 너무 커요. 다른 사진을 골라 주세요.<br/>선택 초기화"]
    C -- "예" --> D{"HEIC?"}
    D -- "예" --> E["heic2any로 JPG 변환 (동적 import)"]
    D -- "아니요" --> F
    E --> F["browser-image-compression<br/>긴 변 2048px · JPG · EXIF 제거"]
    F --> G["POST /cat-analyses (사진 + 촬영 여부)"]
```

| 규칙 | 내용 |
|---|---|
| 장수 | **1장만** |
| 촬영 구분 | `capture` 속성 경로로 찍은 경우 → `is_field_verified = TRUE` |
| 카메라 권한 화면 | 없음 (브라우저 기본 파일 선택 · 촬영 창을 써서 권한 요청 불필요) |
| 잘못된 파일 | `PhotoUploader`와 달리 **선택 자체를 초기화** |
| 해시 | 서버가 **업로드된 파일 바이트**로 SHA-256 계산 |

⚠️ `is_field_verified`는 프론트가 보낸 값이지만, 카드에는 **서버가 `cat_analyses`에 저장한 값**만 옮겨요. `POST /cats` 본문으로 다시 받지 않아요(레어 확률 조작 방지).

### 6.3 AI 분석 대기 화면 (`㉜-1`)

| 규칙 | 내용 |
|---|---|
| 진행 문구 4단계 | `📸 사진 확인` → `🪄 누끼 따기` → `🐾 모색 살펴보기` → `🏷️ 이름·태그 짓기` |
| 숨기는 단계 | `배경 만들기`는 **보여 주지 않아요** |
| 버튼 | 위쪽 `<` 뒤로가기 **숨김**, 아래 `취소하고 돌아가기`만 |
| 예상 시간 | 10~20초 |
| 화면 | 사진 미리보기 + 스캔 효과 |

💡 **제안 — 팀 확인 필요** (정해지지 않은 동작):

| 항목 | 제안 |
|---|---|
| 폴링 간격 | 1.5초마다 `GET /cat-analyses/:id` |
| 진행 단계 표시 | 응답에 `stage`(`CHECKING` · `CUTOUT` · `COAT` · `NAMING`)를 넣어 실제 진행에 맞춤. 어려우면 시간 기반 연출 |
| 전체 시간 상한 | 서버 기준 **60초** 안에 인식 · 누끼 · 초안이 끝나지 않으면 `FAILED_ERROR` |
| 동시 분석 | 한 사람이 `PROCESSING` 작업을 **1개만** (새 요청 시 이전 작업은 만료 처리) |
| `취소하고 돌아가기` | 폴링을 멈추고 `POST /cat-analyses/:id/cancel` → 서버는 `expires_at = NOW()`로 바꿔 Cron ④가 정리. AI 호출이 이미 나갔으면 결과는 버림 |

### 6.4 AI 파이프라인 (서버)

```mermaid
sequenceDiagram
    participant API as B 서버
    participant R as 1차 인식 (TensorFlow.js)
    participant BG as 배경 제거 (외부 API)
    participant N as normalizeCutout (sharp)
    participant V as Vision · 이미지 생성 (외부 API)
    participant DB as DB

    API->>DB: cat_analyses 생성 (PROCESSING, expires_at = +1시간)
    API->>R: 고양이가 있나?
    alt 없음 · 여러 마리 · 흐림
        API->>DB: FAILED_RECOGNITION
    else 한 마리
        par 동시에
            API->>BG: 배경 제거
            BG-->>API: 투명 PNG (원본 크기 · 원래 위치)
            API->>N: 고양이 영역 찾기 → 가운데 · 바닥 정렬
            N-->>API: 1024×1024 PNG → 공개 버킷
        and
            API->>V: 모색 · 귀컷 · 이름 · 한 줄 안부 초안
        and
            API->>V: AI 배경 2장 (20초 제한)
        end
        alt 누끼 또는 초안 실패
            API->>DB: FAILED_ERROR
        else 성공 (배경은 20초 넘으면 NULL)
            API->>DB: SUCCEEDED + 결과 저장
        end
    end
```

| 단계 | 하는 일 | 실패하면 |
|---|---|---|
| ① 고양이 인식 | 사진에 고양이가 **한 마리** 또렷하게 있는지 | `FAILED_RECOGNITION` (`㉜-2`) |
| ② 배경 제거 | 고양이만 남긴 투명 PNG | `FAILED_ERROR` (`㉜-3`) |
| ③ 누끼 가운데 정렬 | §6.5 | `FAILED_ERROR` |
| ④ 초안 | 이름 · 모색 13종 중 하나 · 귀컷 · 한 줄 안부 · 계절 · 장소 유형 | `FAILED_ERROR` |
| ⑤ AI 배경 2장 | 카드 아트 배경 + 상세 본문 배경. **사람 얼굴 · 글자 · 로고 금지** | **실패해도 등록은 계속**: 두 값 `NULL` → 화면은 속성 그라데이션 |

| 실패 화면 | 문구 · 버튼 | 규칙 |
|---|---|---|
| `㉜-2` 인식 실패 | `다른 사진 고르기` / `닫기` | 원인(없음 · 여러 마리 · 흐림)을 나눠 안내하지 않음 |
| `㉜-3` 오류 | `다시 시도하기` | **횟수 제한 없이** 다시 시도. **AI 없이 직접 입력하는 대체 경로는 없음** |

#### AI 도구 현황 (🧪 1주차 스파이크로 확정)

| 단계 | 현재 계획 | 상태 |
|---|---|---|
| 1차 인식 | `@tensorflow/tfjs-node` + 가벼운 분류 · 탐지 모델 | 🧪 정확도 · 속도 측정 |
| 배경 제거 | **외부 전문 API** 중 1개 — 후보: Bria RMBG(약 $0.018/장, 털 경계 처리 우수, 처음 100회 무료 — 하루 100장이 아님) · Photoroom(약 $0.02) · Pixelcut(약 $0.016) · Ideogram(약 $0.01) | 🧪 실제 고양이 사진으로 비교해 1개 선택 (2주차 확정) |
| 초안 · AI 배경 | 외부 Vision · 이미지 생성 API (`@google/genai` 또는 `openai`) | 🧪 |

| 쓰지 않기로 한 것 | 이유 |
|---|---|
| Gemini로 배경 제거 | 투명 누끼를 안정적으로 만들지 못함. 이미지 생성 모델은 고양이를 **다시 그려서** 실제 모습이 바뀔 수 있음 |
| remove.bg | 2026.12.01 단독 API 종료 (Canva로 흡수) |
| AWS Nova Canvas 배경 제거 | 2026.09.30 지원 종료, 서울 리전 미지원 |
| `@imgly/background-removal-node` (서버에서 직접) | **AGPL 라이선스** — 상용 라이선스 없이 쓰면 서비스 전체 코드를 공개해야 할 위험. 법률 검토 전까지 보류 |

| AI 계정 · 키 (B 관리) | 내용 |
|---|---|
| 배경 제거 API | 1주차 무료 체험으로 스파이크, 2주차 확정. **월 사용 한도** 설정 |
| Google AI Studio(Gemini) 또는 OpenAI | 사용량 과금 → **월 한도 · 결제 알림** 설정 |
| 키 보관 | E가 SSM Parameter Store에 넣음. B는 값만 전달, Git · 코드에 넣지 않음 |

⚠️ 외부 AI · 배경 제거 서비스에 사용자 사진을 보내므로, **개인정보 처리방침에 "외부 업체에 사진 처리 위탁"** 을 적어야 해요(법률 검토 항목).

### 6.5 누끼 가운데 정렬 — `normalizeCutout()` (✅ 2026.12.03 확정 · 실제 사진으로 검증 완료)

#### 왜 필요한가

배경 제거 서비스는 **원본 사진 크기와 고양이 위치를 그대로 둔 채** 배경만 지워 줘요. 사진 오른쪽 아래에 있던 고양이는 누끼에서도 오른쪽 아래에 있어요. 이걸 카드에 그대로 올리면 카드마다 고양이 위치 · 크기가 들쭉날쭉해요.

> 고양이 영역을 찾는 일은 AI가 필요 없는 **단순 픽셀 계산**이에요. 배경 제거 서비스가 해 주는 게 아니라 **우리 서버가 `sharp`로** 해요.

#### 알고리즘

```mermaid
flowchart LR
    A["배경 제거 결과<br/>(원본 크기 투명 PNG)"] --> B["① 알파 채널을 줄 · 칸마다 스캔<br/>불투명 픽셀 수 세기"]
    B --> C["② 고양이 상자 찾기<br/>(희미한 조각은 무시)"]
    C --> D["③ 상자만큼 자르기"]
    D --> E["④ 1024 캔버스의 80% 안에<br/>비율 유지하며 맞추기"]
    E --> F["⑤ 가로 가운데 ·<br/>세로는 바닥에서 6% 위에 붙이기"]
    F --> G["1024×1024 투명 PNG<br/>→ 공개 버킷 cutout_image_url"]
```

| 단계 | 내용 |
|---|---|
| ① 스캔 | 각 줄(행) · 각 칸(열)마다 알파값이 `ALPHA_MIN`(26, 약 10%) 이상인 픽셀 수를 셈 |
| ② 상자 | 그 수가 `max(3, min(가로, 세로) × 0.004)` 이상인 **첫 줄 · 마지막 줄 · 첫 칸 · 마지막 칸** = 고양이 상자. 털 끝의 희미한 조각 · 작은 얼룩은 자동으로 빠짐 |
| ③ 자르기 | 상자대로 자름 |
| ④ 맞추기 | 1024×1024 캔버스의 **80% 안전 영역**(819×819) 안에 들어가도록 비율 유지(`fit: 'inside'`) |
| ⑤ 붙이기 | **가로는 가운데**, **세로는 바닥 기준**(아래 6% 여백). 세로까지 가운데로 두면 떠 보여요 |
| 상자를 못 찾음 | 불투명 픽셀이 없으면 `NO_SUBJECT` 오류 → `FAILED_RECOGNITION` |

| 값 | 의미 | 값 |
|---|---|---|
| `SIZE` | 결과 캔버스 한 변 | `1024` |
| `SAFE` | 고양이가 차지할 최대 비율 | `0.80` |
| `BOTTOM` | 바닥 여백 비율 | `0.06` |
| `ALPHA_MIN` | 불투명으로 볼 알파값 | `26` (약 10%) |
| 최소 픽셀 수 | 노이즈 줄 · 칸 거르기 | `max(3, min(W,H) × 0.004)` |

| 검증 결과 (2026.12.03, 사용자 제공 사진) | 값 |
|---|---|
| 입력 | 1000×779, 고양이가 오른쪽 아래로 치우침 |
| 찾은 상자 | `left 399, top 227, width 422, height 473` |
| 결과 배치 | `x 147, y 144, w 731, h 819` (가로 가운데 · 바닥 기준) |
| 처리 시간 | 약 **187ms** (AI 호출 없음) |

| 규칙 | 내용 |
|---|---|
| 저장 | 정렬된 결과만 `cutout_image_url`로 저장. 정렬 전 누끼는 보관하지 않음 |
| 라이브러리 | `sharp` 하나 (Apache 2.0) |
| ⚠️ 배포 | `sharp`는 운영체제별 바이너리가 따로 있어요. **Mac에서 만든 `node_modules`를 복사하지 말고** Linux Docker 빌드(GitHub Actions)에서 설치해요 |

```js
// 핵심 코드 (요약) — 실제 검증에 쓴 코드
async function normalizeCutout(buf) {
  const SIZE = 1024, SAFE = 0.8, BOTTOM = 0.06, ALPHA_MIN = 26;
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const rows = new Array(H).fill(0), cols = new Array(W).fill(0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
    if (data[(y * W + x) * 4 + 3] >= ALPHA_MIN) { rows[y]++; cols[x]++; }
  const min = Math.max(3, Math.round(Math.min(W, H) * 0.004));
  const first = (a) => a.findIndex((v) => v >= min);
  const last = (a) => a.length - 1 - [...a].reverse().findIndex((v) => v >= min);
  const top = first(rows), bottom = last(rows), left = first(cols), right = last(cols);
  if (top < 0 || left < 0) throw new Error('NO_SUBJECT');
  const cat = await sharp(buf)
    .extract({ left, top, width: right - left + 1, height: bottom - top + 1 })
    .resize({ width: SIZE * SAFE, height: SIZE * SAFE, fit: 'inside' })
    .png().toBuffer({ resolveWithObject: true });
  const x = Math.round((SIZE - cat.info.width) / 2);
  const y = Math.round(SIZE - SIZE * BOTTOM - cat.info.height);
  return sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: cat.data, left: x, top: y }]).png().toBuffer();
}
```

### 6.6 정보 입력 (`㉝`, `㉝-2`) · 마주친 위치 · 응급 제보

| 항목 | 필수 | 규칙 | AI 초안 |
|---|---|---|---|
| 이름 `name` | ✅ | 최대 **12자**, 금칙어 없음. 비었거나 **공백만**이면 등록 버튼 비활성(`㉝-2`) | ✅ |
| 모색 `coat_code` | ✅ | 13종 중 하나. 고르면 **속성이 자동으로 정해짐** | ✅ 미리 선택 |
| 귀컷 `ear_cut` | ✅ | `😺 없음` / `✂️ 있음` / `❓ 확인 불가` (기본 `UNKNOWN`) | ✅ |
| 특징 & 한 줄 안부 `note` | | 최대 **100자**, 카운터 `(N/100)` | ✅ |
| 마주친 위치 | ✅ | `㊿-3` 시트(C의 `LocationPicker`) | |
| 응급 제보 `is_emergency` | | 체크박스 `아이가 다쳤거나 아파 보여요` | |

⚠️ 모색을 바꿔 속성이 달라져도 **이미 만든 AI 배경은 그대로** 둬요. 카드 테두리 · 본문 색만 새 속성으로 바뀌어요.

#### 모색 13종 → 속성 4종 (✅ 확정)

| 계열 | 모색 | `coat_code` | 속성 |
|---|---|---|---|
| 줄무늬 | 🧡 치즈 (노랑 줄무늬) | `CHEESE` | ☀️ `SUN` |
| 줄무늬 | 🐟 고등어 (짙은 줄무늬) | `MACKEREL` | 🌿 `FOREST` |
| 줄무늬 | 🩶 회색 줄무늬 (은빛 · 연회색) | `GRAY_TABBY` | 💧 `WATER` |
| 얼룩 · 삼색 | 🤵 턱시도 (검정 + 배 · 발 하양) | `TUXEDO` | 🌙 `MOON` |
| 얼룩 · 삼색 | 🐄 젖소 (하양 + 검정 얼룩) | `COW` | 💧 `WATER` |
| 얼룩 · 삼색 | 🎨 삼색이 (하양 · 검정 · 노랑) | `CALICO` | ☀️ `SUN` |
| 얼룩 · 삼색 | 🌀 카오스 (검정 · 노랑 불규칙) | `TORTOISE` | 🌿 `FOREST` |
| 얼룩 · 삼색 | 🌸 파스텔 삼색 (연회색 · 크림 · 하양) | `PASTEL_CALICO` | 💧 `WATER` |
| 단색 · 포인트 | 🐈‍⬛ 올블랙 | `ALL_BLACK` | 🌙 `MOON` |
| 단색 · 포인트 | 🤍 올화이트 | `ALL_WHITE` | 💧 `WATER` |
| 단색 · 포인트 | 🍦 크림 · 베이지 | `CREAM` | ☀️ `SUN` |
| 단색 · 포인트 | 🐺 그레이 (전체 진회색) | `GRAY` | 🌙 `MOON` |
| 단색 · 포인트 | 🎭 포인트 (얼굴 · 귀 · 꼬리만 짙은 색) | `POINT` | 🌙 `MOON` |

> 💡 이 표는 `packages/shared/coat.ts`(E의 패키지, 내용은 B가 작성)에 상수로 두고 프론트 · 백엔드 · AI 프롬프트가 같이 쓰는 것을 제안해요. 속성은 서버가 `coat_code`로 다시 계산해 저장해요(프론트 값을 믿지 않음).

#### 마주친 위치 `㊿-3`

| 규칙 | 내용 |
|---|---|
| 컴포넌트 | C의 `LocationPicker`를 **반경 제한 없이**(`radiusKm` 없음) 사용 |
| 방식 | 지도 가운데 고정 `📍`, 지도를 움직여서 선택. 주소 검색 없음 |
| 거리 제한 | **없음** (3km 제한은 밥자리만) |
| `region_name` | 시 · 도는 빼고 **`구 + 동`** (예: `마포구 연남동`). 카드에서 12자 넘으면 말줄임 |

#### 응급 제보 알림

| 규칙 | 내용 |
|---|---|
| 받는 사람 | 고양이 좌표에서 **반경 3km 안에 활동 동네가 있는 수호집사** (C `NeighborhoodService.findGuardianIdsWithin(lat, lng, 3, { excludeUserId: 작성자 })`) |
| 작성자 본인 | 3km 안 수호집사여도 **보내지 않음** |
| 알림 | `EMERGENCY_CAT`, 제목 `🚨 근처에 도움이 필요한 냥이가 있어요`, 대상 `CAT` · 카드 ID → 고양이 상세 `⑤-A` |
| 받을 사람 0명 | 오류 없이 조용히 성공 |
| 보내는 시점 | **커밋 후** (A의 `afterCommit` + `NotificationService.notify`) |

### 6.7 도감 발급 (`POST /cats`) · 레어 판정

```mermaid
flowchart TD
    A["POST /cats (analysisId + 입력값)"] --> B{"분석 작업이 내 것 · SUCCEEDED ·<br/>아직 안 씀 · 1시간 안?"}
    B -- "아니요" --> X["400 또는 404<br/>(만료면 ㉜로 다시)"]
    B -- "예" --> C["UPDATE cat_analyses SET used_at = NOW()<br/>WHERE id = ? AND used_at IS NULL"]
    C -- "0행 (이미 씀)" --> Y["409 (동시 두 번 제출 차단)"]
    C -- "1행" --> D["A nextCatalogNo → NO. 발급"]
    D --> E{"같은 image_hash 카드가 이미 있나?"}
    E -- "예" --> R0["레어 0%"]
    E -- "아니요" --> F{"현장인증?"}
    F -- "예" --> R4["레어 4%"]
    F -- "아니요" --> R2["레어 2%"]
    R0 --> G["cats INSERT (즉시 전체 공개)"]
    R4 --> G
    R2 --> G
    G --> H["커밋"]
    H --> I{"응급 제보?"}
    I -- "예" --> J["3km 수호집사에게 EMERGENCY_CAT"]
    I -- "아니요" --> K["카드 데이터 응답 → ㊺"]
    J --> K
```

| 규칙 | 내용 |
|---|---|
| 서버가 직접 옮기는 값 | `is_field_verified` · `image_hash` · 누끼 · 배경 URL은 **`cat_analyses`에서 서버가 읽어** 복사. 요청 본문으로 받지 않음 |
| 레어 확률 | 기본 **2%**, 현장인증 **4%**, 같은 사진 재등록 **0%**. **확률 숫자는 화면에 공개하지 않음** |
| 같은 고양이 여러 번 등록 | **막지 않음** (사람마다 다른 카드) |
| 공개 | 등록 즉시 전체 공개 |
| 난수 | `crypto.randomInt` 사용 (`Math.random` 대신) |

### 6.8 발급 오버레이 `㊺`

| 규칙 | 내용 |
|---|---|
| 배경 | 딤 아래에 안부 탭 `㉓` |
| 위 | 흰 배너 `🎉 새로운 냥이 카드 획득!` |
| 가운데 | `Card v2` (358×500) |
| 닫기 | 오른쪽 위 `✕`만 → 안부 탭 `㉓`. **아래 버튼 없음** |
| 레어 | 같은 크기 · 배치 + 금박 프레임 + CSS 홀로그램 |
| 없는 것 | `🔥 동네 인기냥` 배지, `CareToggle` |
| 연출 | 💡 `motion` 라이브러리 도입 여부는 B가 결정 (CSS만으로도 가능) |

### 6.9 카드 수정 (`㉝-1`, `PATCH /cats/:catId`)

| 규칙 | 내용 |
|---|---|
| 누가 | 작성자 본인 + 삭제 안 된 카드 |
| 고칠 수 있는 것 | 이름 · 모색(→ 속성) · 귀컷 · 한 줄 안부 · 마주친 위치 |
| 고칠 수 없는 것 | **사진 전부**(원본 · 누끼 · AI 배경), 응급 제보, 레어, 현장인증, 도감 번호 |
| 이름 비움 · 공백만 | 저장 버튼 비활성 |
| 모색 변경 | AI 배경 유지 |
| 새로고침 | DB에 저장된 최신 값이 보여야 함 |
| 운영자 숨김 카드 | 💡 수정 허용 (숨김 상태는 그대로) — 제안 |

### 6.10 공용 `Card v2` 컴포넌트

| 사용처 | 사용 |
|---|---|
| `㊺` 발급 오버레이 (B) | ✅ 카드 전체 |
| `④` 지도 카드 오버레이 (C) | ✅ 카드 전체 |
| `⑤` 상세 · `㉝` · `㉓` 안부 탭 | ❌ **사진 영역만** (카드 프레임 없이) |

```mermaid
flowchart TB
    subgraph CARD["Card v2 · 358×500 · 모서리 22"]
        H["헤더: 등급 필(일반 은색 / 레어 금색) · 이름 · 속성 아이콘"]
        ART["아트 창: AI 배경 (없으면 속성 그라데이션) + 누끼 + ✦<br/>레어: 금박 프레임 + CSS 홀로그램"]
        SKILL["스킬 줄: 모색 이모지 원 · 모색명 · ✅ 현장인증 칩"]
        BODY["본문: 한 줄 안부 (최대 3줄 말줄임, 해시태그 없음)"]
        RIB["리본 3칸: 📍 동네 144px · 📅 날짜 100px · 귀컷 84px"]
        FOOT["푸터: Found by 닉네임 · NO. 001"]
        H --> ART --> SKILL --> BODY --> RIB --> FOOT
    end
```

| 요소 | 넘칠 때 규칙 |
|---|---|
| 이름 | 기본 20px Bold. 칸(200px)을 넘으면 **16px로 한 번** 줄이고, 그래도 넘치면 1줄 말줄임 |
| 한 줄 안부 | 최대 3줄 말줄임 |
| 동네 | `구+동`, 12자 넘으면 말줄임 |
| 닉네임 | 1줄 말줄임. 탈퇴면 `탈퇴한 사용자` |
| 누끼 실패 | `#F3F4F5` + `🐱` |

| 귀컷 값 | 리본 표기 |
|---|---|
| `YES` | `✂️ TNR 완료` |
| `NONE` | `😺 귀컷 없음` |
| `UNKNOWN` | `❓ 귀컷 미확인` |

#### Props 계약 (C와 공유)

```ts
export type CatAttribute = 'SUN' | 'FOREST' | 'WATER' | 'MOON';
export type EarCutStatus = 'NONE' | 'YES' | 'UNKNOWN';

export interface CatCardData {
  id: number;
  catalogNo: number;              // NO. 001 (3자리 0 채움, 1000+는 4자리)
  name: string;                   // 최대 12자
  coatCode: string;               // 모색 13종 코드
  attribute: CatAttribute;
  earCut: EarCutStatus;
  note: string | null;            // 최대 100자
  regionName: string;             // 구+동
  isRare: boolean;                // true면 레어 B안
  isFieldVerified: boolean;       // true면 ✅ 현장인증 칩
  cutoutImageUrl: string;
  artBgUrl: string | null;        // null이면 속성 그라데이션
  authorNickname: string | null;  // null이면 '탈퇴한 사용자'
  createdAt: string;              // ISO 8601
}

export interface CatCardV2Props {
  card: CatCardData;
  popularBadge?: boolean;         // ④에서만 care_count >= 5일 때 true (㊺는 false)
  onPressCard?: () => void;       // ④에서 카드 탭 → ⑤ 상세
}
```

| 스타일 도구 | 사용 |
|---|---|
| vanilla-extract `recipes` | 일반 4속성 · 레어 변형 |
| CSS 그라데이션 오버레이 | 레어 홀로그램 |
| 측정 훅 (직접 구현) | 이름 20px → 16px 축소 |

> B는 **1주차에** `CatCardData` 타입과 `Card v2`를 목업 데이터로 먼저 배포해 C의 `④`가 막히지 않게 해요.

### 6.11 고양이 상세 (`⑤-A`, `⑤-B`)

| 순서 | 표시 항목 | 비고 |
|---|---|---|
| 1 | 사진 영역 | AI 배경(`art_bg_url`, 없으면 속성 그라데이션) + 누끼 겹쳐서 |
| 2 | 배지 | `🔥 동네 인기냥`(`care_count ≥ 5`) 등 |
| 3 | 이름 + `NO. 001` + `Found by 닉네임` | 탈퇴 작성자는 `탈퇴한 사용자` |
| 4 | `🐾 모색` | |
| 5 | `👂 귀컷 여부` | |
| 6 | `💬 특징 & 한 줄 안부` | |
| 7 | `📍 마주친 위치` | C의 `StaticMap`(정적 지도 미리보기) + `동네명 인근 (날짜)` |
| 8 | `CareToggle` | `♡ 계속 안부 챙기기` ↔ `♥ 안부 챙기는 중` |
| — | 오른쪽 위 `⋮` | **내 글에만** |

> 표시 순서는 등록 화면 `㉝`의 입력 순서와 같아요. 보여 줄지 판단은 §5.7 표.

### 6.12 안부 챙기기 `CareToggle` · 공개 조건 `publicFilter`

```mermaid
stateDiagram-v2
    [*] --> 안챙김
    안챙김 --> 요청중_추가: 탭
    요청중_추가 --> 챙기는중: 성공 + 스낵바
    요청중_추가 --> 안챙김: 실패 → 되돌리기 + 실패 문구
    챙기는중 --> 요청중_해제: 탭 (확인 없이)
    요청중_해제 --> 안챙김: 성공 (스낵바 없음)
    요청중_해제 --> 챙기는중: 실패 → 되돌리기 + 실패 문구
```

| 상황 | 결과 |
|---|---|
| 비로그인이 탭 | 로그인 `⓪` |
| 추가 성공 | 스낵바(체크) `안부 챙기는 고양이에 추가했어요` — **실행 취소 버튼 없음** |
| 해제 | 확인 모달 · 스낵바 **없이** 바로 해제 |
| 요청 중 또 탭 | **무시** (연타 방지) |
| 네트워크 실패 (`⑤-A-1`) | 이전 상태로 되돌리고 `안부 챙기기를 하지 못했어요. 다시 시도해 주세요.` |
| 이미 챙기는데 또 추가 요청 | 💡 성공으로 처리(같은 결과) — 409를 내지 않음 (제안) |
| 서버 처리 | 한 트랜잭션: `cat_cares` 추가/삭제 + `cats.care_count ± 1`(**0 아래로 안 내려감**, B 내부) |
| 사용처 | `⑤` 상세(B), `④` 지도 카드 오버레이(C) — **B가 컴포넌트로 제공** |

- 프론트는 TanStack Query **낙관적 업데이트**(먼저 화면을 바꾸고, 실패하면 되돌리기)로 구현해요.

💡 **제안 — 팀 확인 필요**: Figma `⑤-B`(내 글)에 `챙기는 중` 상태(`122:287`)가 있어서 **내 고양이도 안부 챙기기 가능**으로 읽혀요. 이대로 허용하는 것을 제안해요(인기냥 집계에 본인 1표 포함).

| `CatService.publicFilter()` | 내용 |
|---|---|
| 하는 일 | §5.7의 "남에게 보여도 되는 카드" 조건(삭제 아님 · 숨김 아님 · 작성자 정지 아님)을 Prisma `where` 조각으로 돌려줌 |
| 쓰는 곳 | B의 상세 · 안부 탭, **C의 지도 고양이 핀 `GET /map/pins`** |
| 이유 | 같은 조건을 두 사람이 따로 쓰면 한쪽만 고쳐지는 일이 생겨요 |

### 6.13 내 글 관리 (`⑤-1`~`⑤-3`)

```mermaid
flowchart LR
    A["⑤-B 내 글 상세"] -- "⋮" --> B["⑤-1 액션 시트"]
    B -- "수정하기" --> C["㉝-1 수정 화면<br/>(사진은 못 바꿈)"]
    B -- "삭제하기" --> D["⑤-2 삭제 모달<br/>확인 버튼 빨강 #FA342C"]
    D -- "확인" --> E["DELETE /cats/:catId<br/>deleted_at = NOW()"]
    E --> F["⑤-3 이전 화면 + 스낵바<br/>냥이 카드를 삭제했어요."]
```

| 규칙 | 내용 |
|---|---|
| 삭제 방식 | 소프트 삭제 — 도감 번호를 다시 쓰지 않기 위해 |
| 삭제 즉시 | 지도 · 상세 · **모든 사람의 안부 탭**에서 사라짐 |
| 안부 챙기던 사람들 | **알림 보내지 않음** |
| 삭제 권한 | 작성자 본인만 (서버에서 `author_id` 확인) |

### 6.14 고양이 상세 SEO · 공유 미리보기 (`⑤-A`) — ✅ 2026.12.03 확정

> 고양이 상세는 **로그인 없이 볼 수 있는 공개 페이지**라 검색 · 공유를 지원해요.

```mermaid
sequenceDiagram
    participant Br as 브라우저 / 검색 로봇
    participant N as Next 서버 (서버 컴포넌트)
    participant S as NestJS (내부 주소)

    Br->>N: GET /cats/123
    N->>S: fetch GET /api/v1/cats/123 (쿠키 없이 · no-store)
    alt 공개 가능
        S-->>N: 고양이 정보
        N-->>Br: HTML (메타 태그 + 본문)
        Br->>S: (화면이 뜬 뒤) 쿠키와 함께 GET /api/v1/cats/123
        S-->>Br: 개인화 정보 (♥ 상태 · 내 글 여부)
    else 삭제 · 숨김 · 작성자 정지
        S-->>N: 404
        N-->>Br: notFound() → ㉟
        Note over Br: 로그인 상태면 브라우저에서 한 번 더 조회해서<br/>작성자 본인이면 ⑤-4로 바꿔 보여 줌
    end
```

| 규칙 | 내용 |
|---|---|
| 서버 호출 | **`fetch`**(axios 아님), **쿠키 없이(비로그인)**, `cache: 'no-store'`, NestJS **내부 주소**로 |
| 요청 합치기 | `generateMetadata`와 본문이 orval이 만든 **같은 서버용 함수**를 써서 요청은 1번만 |
| 메타 제목 | `이름 · 동네` (동 단위, 예: `치즈 · 마포구 연남동`) |
| 메타 설명 | 한 줄 안부. 없으면 기본 문구 |
| 공유 이미지 | **상세 상단 사진 그대로** — AI 배경 + 누끼를 `next/og`로 1장(1200×630) 합성. 경로 `app/cats/[catId]/opengraph-image.tsx`. 카드 테두리 · 글자 · 배지 없음 |
| 배경이 없으면 | 속성별 기본 그라데이션 |
| ⚠️ 원본 사진 | **절대 쓰지 않아요** (배경에 정확한 장소 단서) |
| ⚠️ 위치 | 메타 · 공유 이미지에 **정확한 좌표 금지**, 동 단위까지만 |
| 개인화 | `CareToggle` ♥ 상태 · `⋮` · 작성자 본인의 `⑤-4`는 화면이 뜬 뒤 브라우저에서 채움 |
| 서버 렌더링 안 하는 곳 | 내 글 `⑤-B`, 안부 탭(`noindex`) |
| 검색 노출 기본값 | `noindex` 기본 · `robots.ts` · 사이트맵 1단계는 **E**. B는 고양이 상세만 `index`로 |
| 사이트맵 2단계 | 카드가 쌓이면 `GET /api/v1/cats/sitemap`(공개 고양이 `id` · 수정일)을 B가 추가 (78 → 79) |

### 6.15 안부 탭 (`㉒`, `㉓`, `㉓-1`)

| 규칙 | 내용 |
|---|---|
| 빈 상태 `㉒` | 챙기는 고양이(보이는 것 기준)가 0마리 → `🐱` + `첫 만남 기록하기` → `㉜` |
| 정렬 | `최신순` / `오래된순` — **고양이 등록일** 기준 |
| 정렬 기억 | **안 해요.** 들어올 때마다 `최신순` |
| 타일 이미지 | **사진 영역만**: 누끼 + AI 배경(없으면 그라데이션). 실패하면 `#F3F4F5` + `🐱` |
| 숨김 타일 `㉓-1` | 운영자가 숨긴 고양이는 `숨김` 배지를 붙여 목록에 남김 |
| 목록에서 빠지는 것 | 작성자가 삭제했거나, 작성자가 정지됨 |
| 오른쪽 위 `＋` | 도감 등록 `㉜` |

💡 **제안 — 팀 확인 필요**: 안부 탭 목록은 **커서 방식 20개씩 무한 스크롤**을 제안해요(정해진 페이지 크기가 없어요).

---

## 7. 어드민

B는 어드민 화면이 없어요. 냥이 카드 숨김 · 해제는 **C의 `A6`** 가 B의 `CatService.setHidden`을 호출해요(§9.1).

---

## 8. API

> 사용자 API 앞에 `/api/v1`. 가드 약어: **M** maintenance · **A** auth · **oA** optionalAuth · **S** suspended

| # | Method | 주소 | 가드 | 하는 일 |
|---|---|---|---|---|
| 1 | POST | `/uploads/images` | M, A, S | **공용 업로드**: 프로필 · 증빙 · 밥자리 사진 → EXIF 제거 → 비공개 버킷 → S3 키 |
| 2 | POST | `/cat-analyses` | M, A, S | 도감 사진 1장(multipart) + 해시 + 분석 시작 |
| 3 | GET | `/cat-analyses/:analysisId` | M, A | 진행 상태 · 결과 (폴링) |
| 4 | POST | `/cat-analyses/:analysisId/cancel` | M, A | `취소하고 돌아가기` |
| 5 | POST | `/cats` | M, A, S | 도감 발급 |
| 6 | PATCH | `/cats/:catId` | M, A, S | 내 카드 수정 (사진 제외) |
| 7 | GET | `/cats/cared?sort=latest\|oldest` | M, A, S | 안부 탭 목록 |
| 8 | GET | `/cats/:catId` | M, oA | 고양이 상세 (SEO 서버 렌더링 + 브라우저 재조회) |
| 9 | DELETE | `/cats/:catId` | M, A, S | 내 카드 삭제 |
| 10 | POST | `/cats/:catId/care` | M, A, S | 안부 챙기기 추가 |
| 11 | DELETE | `/cats/:catId/care` | M, A, S | 안부 챙기기 해제 |

⚠️ **주소 등록 순서**: `GET /cats/cared`를 `GET /cats/:catId`**보다 먼저** 등록하세요. 반대로 하면 `cared`를 고양이 ID로 읽어 버려요.

### 요청 · 응답 예시

**`POST /api/v1/uploads/images`** (multipart)
```json
// 응답
{ "key": "private/spot/42/9f1c.jpg" }
```

**`GET /api/v1/cat-analyses/:id`** — 성공
```json
{
  "analysisId": "6d3f...",
  "status": "SUCCEEDED",
  "stage": null,
  "cutoutImageUrl": "https://img.gilnyang.kr/cutout/6d3f.png",
  "artBgUrl": null,
  "bodyBgUrl": null,
  "suggested": { "name": "치즈", "coatCode": "CHEESE", "attribute": "SUN", "earCut": "UNKNOWN", "note": "햇볕 좋은 담벼락에서 낮잠 중" },
  "expiresAt": "2026-12-03T15:12:00+09:00"
}
```

**`POST /api/v1/cats`**
```json
// 요청 — is_field_verified · image_hash · 이미지 URL은 보내지 않아요
{
  "analysisId": "6d3f...",
  "name": "치즈",
  "coatCode": "CHEESE",
  "earCut": "YES",
  "note": "연남동 골목 대장",
  "lat": 37.5635, "lng": 126.9235, "regionName": "마포구 연남동",
  "isEmergency": false
}
// 응답 201 → CatCardData 모양
```

**`GET /api/v1/cats/101`** (로그인한 작성자 본인이 볼 때)
```json
{
  "id": 101, "catalogNo": 1, "name": "치즈", "coatCode": "CHEESE", "attribute": "SUN",
  "earCut": "YES", "note": "연남동 골목 대장", "regionName": "마포구 연남동",
  "isRare": false, "isFieldVerified": true,
  "cutoutImageUrl": "https://img.gilnyang.kr/cutout/101.png", "artBgUrl": null, "bodyBgUrl": null,
  "careCount": 6, "authorNickname": "졸린고등어",
  "isMine": true, "isCared": true, "isHiddenByAdmin": false,
  "createdAt": "2026-12-01T09:12:00+09:00"
}
```

| 오류 | 응답 |
|---|---|
| 분석 작업 만료 | `400 { code: 'ANALYSIS_EXPIRED' }` → 프론트는 `㉜`로 |
| 이미 사용된 분석 작업 | `409 { code: 'ANALYSIS_ALREADY_USED' }` |
| 남의 분석 작업 | `404` |

---

## 9. 다른 담당과 주고받는 것

### 9.1 B가 만들어 주는 것

| 이름 | 하는 일 | 알림 | 쓰는 곳 | 언제 |
|---|---|---|---|---|
| `Card v2` + `CatCardData` | 카드 컴포넌트 | — | C `④` | **1주차 목업** |
| `CareToggle` | 안부 챙기기 버튼 (낙관적 업데이트 포함) | — | C `④` | 3주차 |
| `CatService.publicFilter()` | 남에게 보여도 되는 카드 조건 (§6.12) | — | C 지도 핀 | **2주차** (C 지도 핀과 같은 주) |
| `CatService.setHidden(tx, catId, hidden, adminId)` | `is_hidden_by_admin` · `hidden_by_admin_id` · `hidden_at` | 없음 (작성자 알림은 C의 `A6`) | C `A6` | 1주차 스텁 |
| `CareService.removeAllByUser(tx, userId)` | 탈퇴자의 `cat_cares` 삭제 + 카드별 `care_count - 1`(0 미만 방지) | 없음 | A 탈퇴 | 1주차 스텁 |
| 공용 업로드 API · `PhotoUploader` | §6.1 | — | A · C · D | **2주차** |
| `ImageUrlService.sign(key)` · S3 · `sharp` 공통 모듈 | 비공개 이미지 5분 서명 URL, 업로드 · 삭제 | — | A · C · D · E | 2주차 |

```sql
-- care_count 증감: 0 아래로 내려가지 않게
UPDATE cats SET care_count = GREATEST(0, care_count + $2) WHERE id = $1;
```

### 9.2 B가 가져다 쓰는 것

| 이름 | 주인 | 용도 |
|---|---|---|
| 가드 · 우회 로그인 · `afterCommit` · `@GraphemeLength` | A | 전체 |
| `UserService.nextCatalogNo` | A | 도감 번호 |
| `NotificationService.notify` | A | `EMERGENCY_CAT` |
| `NeighborhoodService.findGuardianIdsWithin` | C | 응급 제보 받을 사람 |
| `LocationPicker` · `StaticMap` | C | `㊿-3` 마주친 위치, `⑤` 위치 미리보기 |
| `Modal` · `Snackbar` · `SafeImage` · `EmptyState` · `ErrorState` · `NotFoundPage` · `useCharLimit` · `countGraphemes` | E | 공통 |
| S3 버킷 · IAM 역할 · `img.gilnyang.kr` | E | 저장소 |
| 등록 진입 (`①`·`②` `＋`, `①-1` `첫 냥이 기록하기`) · 카드 탭 → 상세 | C | 화면 연결 |

---

## 10. Cron ④ — 쓰지 않은 분석 결과 정리

| 항목 | 내용 |
|---|---|
| 목적 | `㉜-1`~`㉝` 도중 나가거나 취소해서 카드로 이어지지 않은 분석 작업과 이미지 정리 |
| 주기 | 매시간 (`0 * * * *`, `timeZone: 'Asia/Seoul'`) |
| 대상 | `WHERE used_at IS NULL AND expires_at <= NOW()` |
| 지울 파일 | 원본(**비공개 버킷**) + 누끼 · 배경 2장(**공개 버킷**) — `NULL`은 건너뜀 |

```mermaid
flowchart TD
    A["만료된 미사용 분석 작업 조회"] --> B["S3 파일 삭제 (두 버킷)"]
    B -- "성공" --> C["DB 행 삭제"]
    B -- "실패" --> D["DB 행 남김 → 다음 회차에 재시도"]
```

| ⚠️ 안전 규칙 | 이유 |
|---|---|
| **파일 먼저 지우고 DB 행은 나중에** | DB를 먼저 지우면 파일 위치를 잃어 영원히 남는 파일(고아)이 생겨요 |
| `used_at IS NOT NULL` 행은 절대 건드리지 않음 | 카드에서 쓰는 이미지예요 |
| `cats`에서 참조 중인 URL은 지우지 않음 | 위와 같은 이유 (이중 확인) |
| 서버 1개만 실행 | `server` 컨테이너가 하나라 Cron이 한 번만 돌아요 |

---

## 11. 구현 순서 (7주)

```mermaid
flowchart LR
    subgraph W1["1주차"]
        A["자기 모델 작성 · Card v2 목업<br/>CatService · CareService 스텁"]
        B["🧪 AI 스파이크<br/>인식 · 배경 제거 업체 비교"]
    end
    subgraph W2["2주차"]
        C["스파이크 결론 · 업체 확정<br/>공용 업로드 API · PhotoUploader · sign<br/>publicFilter · 분석 API 시작"]
    end
    subgraph W3["3주차"]
        D["AI 파이프라인 · 폴링<br/>normalizeCutout · ㉝ 정보 입력 · CareToggle"]
    end
    subgraph W4["4주차"]
        E["도감 발급 · 레어 · ㊺ · ㉝-1 수정"]
    end
    subgraph W5["5주차"]
        F["고양이 상세 · 안부 챙기기 · 안부 탭"]
    end
    subgraph W6["6~7주차"]
        G["상세 SEO · 공유 이미지 · Cron ④<br/>→ 통합 테스트 · AI 비용 점검"]
    end
    W1 --> W2 --> W3 --> W4 --> W5 --> W6
```

### 1주차 스파이크에서 측정할 것

| 측정 | 기준 (제안) |
|---|---|
| 1차 인식 정확도 | 고양이 사진 50장 · 고양이 아닌 사진 20장으로 오판율 |
| 배경 제거 업체 비교 | 같은 사진 20장 — 털 경계 품질 · 속도 · 장당 비용 |
| 초안 품질 | 모색 13종 정답률 |
| AI 배경 생성 시간 | 20초 안에 끝나는 비율 |
| 전체 시간 | 사진 선택 → `㉝`까지 20초 안팎인지 |
| 결과 공유 | 측정표를 팀에 공유하고 배경 제거 업체 1개 확정 (2주차) |

| ⚠️ 의존 | 내용 |
|---|---|
| B `PhotoUploader`(2주차) → C 밥자리 사진, D 승급 B 증빙 | 늦어지면 바로 알리기. 스파이크가 밀리면 공용 업로드는 C가 넘겨받음 |
| C `LocationPicker`(1주차) → B `㉝` 위치 선택 | |

---

## 12. 완료 체크리스트

| ✔ | 항목 |
|---|---|
| ☐ | 공용 업로드: 형식 · 20MB · 2048px · EXIF 제거 · 비공개 버킷 · 키 응답, 개수 초과 · 실패 처리 |
| ☐ | `sign`: 5분 서명 URL, 어디에도 저장하지 않음 |
| ☐ | `㉜`: JPG · PNG · WebP · HEIC(→ JPG), 20MB 초과 차단, `㉜-4` 선택 초기화 |
| ☐ | `㉜-1`: `<` 숨김, `취소하고 돌아가기`만, `배경 만들기` 문구 없음 |
| ☐ | 배경 20초 초과 → `NULL` + 그라데이션, 등록은 계속 |
| ☐ | `FAILED_RECOGNITION` → `㉜-2`, `FAILED_ERROR` → `㉜-3` (무제한 재시도, 수동 입력 없음) |
| ☐ | `normalizeCutout`: 치우친 사진도 가로 가운데 · 바닥 6% |
| ☐ | `㉝`: 이름 공백만 → 버튼 비활성, 모색 바꿔도 배경 유지, `region_name` = `구+동` |
| ☐ | 응급 제보: 작성자 제외 3km 수호집사, 0명이어도 성공, 커밋 후 발송 |
| ☐ | `POST /cats` 동시 두 번 → 하나만 성공, 같은 사진 재등록 → 레어 0% |
| ☐ | 현장인증 · 해시 · 이미지 URL은 서버가 분석 작업에서 복사 |
| ☐ | `Card v2` 모든 변형이 `㊺`와 C의 `④`에서 똑같이 보임 |
| ☐ | §5.7 표대로 정지 · 숨김 · 삭제 · 탈퇴 작성자 처리, `publicFilter`를 C가 사용 |
| ☐ | `CareToggle` 추가 스낵바, 해제는 확인 없이, 연타 무시, 실패 되돌리기, 비로그인 → `⓪` |
| ☐ | `⑤-4` 운영자 숨김은 작성자만, `⑤-2` 삭제 시 알림 없이 모든 곳에서 즉시 제외 |
| ☐ | 상세 SEO: 비로그인 `fetch` · `no-store` · 공유 이미지 합성 · 원본 사진 미사용 · 동 단위 |
| ☐ | 안부 탭 항상 `최신순` 시작, 숨김 타일, 빈 상태 |
| ☐ | `/cats/cared`를 `/cats/:catId`보다 먼저 등록 |
| ☐ | Cron ④: 파일 먼저 → DB 나중, 사용된 행은 건드리지 않음 |

---

## 13. 자주 하는 실수

| ⚠️ 실수 | 올바른 방법 |
|---|---|
| `POST /cats` 본문으로 `isFieldVerified`를 받음 | 서버가 `cat_analyses` 값을 복사 |
| 분석 작업 사용을 `SELECT` 후 `UPDATE` | `UPDATE ... WHERE used_at IS NULL` 0행이면 409 |
| 응급 제보 알림을 트랜잭션 안에서 보냄 | `afterCommit` |
| 배경 생성 실패 시 전체 실패 처리 | 배경만 `NULL`, 나머지는 `SUCCEEDED` |
| 누끼를 정렬 없이 저장 | `normalizeCutout` 거친 결과만 저장 |
| 원본 사진을 공개 버킷에 저장 | 원본은 비공개 |
| 서명 URL을 DB에 저장 | DB엔 S3 키, 응답할 때마다 서명 |
| Cron에서 DB 행 먼저 삭제 | 파일 먼저 |
| Mac `node_modules`를 Docker에 복사 (`sharp` 오류) | Linux 빌드에서 설치 |
| `Math.random()`으로 레어 추첨 | `crypto.randomInt` |
| 이름 검사를 `.max(12)`로 | `countGraphemes` |
| 프론트가 `attribute`를 보내고 그대로 저장 | 서버가 `coat_code`로 계산 |
| 공개 조건을 화면마다 따로 작성 | `publicFilter` 하나 |
| SEO 서버 렌더링에서 사용자 쿠키를 넘김 | 서버에서는 **비로그인**으로 호출 |
| 공유 이미지에 원본 사진 사용 | 누끼 + AI 배경 합성만 |

---

## 14. 팀 확인이 필요한 제안 모음 💡 · 🧪

| # | 내용 | 관련 |
|---|---|---|
| 1 | 폴링 1.5초 · `stage` 필드 · 전체 60초 상한 · 1인 1작업 · 취소 동작 | §6.3 |
| 2 | 🧪 배경 제거 업체 1곳 선택 (Bria · Photoroom · Pixelcut · Ideogram) | §6.4 |
| 3 | 외부 업체 사진 처리 위탁을 개인정보 처리방침에 기재 (법률 검토) | §6.4 |
| 4 | `@imgly` AGPL 라이선스 — 쓰려면 상용 라이선스 필요 여부 법률 검토 | §6.4 |
| 5 | 모색 표를 `packages/shared` 상수로 | §6.6 |
| 6 | 운영자 숨김 카드 수정 허용 | §6.9 |
| 7 | `motion` 도입 여부 | §6.8 |
| 8 | 이미 챙기는 고양이에 또 추가하면 성공 처리 | §6.12 |
| 9 | 내 고양이도 안부 챙기기 허용 (Figma `⑤-B` 근거) | §6.12 |
| 10 | 안부 탭 20개씩 무한 스크롤 | §6.15 |
