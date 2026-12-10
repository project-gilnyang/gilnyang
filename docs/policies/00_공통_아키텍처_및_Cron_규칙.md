# 00. 길냥 공통 — 처음 읽는 문서

> **5명 모두가 가장 먼저 읽는 문서예요.** 서비스 전체 그림, 역할 분담(A~E), 모두가 지키는 규칙, 담당끼리 주고받는 함수, Cron, 7주 일정, 배포 · 기술 스택 요약을 담았어요.
> 
> 
> 각자의 기능은 **자기 담당 문서(01~05)만 읽어도** 개발할 수 있게 되어 있어요. 이 문서는 "전체가 어떻게 맞물리는지"를 보는 용도예요.
> 
> 기준: Figma `uvfHVVj1tv1O3BlU710dKI` · 09 ERD · R&R 분배표(2026.12.04) · 최종 정리 2026.12.04
> 

---

## 0. 문서 지도

| 문서 | 누가 읽나 | 내용 |
| --- | --- | --- |
| **00 공통 (이 문서)** | 전원, 가장 먼저 | 전체 그림 · 공통 규칙 · 담당 간 약속 · 7주 일정 |
| 01 A | A | 백엔드 공통 기반 · 인증 · 회원 · 알림 · 어드민 `A1` · `A3` · `A5` · Cron ③ |
| 02 B | B | 도감 등록 · AI · `Card v2` · 고양이 상세 · 안부 탭 · 공용 업로드 · Cron ④ |
| 03 C | C | 홈 지도 · 비밀 밥자리 · 위치 선택 · 활동 동네 · 어드민 `A6` |
| 04 D | D | 급식 SOS · 돌봄 일지 · 수호집사 승급 · Cron ①② |
| 05 E | E | 인프라 · CI · 공통 UI · 공지 · 초대 코드 · 어드민 셸 · `A2` · `A4` · `A7` |
| 06 API | 전원 (찾아볼 때) | API 78개 한 장 목록 |
| 07 프론트 스택 | 전원 (프론트 작업 전) | 라이브러리 · 사용 규칙 · 결정 기록 |
| 08 배포 | 전원 (배포 전) | AWS · Cloudflare · 이미지 저장 · 보안 · CI · 계정 · 키 |
| 09 ERD | 전원 (DB 작업 전) | 테이블 21개 · 관계도 · PostgreSQL DDL 초안 · 정합성 규칙 |

| 표시 | 뜻 |
| --- | --- |
| ✅ **확정** | 결정된 정책 |
| 💡 **제안 — 팀 확인 필요** | 빠진 부분을 채운 제안. §12에 전부 모음 |
| ⚠️ | 자주 틀리는 곳 |

---

## 1. 길냥은 어떤 서비스?

> 동네 길고양이를 **포켓몬 카드처럼 도감에 기록**하고, 고양이 밥을 챙기는 **수호집사**들이 서로 **급식을 부탁 · 대신**해 주는 모바일 웹 서비스예요.
> 

```mermaid
flowchart LR
    G["👀 비로그인<br/>지도 · 고양이 구경"] -- "소셜 로그인" --> B["🐱 집사<br/>도감 등록 · 안부 챙기기"]
    B -- "승급 (초대 코드 / 서류 심사)" --> GB["🌿 수호집사<br/>비밀 밥자리 · 돌봄 일지 · 급식 SOS"]
    ADM["🛠️ 운영자<br/>어드민 웹"] -. "심사 · 정지 · 숨김 · 공지 · 점검" .-> GB
```

| 사용자 | 할 수 있는 것 |
| --- | --- |
| 👀 비로그인 | 홈 지도에서 고양이 보기, 고양이 상세, 약관 |
| 🐱 집사 (`BUTLER`) | + 도감 등록(사진 → AI 카드), 안부 챙기기, 안부 탭, 마이페이지, 수호집사 승급 신청 |
| 🌿 수호집사 (`GUARDIAN_BUTLER`) | + 활동 동네 1~2곳, 비밀 밥자리, 돌봄 일지, 급식 SOS 요청 · 수락, 초대 코드 3개 |
| 🛠️ 운영자 (`admins`) | 별도 어드민 웹: 승급 심사, 사용자 정지, 콘텐츠 숨김, 공지, 서비스 점검, 운영자 초대 코드 |

| 화면 크기 |  |
| --- | --- |
| 사용자 앱 | 모바일 웹 430 × 932 (PC에서도 430px 가운데), 다크 모드 없음 |
| 어드민 | 데스크톱 1440 × 900 (최소 1280px) |

---

## 2. 5명 역할 분담 (✅ 2026.12.04 R&R 반영)

> 프론트 · 백엔드로 나누지 않고 **한 사람이 한 영역을 FE + BE + DB + Cron까지** 맡아요.
> 
> 
> 분배 원칙: ① 1~2일차엔 모두가 기다리는 것(모노레포 · 우회 로그인 · 가드 스텁)만 A가 먼저 ② 초반 일(인프라 · 공통 UI · 인증)이 한 사람에게 몰리지 않게 A · E로 나눔 ③ **같은 데이터 · 규칙을 쓰는 일은 한 사람**(3km · 지도 → C, 급식 기록 · SOS · 자정 → D, `users` 역할 · 정지 → A) ④ 다른 담당 테이블은 주인 함수로만 수정, 시그니처는 1주차 스텁.
> 

| 담당 | 영역 | 주인 테이블 | Cron | 사용자 API | 어드민 API | 합계 | 업무 곡선 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **A** | 백엔드 공통 기반 · 인증 · 회원 · 알림 · 어드민 `A1` · `A3` · `A5` | `users`, `withdrawn_rejoin_blocks`, `notifications`, `web_push_subscriptions`, `admins`, `maintenance_settings` | ③ | 13 | 9 | **22** | 1~2주차 기반 · 인증 → 5주차 이후 어드민 · 탈퇴 |
| **B** | 도감 · AI · `Card v2` · 고양이 상세 · 안부 탭 · 공용 업로드 | `cat_analyses`, `cats`, `cat_cares` | ④ | 11 | 0 | **11** | 1주차 AI 스파이크, 전 기간 고르게 (**위험도 최고**) |
| **C** | 홈 지도 · 비밀 밥자리 · 위치 · 활동 동네 · 어드민 `A6` | `feeding_spots`, `feeding_spot_images`, `user_neighborhoods` | — | 10 | 4 | **14** | 1주차 지도 컴포넌트 → 지도 · 밥자리 → 활동 동네 · `A6` |
| **D** | 급식 SOS · 돌봄 일지 · 수호집사 승급 | `feeding_sos`, `care_logs`, `care_memos`, `guardian_applications`, `guardian_application_images`, `guardian_application_neighborhoods` | ①② | 15 | 0 | **15** | 1~2주차 돌봄 일지 → SOS → 승급 |
| **E** | 인프라 · CI · 공통 UI · 공지 · 초대 코드 · 어드민 셸 · `A2` · `A4` · `A7` | `notices`, `notice_reads`, `invite_codes` | — | 4 | 12 | **16** | 1~2주차 인프라 · 공통 UI → 3주차 어드민 셸 → 공지 · 초대 코드 · `A2` |
| **합계** |  | 21개 | 4개 | **53** | **25** | **78** |  |

```mermaid
flowchart TB
    A["A<br/>공통 기반 · 인증 · 알림"]
    B["B<br/>도감 · AI · 업로드"]
    C["C<br/>지도 · 밥자리 · 위치"]
    D["D<br/>SOS · 일지 · 승급"]
    E["E<br/>인프라 · 공통 UI · 어드민 셸"]

    A ==> B
    A ==> C
    A ==> D
    A ==> E
    E ==> A
    E ==> B
    E ==> C
    E ==> D
    B -- "Card v2 · CareToggle · publicFilter<br/>PhotoUploader · sign" --> C
    B -- "PhotoUploader" --> D
    C -- "LocationPicker · findGuardianIdsWithin" --> B
    C <-- "canView · changeFeedCount ↔ getSpotSosView · closeActiveBySpot · removeTodayBySpot" --> D
    D -- "approve · reject" --> E
    E -- "consume" --> D
```

> 굵은 화살표(`==>`) = 모두가 쓰는 기반. **A의 가드 · 우회 로그인 · 알림**과 **E의 공통 UI · 패키지 · 인프라**가 1주차에 늦으면 전원이 늦어져요.
> 

| 이전 구조(Part 1~5, 12.02)와 대응 | 지금 |
| --- | --- |
| Part 1 회원 · 인증 · 알림 · 공통 기반 | A(인증 · 회원 · 알림 · 가드) + E(공통 UI · 공지 · 초대 코드) + B(공용 업로드) + C(활동 동네) |
| Part 2 지도 · 상세 · 안부 · 승급 | C(지도 · 동네 검색) + B(상세 · 안부) + D(승급) + E(`A2` 화면) |
| Part 3 도감 · AI | B |
| Part 4 밥자리 · 돌봄 일지 | C(밥자리) + D(돌봄 일지) |
| Part 5 SOS · 어드민 셸 · `A3` · `A6` | D(SOS · Cron ①②) + E(어드민 셸) + A(`A1` · `A3`) + C(`A6`) |

---

## 3. 공통 용어 사전

| 용어 | 뜻 |
| --- | --- |
| 도감 · 냥이 카드 | 사용자가 등록한 고양이 한 마리 (`cats`) |
| `Card v2` | 358×500 포켓몬 카드 모양 컴포넌트 (B) |
| 누끼 | 고양이만 남기고 배경을 투명하게 만든 이미지 |
| 모색 · 속성 | 털 무늬 13종 · 카드 색 테마 4종(햇살 · 풀숲 · 물가 · 달빛) |
| 레어 카드 | 2%(현장 촬영 4%) 확률로 나오는 금박 카드 |
| 안부 챙기기 | 고양이를 내 목록에 추가(`♡`). 5명 이상이면 `🔥 동네 인기냥` |
| 활동 동네 | 수호집사가 고른 동네 1~2곳. 동네 **중심**에서 반경 **3km**가 활동 범위. 바꾸면 14일 동안 못 바꿈 |
| 비밀 밥자리 | 수호집사가 밥 주는 장소. 3km 안 수호집사만 봄 |
| 급식 기록 | 하루 · 밥자리당 1개. 작성자 직접(`OWNER`) 또는 SOS 이웃(`SOS_NEIGHBOR`) |
| 급식 SOS | 작성자가 못 갈 때 이웃에게 밥을 부탁. 밥자리당 진행 중 1개 |
| 승급 A / B | 초대 코드로 즉시(A) / 사진 · 소개로 운영자 심사(B) — 담당자 A · B와 헷갈리지 않게 "승급 A"처럼 항상 붙여 써요 |
| 초대 코드 | `GN-XXXX-XXXX`. 수호집사는 평생 3개, 운영자는 제한 없이 |
| 정지 | 운영자 조치. 그 사람의 글이 모두 숨겨짐(`정지로 숨김`) |
| 운영자 숨김 | 운영자가 글 하나를 숨김. 작성자 본인만 볼 수 있음 |
| 소프트 삭제 | 행을 지우지 않고 `deleted_at`에 시각 기록 |
| 가드 | API 요청 통과 여부를 검사하는 NestJS 코드 |
| 서명 URL | 몇 분만 유효한 비공개 이미지 주소 |
| 스텁 | 이름 · 인자 · 반환 타입만 있고 내용은 비어 있는 함수. 다른 사람이 먼저 호출 코드를 쓸 수 있게 1주차에 내요 |
| 우회 로그인 | 소셜 로그인 완성 전에도 원하는 역할로 API를 부를 수 있는 개발 전용 기능 (운영에선 없음) |
| `afterCommit` | 트랜잭션이 커밋된 뒤에만 실행할 일(알림 등)을 등록하는 도우미 (A) |

---

## 4. 공통 화면 규칙 (✅ 확정 — Figma · 당근 SEED 기준, 컴포넌트는 E)

### 4.1 색 · 글자

| 용도 | 값 |
| --- | --- |
| 주 색 | `#FF6600` (18px 미만 주황 글자는 `#E14D00` Bold) |
| 본문 글자 | `#1A1C20` |
| 보조 설명 · 캡션 | `#555D6D` |
| placeholder · 비활성 · 장식만 | `#868B94` |
| 비활성 배경 / 글자 | `#F3F4F5` / `#B0B3BA` |
| 위험 · 삭제 | `#FA342C` |
| 긍정 | `#079171` |
| 중립 진한 색 | `#2A3038` |
| 호박색 칩 글자 | `#6F5210` |
| 선택 칩 | 배경 `#FFF2EC` / 글자 `#E14D00` |
| 선 | `#DCDEE3` |
| 최소 글자 크기 | **12px** (카드 아트 · 로고 · 지도 미리보기 제외) |
| 글꼴 | Noto Sans KR |
| 새 색 추가 | ❌ 금지 (위 토큰만) |

### 4.2 공통 UI 요소

| 요소 | 규칙 |
| --- | --- |
| 하단 버튼 | 화면에 **고정하지 않고** 본문 끝에 이어서 |
| 하단 탭바 | 흰색 55% + `blur(24px)`. 안 읽은 알림 있으면 `MY` 아이콘에 4px 빨간 점 |
| 모달 | 폭 382px · 모서리 20 · 제목 Bold 18 · 설명 15 `#555D6D` · 버튼 높이 52. 딤/Esc = 취소(제출 중 제외). **모달 위에 모달 금지**. `word-break: keep-all` |
| 모달 확인 버튼 색 | 일반 `#2A3038` / 진행 · 만들기 `#FF6600` / 되돌릴 수 없는 삭제 · 탈퇴 `#FA342C` |
| 스낵바 | `#2A3038` 하나. 성공일 때만 왼쪽 체크 아이콘. 닉네임 · 되돌리기 버튼 없음 |
| 필수 표시 | 라벨에 `(필수)` / `(필수 · 10자 이상)`. 필수가 비면 버튼 비활성, **이유 문구는 안 보여 줌** |
| 글자 수 상한 | 넘으면 입력 차단 + 오른쪽 카운터 `(N/최대)`만. 한글 조합 중 안 자름. **이모지 1자** |
| 아이콘 | 기능(탭 · 뒤로 · 닫기 · 추가 · 더보기) = Heroicons / 장식 · 상태 = 이모지(라벨 맨 앞 1개 + 공백) |
| 실사 고양이 사진 | `④` 카드 · `⑤` 상세 · `㉝` 상단 · `㉓` 안부 탭 큰 타일에만. 지도 핀 · 썸네일 · 빈 상태는 `🐱` |
| 위치 고르기 핀 | `㊿-1~3` 모두 `📍` |

### 4.3 공통 상태 화면

| 상황 | 화면 | 만드는 사람 |
| --- | --- | --- |
| 목록 로딩 | 스켈레톤 `㊻` | E |
| 제출 중 | 버튼 `~ 중…` + 스피너 + 연타 방지 `㊼` | E |
| 불러오기 실패 (오프라인 포함) | `😿 불러오지 못했어요` + `다시 시도` `㊽` | E |
| 제출 실패 | 입력 유지 + 스낵바 `㊾` | E |
| 이미지 실패 | 오류 없이 `#F3F4F5` + `🐱` (`SafeImage`) | E |
| 없음 · 삭제 · 만료 · 권한 밖 | `㉟ 찾을 수 없는 페이지` (있는지 없는지 숨김) | E |
| 점검 중 · 정지 계정 | `㊽-1` · `㊽-2` | A |
| 위치 권한 거부 | `㊿` 시트 | C |

### 4.4 뒤로가기 · 새로고침 · 임시저장

| 상황 | 규칙 |
| --- | --- |
| 임시저장 | **없음.** 작성 중 `✕`/`←`로 나가도 확인 모달 없이 나가고 입력은 사라짐 |
| 뒤로가기 | 웹 기본 동작. 모달 · 시트용 히스토리를 따로 쌓지 않음 |
| 새로고침 | 보던 페이지 그대로. 지도 위치 · 선택 날짜 · 스크롤 · 정렬은 기본값으로 |
| 여러 단계 흐름 중간에서 새로고침 | 그 흐름의 **첫 화면**으로 (위저드 · 승급 → 1단계, `㉝` → `㉜`) |

---

## 5. 공통 백엔드 규칙 (✅ 확정)

### 5.1 가드 (A가 모두 만듦)

| 가드 | 검사 | 실패 |
| --- | --- | --- |
| `maintenanceGuard` | 점검 중? | `503 { code: 'MAINTENANCE', startAt, endAt, message }` |
| `authGuard` | 로그인? **DB에서 사용자 조회** | `401` |
| `optionalAuth` | 로그인했으면 식별, 아니어도 통과 | — |
| `suspendedUserGuard` | 정지? | `403 { code: 'USER_SUSPENDED' }` |
| `guardianGuard` | 수호집사? | `403` |
| `adminAuthGuard` | 운영자 로그인? | `401` |
- ⚠️ **토큰에는 사용자 ID만.** `role` · `status`는 `authGuard`가 DB에서 읽은 값을 써요 → 승급 · 정지 · 해제가 **다음 요청부터 바로** 반영돼요.
- 점검 가드 예외: `GET /api/v1/maintenance`, 어드민 API 전체.

### 5.2 오류 응답 → 화면

| HTTP | 처리 위치 | 화면 |
| --- | --- | --- |
| `503` | 전역 인터셉터 (A) | `㊽-1` (시간 상자는 시작 · 종료 둘 다 있을 때만) |
| `403 USER_SUSPENDED` | 전역 인터셉터 (A) | `㊽-2` |
| `401` | 전역 인터셉터 (A) | refresh 1회 → 실패하면 `①` (어드민은 `A1`) |
| `404` | 각 화면 | `㉟` (예외: 내 삭제 밥자리 `㉞`, SOS 밥자리 삭제 마감 `㊱`, 운영자 조치 마감 `㊱-1`) |
| `409` | 각 화면 | 동시에 바뀜 → 새로고침 + 스낵바 |
| `400` | 각 화면 | 서버 문구 스낵바 |

### 5.3 한국 시간

- 서버는 UTC로 두고 **코드에서 항상 `Asia/Seoul`**. "오늘", "자정", "14일", 급식 `HH:MM`, 달력 모두 서버 KST 기준.
- 날짜 컬럼(`care_date`, `memo_date`, `target_date`)은 `DATE`(KST).
- 달력은 모두 **월요일 시작**. dayjs 설정은 E의 `packages/shared`.
- ⚠️ `new Date().toISOString().slice(0,10)`은 UTC 날짜라 한국 오전 9시 전에는 어제가 나와요.

### 5.4 글자 수

- **이모지 1개 = 1자.** zod `.max()` · `class-validator` `MaxLength`는 이모지를 2자 이상으로 세므로 쓰지 않아요.
- 프론트 · 백엔드 모두 E의 `packages/shared` **`countGraphemes`** 를 써요. 백엔드 데코레이터 `@GraphemeLength`는 A가 제공.

| 필드 | 범위 | 담당 |
| --- | --- | --- |
| 닉네임 | 2~10 | A |
| 점검 문구 | 0~100 | A |
| 고양이 이름 | 1~12 | B |
| 한 줄 안부 | 0~100 | B |
| 밥자리 별칭 | 1~20 | C |
| 밥자리 소개 메모 | 0~200 | C |
| 돌봄 메모 | 0~200 (0 = 삭제) | D |
| SOS 메모 | 10~200 | D |
| 승급 B 소개 | 20~200 | D |
| 공지 제목 / 본문 | 1~40 / 1~2000 | E |
| 운영자 초대 코드 메모 | 0~30 | E |

### 5.5 이미지 업로드 · 저장

| 단계 | 규칙 |
| --- | --- |
| 형식 | JPG · PNG · WebP · HEIC (HEIC는 JPG로 변환) |
| 용량 | **원본** 20MB 초과 차단 |
| 리사이즈 | 업로드 전 긴 변 약 2048px |
| 위치 정보 | EXIF 제거 (프론트 재인코딩 + 서버 `sharp`) |
| 공용 업로드 | **B** `POST /uploads/images` + `PhotoUploader` (프로필 1(A) · 승급 B 증빙 5(D) · 밥자리 3(C)). 도감 `㉜`은 B의 `POST /cat-analyses` |

| 저장 | 대상 | 응답 |
| --- | --- | --- |
| **공개 버킷** (`img.gilnyang.kr`, Cloudflare 캐시) | 고양이 누끼 · AI 배경 | 고정 주소 |
| **비공개 버킷** | 원본 사진 · 밥자리 사진 · 승급 B 증빙 · 프로필 사진 | DB엔 **S3 키** → 권한 확인 후 **5분 서명 URL**(B의 `ImageUrlService.sign`) |

> 버킷 · IAM 역할 · `img.gilnyang.kr` 연결은 E, 업로드 · 저장 · 서명 코드는 B예요.
> 

### 5.6 삭제 방식

| 방식 | 테이블 | 이유 |
| --- | --- | --- |
| 소프트 삭제 (`deleted_at`) | `cats`, `feeding_spots`, `feeding_spot_images`, `notices` | 도감 번호 재사용 금지, 지난 일지 보기, SOS가 밥자리를 가리킴, 공지 링크 `㉟` |
| 익명화 (`WITHDRAWN` + 개인정보 `NULL`) | `users` | 카드의 `탈퇴한 사용자` 표시 유지 |
| 물리 삭제 | `cat_cares`, `care_logs`, `care_memos`, `notifications`, `web_push_subscriptions`, `notice_reads`, `withdrawn_rejoin_blocks`, 만료된 `cat_analyses` | 반복 토글 · 개인 데이터 파기 |

---

## 6. 담당 간 약속

### 6.1 남의 테이블은 직접 바꾸지 않아요

```mermaid
flowchart LR
    A["D 코드 (급식 기록)"] -- "❌ UPDATE feeding_spots SET total_feed_count" --> DB[("feeding_spots")]
    A -- "✅ SpotService.changeFeedCount(tx, spotId, +1)" --> S["C SpotService"]
    S --> DB
```

- 다른 담당 테이블은 `INSERT` · `UPDATE` · `DELETE`하지 않고 **주인 함수를 호출**해요.
- 내 트랜잭션(`tx`)을 넘겨 **한 트랜잭션 안에서** 처리해요.
- 읽기(`SELECT`)는 직접 해도 돼요. 단, **"이 사람이 볼 수 있나" 같은 정책 판단은 함수로만**(`canView`, `publicFilter`, `getSpotSosView`).
- 함수 시그니처는 **1주차에 스텁으로 먼저** 배포해요.

### 6.2 담당 간 함수 표 (✅ 2026.12.04)

| 주인 | 함수 | 하는 일 | 알림 (어디서 보내나) | 부르는 곳 |
| --- | --- | --- | --- | --- |
| A | `afterCommit(tx, fn)` | 커밋 후 실행 등록 | — | 전원 |
| A | `NotificationService.notify(...)` | 알림함 저장 (+ 웹 푸시) | — | 전원 |
| A | `NotificationService.sendNoticePush(...)` | 공지 웹 푸시만 | — | E `A4` |
| A | `UserService.promote(tx, userId, type)` | 수호집사로 · `promoted_at` · `promotion_type` | 없음 | D 승급 A · D `approve` |
| A | `UserService.nextCatalogNo(tx, userId)` | 도감 번호 원자 +1 | 없음 | B |
| A | `UserService.incrementInviteIssued(tx, userId)` | 초대 코드 평생 발급 수 +1 (`CHECK 0..3`) | 없음 | E 초대 코드 발급 |
| A | `UserService.suspend` / `unsuspend(tx, userId)` | 정지 · 해제 | 없음 | A `A3` |
| B | `CatService.publicFilter()` | 남에게 보여도 되는 카드 조건 | — | C 지도 핀 |
| B | `CatService.setHidden(tx, catId, hidden, adminId)` | 냥이 카드 운영자 숨김 | 없음 (작성자 알림은 C `A6`) | C `A6` |
| B | `CareService.removeAllByUser(tx, userId)` | 탈퇴자의 안부 챙기기 삭제 + 카드별 수 -1 | 없음 | A 탈퇴 |
| B | `ImageUrlService.sign(key)` | 비공개 이미지 5분 서명 URL | — | A · C · D · E |
| C | `SpotService.canView(user, spot)` | 밥자리 열람 가능? (3km · 숨김 · 삭제 · 작성자 `ACTIVE`, 작성자 예외) | 없음 | D SOS |
| C | `SpotService.findVisibleNear(user, bounds)` | 지도용 밥자리 목록 | 없음 | `GET /feeding-spots/nearby` |
| C | `SpotService.setHidden(tx, spotId, hidden, adminId)` | 밥자리 운영자 숨김 | 없음 | C `A6` |
| C | `SpotService.softDeleteAllByAuthor(tx, userId)` | 탈퇴자 밥자리 모두 삭제 (+ D 함수로 SOS 마감 · 오늘 기록 정리) | 없음 (SOS 알림은 D 함수) | A 탈퇴 |
| C | `SpotService.changeFeedCount(tx, spotId, ±1)` | 누적 급식 수 (0 미만 방지) | 없음 | D 급식 기록 · SOS 완료 · 완료 취소 |
| C | `NeighborhoodService.setInitial(tx, userId, regions)` | 동네 1~2곳 + 14일 제한 | 없음 | D 승급 A · D `approve` |
| C | `NeighborhoodService.findGuardianIdsWithin(lat, lng, km = 3, { excludeUserId })` | 반경 안 `ACTIVE` 수호집사 ID (PostGIS) | 없음 | B 응급 제보, D SOS |
| D | `SosService.closeActiveBySpot(tx, spotId, reason)` | 그 밥자리 활성 SOS 마감 | **함수 안**: 수락자 `SOS_CLOSED` | C 삭제 · 탈퇴 처리, C `A6` |
| D | `SosService.closeActiveByRequester(tx, userId, reason)` | 그 사람이 요청한 활성 SOS 모두 마감 | **함수 안**: 수락자 `SOS_CLOSED` | A `A3` 정지 |
| D | `SosService.reopenByAcceptor(tx, userId)` | 그 사람이 수락한 SOS를 `OPEN`으로 | **함수 안**: 요청자 `SOS_REOPENED` | A 탈퇴 · `A3` 정지 |
| D | `SosService.getSpotSosView(viewer, spotId)` | 밥자리 화면용 SOS 정보 `view` (읽기 전용) | 없음 | C 밥자리 상세 |
| D | `CareLogService.removeTodayBySpot(tx, spotId)` | 그 밥자리 오늘 급식 기록 · 메모 삭제, `{ removedLog }` 반환 | 없음 | C 밥자리 삭제 · 탈퇴 처리 |
| D | `GuardianApplicationService.approve` / `reject(tx, id, adminId)` | 승급 B 심사 처리 (승인 시 C `setInitial` + A `promote`) | **함수 안**: 신청자 `PROMOTION_RESULT` | E `A2` |
| E | `InviteCodeService.consume(tx, code, userId)` | 코드 원자 사용 | **함수 안**: 발급자 `INVITE_USED` (수호집사 코드만) | D 승급 A |
| E | `NoticeService.removeReadsByUser(tx, userId)` | 탈퇴자의 공지 읽음 기록 삭제 | 없음 | A 탈퇴 |

| 함수 밖에서 각 API가 직접 보내는 알림 | 보내는 담당 |
| --- | --- |
| `EMERGENCY_CAT` | B 도감 발급 |
| `CONTENT_HIDDEN` · `CONTENT_UNHIDDEN` | C `A6` |
| `SOS_ACCEPTED` · `SOS_COMPLETED` · `SOS_CORRECTED` · `SOS_TIME_PASSED` · `SOS_EXPIRED` · (마감 API의) `SOS_CLOSED` · (포기 API의) `SOS_REOPENED` | D |

> ⚠️ **알림은 정해진 한 곳에서, 커밋 후 1번만.** 호출하는 쪽이 같은 알림을 또 보내면 중복이에요.
> 

### 6.3 공통 작업 주인 (한 사람만 만들고 나머지는 가져다 씀)

| 작업 | 주인 | 쓰는 곳 | 언제 |
| --- | --- | --- | --- |
| 저장소 · 모노레포 뼈대 · 개발용 우회 로그인 · 시드 | A | 전원 | **1주차 1~2일차** |
| 가드 · 전역 오류 처리 · axios 인스턴스 · 401 갱신 대기열 · orval 설정 · `afterCommit` | A | 전원 | 1주차 |
| Prisma 스키마 병합 · 마이그레이션 (`schema.prisma` 1개, 각자 모델은 PR) | A | 전원 (남의 모델 변경은 주인 + A 리뷰) | 1주차 |
| `packages/shared`(KST `dayjs` · `countGraphemes` · 정책 상수 · 오류 코드) · `packages/theme` | E | 전원 | 1주차 |
| 공통 UI (`Modal` · `Snackbar` · `EmptyState` · `ErrorState` · `NotFoundPage` · `SafeImage` · `TermsNotice` · `useCharLimit`) · `AppLayout` · `TabBar` | E | 전원 | 1~2주차 |
| docker compose · PR CI · main 보호 · CODEOWNERS | E | 전원 | 1주차 |
| AWS · 도메인 · Cloudflare · 스켈레톤 배포 | E | 전원 | 2주차 |
| `Card v2` + `CatCardData` (목업) | B | B `㊺`, C `④` | 1주차 |
| 공용 업로드 API + `PhotoUploader` + `sign` | B | A · C · D | 2주차 |
| `KakaoMap` · `StaticMap` · `LocationPicker` | C | B · C | 1주차 |
| `NeighborhoodSearch` + 동네 검색 API | C | C `MY16~22`, D 위저드 · 승급 | 3주차까지 |
| `MonthCalendar` | D | D (`㊴` · `⑫`) | 1주차 |
| 어드민 공통 셸 | E | A · C · E 어드민 | 3주차 |
| `adminAuthGuard` · `A1` 어드민 로그인 | A | 어드민 전체 | **3주차** (그 전엔 어드민 우회 로그인) |
| 서비스 워커 `sw.js` (웹 푸시) / `manifest.ts` | A / E | — | 6주차 |

### 6.4 로그인 후 돌아갈 곳 `returnTo` (A ↔ D)

| 규칙 | 내용 |
| --- | --- |
| 기본 | 로그인 성공하면 **항상 홈** |
| 예외 | **D의 위저드 Step 0 하나만** `returnTo`(앱 내부 경로만)를 넘겨 Step 1로 (A가 처리) |
| 이미 수호집사 | 홈 + `이미 수호집사로 활동 중이에요.` — 판단은 D |

---

## 7. Cron 4종 (✅ 확정)

| 번호 | 주인 | 주기 (KST) | 대상 | 하는 일 |
| --- | --- | --- | --- | --- |
| ① | **D** | 5분마다 | 오늘 `OPEN`/`ACCEPTED` SOS 중 `MORNING`(12시) · `AFTERNOON`(18시)이 지났고 그날 급식 기록이 없고 아직 안 알린 것 | 요청자 · 수락자에게 1회 알림, `time_slot_notified_at` 기록 |
| ② | **D** | 5분마다 | `target_date < 오늘`인 `OPEN`/`ACCEPTED` SOS | `EXPIRED` + 요청자에게 `SOS_EXPIRED` |
| ③ | **A** | 매일 03:00 | 만료된 재가입 차단 해시 | 물리 삭제 |
| ④ | **B** | 매시간 | 1시간 지난 미사용 AI 분석 작업 | 이미지(두 버킷) 먼저 → DB 행 삭제 |

```mermaid
gantt
    title 하루 동안 Cron이 하는 일 (KST)
    dateFormat HH:mm
    axisFormat %H:%M
    todayMarker off
    section Cron ②
    자정 지난 SOS 만료 (5분마다)     :00:00, 10m
    section Cron ③
    탈퇴 차단 해시 삭제              :03:00, 10m
    section Cron ①
    MORNING 시간대 경과 알림          :12:00, 10m
    AFTERNOON 시간대 경과 알림        :18:00, 10m
```

| ⚠️ 실행 규칙 | 이유 |
| --- | --- |
| 모든 `@Cron`에 `timeZone: 'Asia/Seoul'` | 서버 시간대가 UTC |
| `server` 컨테이너는 **딱 1개** | 2개 띄우면 Cron도 2번 → SOS 알림 중복 |
| 자정 경계는 API도 직접 검사 | Cron ②는 5분마다라 00:00~00:05 사이 요청이 들어올 수 있음 |

---

## 8. 배포 요약 (✅ 2026.12.03 — 상세 08 문서, 담당 E)

```mermaid
flowchart LR
    U["사용자 브라우저"] --> CF["Cloudflare<br/>DNS · CDN · HTTPS · WAF"]
    CF --> EC2["AWS EC2 1대<br/>docker compose"]
    EC2 --> PX["proxy (nginx)"]
    PX --> WEB["web (Next.js)"]
    PX --> ADM["admin (Next.js)"]
    WEB -- "rewrites /api/v1" --> SV["server (NestJS)<br/>외부 포트 없음 · 1개"]
    ADM -- "rewrites /api/admin/v1" --> SV
    SV --> RDS[("RDS PostgreSQL<br/>+ PostGIS")]
    SV --> S3P[("S3 비공개")]
    CF -- "img.gilnyang.kr" --> S3O[("S3 공개")]
```

| 항목 | 결정 |
| --- | --- |
| 클라우드 · CDN | AWS + Cloudflare (✅) |
| 서버 | EC2 한 대 + docker compose (✅ 오픈 초기) |
| 같은 출처 | 앱과 API를 Next.js `rewrites`로 같은 주소에 (✅) — CORS 없음, NestJS 외부 비공개 |
| DB | RDS PostgreSQL 15+ (🟡 제안) + **PostGIS 확장** (✅ 2026.12.04, C의 3km 계산) |
| 이미지 | S3 공개 / 비공개 분리 (🟡 제안, §5.5) |
| 어드민 보호 | Cloudflare Access |
| 배포 일정 | **2주차 스켈레톤 배포**(실제 도메인 · HTTPS · 쿠키 · 지도 키 · PostGIS 확인), 7주 뒤 리소스 정리 |

---

## 9. 기술 스택 요약 (✅ 2026.12.03 — 상세 07 문서)

| 영역 | 사용 |
| --- | --- |
| 저장소 | `pnpm` + `turborepo` 모노레포 — `apps/web` · `apps/admin` · `apps/server` · `packages/ui` · `theme` · `api` · `shared` |
| 프론트 | Next.js 16+ (App Router) · TypeScript · **vanilla-extract** · TanStack Query · zustand(화면 상태만, `persist` 금지) · react-hook-form + zod · axios(브라우저) · `fetch`(서버 SEO 페이지) |
| API 계약 | **REST** · NestJS `@nestjs/swagger` → `orval`로 타입 · 훅 · zod 자동 생성 |
| 백엔드 | NestJS · Prisma · PostgreSQL 15+ (PostGIS) · `@nestjs/schedule` · `@nestjs/throttler` · `sharp` · AWS SDK(S3) |
| 테스트 | Jest (`next/jest` · `@nestjs/testing` + `ts-jest`) |
| 인증 | httpOnly 쿠키, access 30분 + refresh 14일(최대 90일, DB 저장 없음), 어드민 8시간 |
| 넣지 않는 것 | GraphQL · MSW · Tailwind · NextAuth · UI 키트 · Redux · moment |

---

## 10. 개발 일정 (7주, ✅ 2026.12.04 R&R)

> 1~2주차는 서로를 풀어 주는 공통 작업, 3~5주차는 본 기능, 6~7주차는 연결 · 폴리싱 · 시연 준비예요. 각 주의 완료 기준을 지키면 다른 사람이 기다리지 않아요.
> 

| 주차 | A. 인증 · 운영 | B. 도감 | C. 지도 · 밥자리 | D. SOS · 일지 · 승급 | E. 인프라 · 공통 UI | 완료 기준 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 1~2일차: 모노레포 · 우회 로그인(사용자 · 어드민) · 가드 스텁. 이후 가드 · 인터셉터 완성, 스키마 병합, 알림 · `afterCommit` 스텁 | 자기 모델, AI 스파이크(인식 · 배경 제거 업체 비교), `Card v2` 목업, `CatService` 스텁 | 자기 모델, `KakaoMap` · `LocationPicker`, `canView` · `findGuardianIdsWithin` · `changeFeedCount` 스텁 | 자기 모델, SOS 상태 머신 설계, `SosService` · `CareLogService` · `GuardianApplicationService` 스텁, `MonthCalendar` | `packages/shared` · theme, 기본 컴포넌트, `AppLayout` · `TabBar`, docker compose, PR CI | 우회 로그인으로 API 호출 가능, 공통 UI import 가능, 스키마 1차 마이그레이션, **모든 함수 시그니처 스텁 배포** |
| 2 | 실제 카카오 · 네이버 로그인, 쿠키 3종, refresh(동시 401), 정지 계정 처리 | 스파이크 결론 · 업체 확정, 공용 업로드 API · `PhotoUploader` · `sign`, `publicFilter`, 분석 API 시작 | 홈 지도 · 고양이 핀, 재검색 · 0마리 시트, `nearby` API, PostGIS 확인 | 돌봄 일지(달력 · 목록 · 급식 기록 · 메모 · 자정 차단), 시드 데이터로 개발 | AWS 세팅, 도메인 · Cloudflare, 스켈레톤 배포, 나머지 공통 컴포넌트 | 배포 도메인에서 로그인 → 홈 지도까지 동작 |
| 3 | 알림함 · `NotificationService` 실구현, 점검 조회, **`A1` 로그인 · `adminAuthGuard`**, 탈퇴 흐름 스텁 연결 | AI 파이프라인 · 폴링 · `normalizeCutout`, 정보 입력 `㉝`, `CareToggle` | 밥자리 등록 · 상세 · 수정 · 삭제, 카드 오버레이 `④`, `NeighborhoodSearch` 배포 | SOS 작성 · 상세 · 수락, `getSpotSosView` | 어드민 셸, 공지 조회 · 공지 탭, 초대 코드 발급 · `InviteCodeService` | 어드민 셸 + 로그인 배포, 다른 담당이 실제 알림 발송 가능 |
| 4 | 내 정보 · 프로필, MY 홈, 알림 설정 | 도감 발급 · 레어 · `㊺`, 카드 수정 | 동네 검색 API, 활동 동네 `MY7`~`MY23` | SOS 포기 · 완료 · 완료 취소 · 마감 | `A4` 공지, `A7` 운영자 초대 코드 | 핵심 흐름 1차 완성: 도감 등록, 밥자리, SOS |
| 5 | `A3` 사용자 정지(SOS 연동), `A5` 점검 | 고양이 상세 · 안부 챙기기 · 안부 탭 | `A6` 콘텐츠 관리, 핀 최적화 | 승급 위저드 · 승급 A · 승급 B, `approve` · `reject` | `A2` 승급 심사 | 어드민 전체 동작, 승급 전체 흐름(신청 → 심사 → 수호집사) |
| 6 | 탈퇴 실제 연결, 웹 푸시 발송(`sw.js`), Cron ③ | 고양이 상세 SEO · 공유 이미지, Cron ④ | 지도 폴리싱(내 위치 · 권한 시트 · 로딩 · 오류) | Cron ①②, 자정 경계 테스트 | SEO 기본값, PWA manifest, 배포 안정화 | 모든 Cron 동작, 체크리스트 1차 통과 |
| 7 | 통합 테스트 · 버그 수정 | 통합 테스트 · AI 비용 점검 | 통합 테스트 · 시연 데이터 | 통합 테스트 · SOS 시나리오 | 시연 환경 고정, 검색 등록, 리소스 정리 일정 확정 | 시연 시나리오 전체 통과, 시연 며칠 전부터 서버 계속 켜 둠 |

### 10.1 순서가 정해진 의존 관계 (하나가 늦으면 바로 알리기)

| 먼저 | 기다리는 쪽 |
| --- | --- |
| A 우회 로그인 · 가드 스텁 (1주차 2일차) | 전원 |
| E 공통 UI · `packages/shared` (1주차) | 전원 프론트 |
| 모든 담당의 함수 시그니처 스텁 (1주차) | 서로 |
| C `LocationPicker` (1주차) | B `㉝` 위치 선택 |
| B `PhotoUploader` (2주차) | C 밥자리 사진, D 승급 B 증빙 |
| B `publicFilter` (2주차) | C 지도 고양이 핀 |
| E 어드민 셸 + A `A1` 로그인 (3주차) | A · C · E 어드민 화면 |
| C `NeighborhoodSearch` (3주차) | D 승급 (5주차) |
| D `getSpotSosView` (3주차) | C 밥자리 상세 버튼 |
| D `approve` · `reject` (5주차) | E `A2` |

### 10.2 리스크와 대응

| 리스크 | 신호 | 대응 |
| --- | --- | --- |
| B의 AI 스파이크가 늦어짐 | 2주차 말까지 업체가 확정되지 않음 | 공용 업로드는 C가 넘겨받고, B는 AI에 집중 |
| E의 1~2주차 과부하 | 1주차 말에 기본 컴포넌트가 나오지 않음 | 덜 급한 컴포넌트는 각자 화면에서 임시로 만들고, 나중에 E가 공통으로 옮김 |
| 네이버 검수 지연 | 6주차까지 승인되지 않음 | 시연은 카카오 로그인 + 등록한 테스트 계정으로 |
| 탈퇴가 마지막에 몰림 | 5주차에도 다른 담당 함수가 스텁 상태 | 3주차에 스텁으로 흐름을 먼저 연결해 두고, 완성되는 대로 바꿈 |
| C 작업량 14개 | 5주차에 지도 폴리싱 시간이 부족 | 활동 동네 API(3)를 D로 넘김 |
| 승급 처리(D)와 심사 화면(E)이 어긋남 | 승인 후 상태가 맞지 않음 | 처리 로직은 D의 `approve` · `reject` 하나로. 4주차에 D · E가 `promote` · `setInitial` 흐름을 같이 점검 |

### 10.3 주소 등록 순서 주의

| 먼저 | 나중 | 담당 |
| --- | --- | --- |
| `GET /cats/cared` | `GET /cats/:catId` | B |
| `GET /feeding-spots/nearby` | `GET /feeding-spots/:spotId` | C |

---

## 11. 아직 정하지 않은 것 (전체)

| 항목 | 정할 사람 | 상세 |
| --- | --- | --- |
| ~~배경 제거 외부 업체 1곳~~ → ✅ Bria로 결정 (2026.12.08) | B | 02 §6.4 |
| 실제 도메인 이름 · 소셜 redirect URI | E · A | 08 §11 |
| DB 위치(RDS vs EC2 컨테이너) · 서버 크기 | 전원 · E · B | 08 §11 |
| 프로필 사진 공개 여부 · 서명 URL 유효 시간 | A · B · C | 08 §11 |
| Cloudflare 요금제 · 오류 추적 도구 · 스테이징 | 전원 (구축 E) | 08 §11 |
| orval 출력 세부 · `sprinkles` · `motion` · `playwright` · 버전 고정 | 전원 (orval A) | 07 §9 |
| CI 검사 목록 · 통합 테스트 범위 · CODEOWNERS 경로 | 전원 (워크플로 작성 E) | 08 §8.2 (제안 정리됨) |
| Git 브랜치 · 커밋 메시지 규칙 | 전원 | 💡 아직 논의 안 됨 |
| **법률 검토**: 위치기반서비스 약관(`MY24`), 탈퇴 14일 식별값 보관 고지(`MY25`), 외부 AI 업체 사진 처리 위탁 고지, `@imgly` AGPL | 운영 (약관 화면 E) | 02 §6.4 · 05 §6.6 |

---

## 12. 팀 확인이 필요한 제안 전체 모음 💡

> 각 담당 문서에서 **정해져 있지 않던 부분**을 채운 제안이에요. 확정이 아니에요. 팀이 보고 ✅ / ❌ 를 정해 주세요.
> 
> 
> (2026.12.04 R&R 개편 때 확정으로 바뀐 것: 커밋 후 알림 도우미 `afterCommit`(A), 지도 핀 최대 300개 + `truncated`(C), 달력 `MonthCalendar` 공유(D 혼자 맡게 되어 해소), 밥자리 상세 응답의 `view` 값(D `getSpotSosView`), PostGIS 사용(C))
> 

### 12.1 여러 담당에 걸친 것 (우선 확인)

| # | 제안 | 관련 담당 | 왜 필요한가 |
| --- | --- | --- | --- |
| X1 | **SOS 생성 알림 종류 `SOS_CREATED` 추가** (알림 12종 → 13종) | A · D | SOS를 만들면 3km 이웃에게 알림을 보내는데 그 `type`이 목록에 없음 |
| X2 | 오류 `code` 공통 목록 `packages/shared/error-codes.ts` | 전원 (틀 E) | 프론트 문구 분기 |
| X3 | 소셜 로그인 GET 콜백 주소 추가 여부 (API 수 조정) | A | 카카오 · 네이버가 브라우저를 되돌려 보낼 주소 |
| X4 | 모색 13종 표를 `packages/shared` 상수로 | B · E | 프론트 · 백엔드 · AI 프롬프트 공용 |
| X5 | CI 검사 목록 · CODEOWNERS 확정 | 전원 (E) | 08 §8.2 |

### 12.2 담당별

| 담당 | # | 제안 |
| --- | --- | --- |
| A | 1 | 닉네임 금칙어 목록 작성 |
| A | 2 | 공지 빨간 점은 가입 이후 공지만 셈 |
| A | 3 | 탈퇴 시 심사 중 신청 · 사용 전 초대 코드 · 프로필 사진 파일 처리 |
| A | 4 | 어드민 로그인 요청 제한 IP당 1분 5회 |
| B | 1 | 폴링 1.5초 · `stage` 필드 · 전체 60초 상한 · 1인 1작업 · 취소 동작 |
| B | 2 | 운영자 숨김 카드도 작성자 수정 허용 |
| B | 3 | `motion` 도입 여부 |
| B | 4 | 이미 챙기는 고양이에 또 추가하면 성공 처리 |
| B | 5 | 내 고양이도 안부 챙기기 허용 (Figma `⑤-B` 근거) |
| B | 6 | 안부 탭 20개씩 무한 스크롤 |
| C | 1 | 핀 300개 넘을 때(`truncated`) 화면 안내 여부 |
| C | 2 | 이웃에게 지도 위치 표시 범위 (Figma `⑨`·`⑩` 확인) |
| C | 3 | `address`를 서버가 카카오 좌표→주소로 채움 |
| C | 4 | 밥자리 수정 시 3km 기준 = 지금의 활동 동네 |
| C | 5 | 동네 검색어 최대 30자 |
| D | 1 | 대상일 전 SOS 수락 허용 |
| D | 2 | **급식 완료는 대상일 당일에만** (지금 규칙대로면 미래 날짜 급식 기록이 생길 수 있음) |
| D | 3 | 자정 오류 코드 `DATE_CHANGED` · 스낵바 문구 |
| D | 4 | 메모 저장 버튼은 내용이 바뀌었을 때만 |
| D | 5 | 승급 A 성공 시 심사 중 신청 처리 · `A2` 표시 |
| E | 1 | 초대 코드 생성 시 헷갈리는 글자(0/O, 1/I/L) 제외 |
| E | 2 | `A2` 목록에 `탈퇴` · `이미 수호집사` 표시 |