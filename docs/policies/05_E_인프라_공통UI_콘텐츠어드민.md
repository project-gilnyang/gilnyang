# E. 인프라 · 공통 UI · 공지 · 초대 코드 · 어드민 셸 · 콘텐츠 어드민(`A2` · `A4` · `A7`)

> **이 문서는 E 담당자가 이 문서 하나만 읽고 개발할 수 있게 쓴 명세서예요.**
> 공통 규칙 중 E에게 필요한 것은 모두 §3에 옮겨 적었어요. 인프라의 세부 설정값은 [08 배포](./08_배포_인프라.md)가 원본이에요.
> 더 깊은 배경: [00 공통](./00_공통_아키텍처_및_Cron_규칙.md) · [06 API](./06_API_엔드포인트_통합명세.md) · [07 프론트 스택](./07_프론트엔드_기술스택.md)
> 기준: R&R 분배표(2026.12.04, A~E) · 최종 정리 2026.12.04

---

## 0. 이 문서 읽는 법

| 표시 | 뜻 |
|---|---|
| ✅ **확정** | 결정된 정책. 그대로 구현해요. |
| 🟡 **제안(기본값)** | 인프라에서 이대로 시작하고, 하면서 바꿀 수 있는 것 (08 문서 기준) |
| 💡 **제안 — 팀 확인 필요** | 빠져 있던 부분을 채운 제안. 구현 전에 팀 확인. §14에 모음. |
| ⚠️ **주의** | 자주 틀리는 곳 |
| `㉟`, `MY14`, `A4` | Figma 화면 이름. 괄호 안 숫자는 Figma 노드 ID(파일 `uvfHVVj1tv1O3BlU710dKI`) |
| A · B · C · D · E | 담당자. A 인증 · 회원 / B 도감 · AI · 업로드 / C 지도 · 밥자리 · 위치 / D SOS · 돌봄 일지 · 승급 / E 인프라 · 공통 UI · 콘텐츠 어드민 |

> 💬 도표는 Mermaid로 그렸어요(GitHub · Notion · VS Code · Obsidian에서 그림으로 보임).

---

## 1. 한눈에 보기

### 1.1 E가 맡는 일

| 구분                              | 내용                                                                                                                                                                                      |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ☁️ **인프라**                      | docker compose(`TZ=UTC`), AWS(EC2 · RDS PostgreSQL + **PostGIS** · S3 공개/비공개 버킷 · IAM 역할 · SSM), Cloudflare(DNS · HTTPS · Access · 정적 점검 페이지), 도메인, **2주차 스켈레톤 배포**, 예산 알림, 7주 뒤 리소스 정리 |
| 🔁 **CI · CD**                  | GitHub Actions PR 검사(Linux · `amd64` 빌드), main 보호 · CODEOWNERS, 배포 워크플로                                                                                                                 |
| 🧱 **공통 프론트 기반 (1주차, 모두가 기다림)** | `packages/shared`(dayjs KST · `countGraphemes` · 정책 상수 · 오류 코드), `packages/theme`(디자인 토큰), `packages/ui`, `AppLayout` · `TabBar`, 공통 컴포넌트, `useCharLimit`                               |
| 🧩 공통 화면                        | `㉟` 찾을 수 없는 페이지, `㊻`~`㊾` 로딩 · 제출 중 · 오류 · 실패 스낵바                                                                                                                                        |
| 🔍 SEO · PWA 기본값                | `noindex` 기본값 · `robots.ts` · `sitemap.ts`(1단계), `app/manifest.ts`                                                                                                                      |
| 📢 공지                           | 사용자 공지 목록 · 상세(`MY9-1` · `MY9-3`, A의 알림함 안 탭), 어드민 `A4`                                                                                                                                 |
| 🔑 초대 코드                        | 수호집사 초대 코드(`MY14` · `MY14-1` · `MY15`), 운영자 초대 코드 `A7`, `InviteCodeService`                                                                                                             |
| 📄 약관                           | `MY24` 이용약관 · `MY25` 개인정보 처리방침, `TermsNotice`                                                                                                                                           |
| 🛠️ 어드민                         | **어드민 공통 셸**(사이드바 · 표 · 페이지네이션 · 빈 목록 · 모달), `A2` 승급 심사 화면, `A4` 공지, `A7` 운영자 초대 코드                                                                                                     |
| ⏰ Cron                          | 없음                                                                                                                                                                                      |

### 1.2 숫자로 보기

| 항목 | 수 |
|---|---|
| 사용자 앱 API | 4개 |
| 어드민 API | 12개 |
| 담당 테이블 | 3개 (`notices`, `notice_reads`, `invite_codes`) |
| 업무 곡선 | 1~2주차 인프라 · 공통 UI → 3주차 어드민 셸 → 공지 · 초대 코드 · `A2` |

### 1.3 다른 담당과의 관계

```mermaid
flowchart LR
    E["E<br/>인프라 · 공통 UI · 공지 · 초대 코드 · 어드민 셸"]
    E -- "공통 UI · shared · theme · CI · 배포" --> A["A"]
    E -- "공통 UI · shared · 버킷 · IAM" --> B["B"]
    E -- "공통 UI · 어드민 셸" --> C["C"]
    E -- "공통 UI · consume" --> D["D"]
    E -- "공지 탭 컴포넌트 · removeReadsByUser" --> A
    A -- "가드 · adminAuthGuard · notify · sendNoticePush ·<br/>incrementInviteIssued" --> E
    D -- "approve · reject" --> E
    B -- "sign" --> E
```

---

## 2. 용어 사전

| 용어 | 뜻 |
|---|---|
| 모노레포 | 사용자 앱 · 어드민 · 서버 · 공용 패키지를 저장소 하나에 둔 구조 (`pnpm` + `turborepo`) |
| `packages/shared` | 브라우저 · Node 둘 다에서 도는 **순수 함수 · 상수**만 두는 공용 패키지 |
| 디자인 토큰 | 색 · 글자 크기 같은 디자인 값을 이름으로 정해 둔 것 (`packages/theme`) |
| 어드민 공통 셸 | 어드민 웹의 틀(사이드바 · 표 · 페이지네이션 · 빈 목록 · 모달). 모든 어드민 화면이 그 안에 들어가요 |
| 스켈레톤 배포 | 기능은 거의 없어도 **실제 도메인 · HTTPS · 쿠키 · DB까지 연결된 상태로 먼저 배포**해 보는 것. 배포 문제를 일찍 찾으려고 해요 |
| CI · CD | PR마다 자동 검사 · main에 합쳐지면 자동 배포 |
| CODEOWNERS | "이 경로를 바꾸면 이 사람이 리뷰"를 GitHub가 자동으로 지정하는 파일 |
| SSM Parameter Store | AWS 비밀 값 보관소. 키 · 비밀번호를 Git에 넣지 않으려고 써요 |
| Cloudflare Access | 정해진 이메일만 통과시키는 문. 어드민 주소 전체를 막아요 |
| PostGIS | PostgreSQL 공간 확장 (C가 3km 계산에 사용) |
| 초대 코드 | `GN-XXXX-XXXX`. 수호집사는 평생 3개, 운영자는 제한 없이. 1회용 |

---

## 3. E가 꼭 알아야 할 공통 규칙

> 이 규칙들을 **공통 컴포넌트 · 패키지로 실제로 만드는 사람이 E**예요. 다른 4명은 E가 만든 것을 가져다 써요.

### 3.1 색 · 글자 (✅ 확정 — Figma · 당근 SEED 기준) → `packages/theme`

| 용도 | 값 |
|---|---|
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
| 글꼴 | Noto Sans KR (`next/font`) |
| 새 색 추가 | ❌ 금지 (위 토큰만) |

### 3.2 공통 UI 규칙 (✅ 확정) → `packages/ui`

| 요소 | 규칙 |
|---|---|
| 사용자 앱 크기 | 모바일 웹 430 × 932. PC에서도 430px 폭 가운데. 다크 모드 없음 |
| 어드민 크기 | 1440 × 900 기준, 최소 1280px (작으면 가로 스크롤). 모바일 대응 없음 |
| 하단 버튼 | 화면에 **고정하지 않고** 본문 끝에 이어서 |
| 하단 탭바 | 흰색 55% + `backdrop-filter: blur(24px)`. 안 읽은 알림이 있으면 `MY` 아이콘에 4px 빨간 점 `#FA342C` (개수는 A의 `unread-count`) |
| 모달 | 폭 382px · 모서리 20 · 제목 Bold 18 · 설명 15 `#555D6D` · 버튼 높이 52. 딤/Esc = 취소(제출 중 제외). **모달 위에 모달 금지**. `word-break: keep-all` |
| 모달 확인 버튼 색 | 일반 `#2A3038` / 진행 · 만들기 `#FF6600` / 되돌릴 수 없는 삭제 · 탈퇴 `#FA342C` |
| 스낵바 | `#2A3038` 하나. 성공일 때만 왼쪽 체크 아이콘. 닉네임 · 되돌리기 버튼 없음 |
| 필수 표시 | 라벨에 `(필수)` / `(필수 · 10자 이상)`. 필수가 비면 버튼 비활성, **이유 문구는 안 보여 줌** |
| 글자 수 상한 | 넘으면 입력 차단 + 오른쪽 카운터 `(N/최대)`만. 한글 조합 중 안 자름(`compositionend`). 이모지 1자. 브라우저 `maxLength` 안 씀 |
| 아이콘 | 기능(탭 · 뒤로 · 닫기 · 추가 · 더보기) = Heroicons / 장식 · 상태 = 이모지(라벨 맨 앞 1개 + 공백) |
| 이미지 실패 | 오류 없이 `#F3F4F5` + `🐱` (`SafeImage`) |
| 임시저장 | **없음.** 작성 중 나가도 확인 모달 없이 나가고 입력은 사라짐 |
| 뒤로가기 | 웹 기본 동작. 모달 · 시트용 히스토리를 따로 쌓지 않음 |
| 새로고침 | 보던 페이지 그대로. 여러 단계 흐름 중간이면 그 흐름의 첫 화면으로 |

### 3.3 공통 상태 화면 → E가 컴포넌트로 제공

| 상황 | 화면 | 컴포넌트 |
|---|---|---|
| 목록 로딩 | 스켈레톤 `㊻` | `Skeleton` (각 화면이 모양 조합) |
| 제출 중 | 버튼 `~ 중…` + 스피너 + 연타 방지 `㊼` | `Button`의 `loading` 상태 |
| 불러오기 실패 (오프라인 포함) | `😿 불러오지 못했어요` + `다시 시도` `㊽` | `ErrorState` |
| 제출 실패 | 입력 유지 + 스낵바 `㊾` | `Snackbar` |
| 없음 · 삭제 · 만료 · 권한 밖 | `㉟ 찾을 수 없는 페이지` (있는지 없는지 숨김) | `NotFoundPage` |
| 빈 목록 | 화면별 문구 | `EmptyState` |

> 점검 중 `㊽-1` · 정지 `㊽-2`는 A, 위치 권한 시트 `㊿`는 C가 만들어요.

### 3.4 공용 패키지 규칙

| 패키지 | 들어가는 것 | 규칙 |
|---|---|---|
| `packages/shared` | `countGraphemes`, dayjs KST 설정(`utc` · `timezone` · `isoWeek` · `ko`, 기본 `Asia/Seoul`), 정책 상수(글자 수 범위 · 3km · 14일 등), `error-codes.ts`, 모색 13종 상수(내용은 B) | **순수 함수 · 상수만** (브라우저 · Node 둘 다 import). 프레임워크 코드 금지 |
| `packages/theme` | 디자인 토큰 (`createGlobalTheme(':root', …)`) | 토큰은 §3.1 값 그대로. 테마 1개 |
| `packages/ui` | 공통 컴포넌트 + 어드민 공통 셸 | vanilla-extract. 각 앱 `transpilePackages`에 추가 |
| `packages/api` | orval 생성물 (설정은 A) | **직접 수정 금지** |

```ts
// packages/shared/countGraphemes.ts — 이모지 1개 = 1자
const seg = new Intl.Segmenter('ko', { granularity: 'grapheme' });
export const countGraphemes = (text: string) => [...seg.segment(text)].length;
// countGraphemes('🐱🐱') === 2   ← 'abc'.length처럼 세면 4
```

### 3.5 가드 · 다른 담당 테이블

| 규칙 | 내용 |
|---|---|
| 가드 | A가 만든 가드를 붙여요. 공지 · 초대 코드 사용자 API는 `M` · `A` · `S`(+ 초대 코드는 `G`), 어드민은 `adminAuthGuard` |
| 점검 예외 | 어드민 API는 점검 중에도 통과 (A의 가드가 처리) |
| 남의 테이블 쓰기 | ❌. `A2` 승인 · 반려는 D `approve` · `reject`, 초대 코드 발급 수는 A `incrementInviteIssued`, 공지 웹 푸시는 A `sendNoticePush` |
| 남의 테이블 읽기 | ✅. `A2` 목록 · 상세는 D의 신청 테이블을 읽어서 표시 |

### 3.6 글자 수 (E 필드)

| 필드 | 하한 | 상한 |
|---|---|---|
| 공지 제목 (`A4`) | 1 | 40 |
| 공지 본문 (`A4`) | 1 | 2000 |
| 운영자 초대 코드 메모 (`A7`) | 0 | 30 |

---

## 4. 화면 목록

### 4.1 공통 상태 화면 (`12 구역`)

| 화면 | 이름 |
|---|---|
| `㉟` | 찾을 수 없는 페이지 |
| `㊻` | 스켈레톤 |
| `㊼` | 제출 중 버튼 |
| `㊽` | 불러오기 오류 |
| `㊾` | 실패 스낵바 |

### 4.2 사용자 앱 (`05 구역` MY 일부)

| 화면 | 이름 | 비고 |
|---|---|---|
| `MY9-1` | 알림함 공지 탭 (목록) | A의 `MY9` 페이지 안에 들어가는 **컴포넌트** |
| `MY9-3` | 공지 상세 | |
| `MY14` / `MY14-1` / `MY15` | 내 초대 코드 목록 / 없음 / 발급 확인 모달 | 수호집사 전용. MY 홈(A)의 메뉴에서 들어옴 |
| `MY24` / `MY25` | 이용약관 / 개인정보 처리방침 | 로그인 없이 열람 |

### 4.3 어드민 (`🛠️ 어드민` `642:686`)

| 화면 | 이름 | Figma |
|---|---|---|
| 공통 셸 | 사이드바 · `Account` 박스 · 표 · 페이지네이션 · 빈 목록 | — |
| `A2` / `A2-1` / `A2-2` | 승급 심사 목록 / 신청 상세 / 빈 목록 | `644:704` / `645:686` / `773:766` |
| `A4` / `A4-1` / `A4-2` / `A4-3` / `A4-4` | 공지 목록 / 작성 · 수정 / 상세 / 삭제 모달 / 빈 목록 | `646:686` / `646:760` / `666:849` / `666:916` / `773:1405` |
| `A7` / `A7-1` / `A7-2` / `A7-3` / `A7-4` | 초대 코드 목록 / 발급 모달 / 발급 완료 / 회수 확인 / 빈 목록 | `672:730` / `672:880` / `672:1053` / `672:1216` / `773:1254` |

> `A1` · `A3` · `A5`는 A, `A6`는 C예요. 모두 E의 공통 셸 위에 올라가요.

---

## 5. 데이터 (담당 테이블)

```mermaid
erDiagram
    admins ||--o{ notices : "작성"
    notices ||--o{ notice_reads : "읽은 사람"
    users ||--o{ notice_reads : "공지 읽음"
    users ||--o{ invite_codes : "발급 (수호집사) · 사용"
    admins ||--o{ invite_codes : "발급 (운영자)"
```

| 테이블 | 핵심 컬럼 | 핵심 제약 | 삭제 방식 |
|---|---|---|---|
| `notices` | `title(40)`, `content(2000)`, `created_by_admin_id`, `created_at`, `updated_at`, `deleted_at` | | **소프트 삭제** |
| `notice_reads` | `user_id`, `notice_id`, `read_at` | `PK(user_id, notice_id)` | 탈퇴 시 삭제 (`removeReadsByUser`) |
| `invite_codes` | `code`, `issuer_type(USER·ADMIN)`, `issuer_user_id`, `issuer_admin_id`, `memo(30)`, `status(UNUSED·USED·REVOKED)`, `used_by_user_id`, `used_at`, `revoked_at`, `created_at` | `code UNIQUE`, 수호집사 코드는 `REVOKED` 불가 | 삭제 없음 |

> 수호집사의 **평생 발급 수**는 `users.invite_code_issued_count`(A의 테이블)에 있어요. E는 A의 `incrementInviteIssued`로만 늘려요(§6.8).

---

## 6. 기능별 정책

### 6.1 모노레포 공통 패키지 · 컴포넌트 (1주차 — 전원 프론트가 기다림)

> 저장소 뼈대(빈 폴더 · `pnpm-workspace.yaml` · `turbo.json`)는 A가 1~2일차에 만들어요. E는 그 안에 **패키지 내용**을 채워요.

```mermaid
flowchart LR
    WEB["apps/web"] --> UI["packages/ui"]
    WEB --> API["packages/api"]
    WEB --> SH["packages/shared"]
    WEB --> TH["packages/theme"]
    ADM["apps/admin"] --> UI
    ADM --> API
    ADM --> SH
    ADM --> TH
    SV["apps/server"] --> SH
    SV -- "Swagger" --> API
    UI --> TH
```

| 순서 | 할 일 | 언제 |
|---|---|---|
| 1 | `packages/shared`: dayjs KST · `countGraphemes` · 정책 상수 · `error-codes.ts` 빈 틀 | 1주차 초반 |
| 2 | `packages/theme`: 토큰 (§3.1) | 1주차 초반 |
| 3 | 기본 컴포넌트: `Button` · `Modal`(Radix Dialog) · `BottomSheet`(vaul) · `Snackbar`(zustand 대기열) · `SafeImage` · `useCharLimit` | 1주차 |
| 4 | `AppLayout`(430 가운데 · `word-break: keep-all`) · `TabBar` | 1주차 |
| 5 | 상태 화면: `EmptyState` · `ErrorState` · `NotFoundPage` · `Skeleton` | 2주차 |
| 6 | `TermsNotice` (로그인 · 위저드 Step 0 아래 약관 안내) | 2주차 |

| `useCharLimit` | 내용 |
|---|---|
| 하는 일 | 상한을 넘는 입력을 막고 `(N/최대)` 카운터 값을 돌려줌 |
| 한글 조합 | 조합 중(`compositionstart`~`compositionend`)에는 자르지 않음 |
| 세는 법 | `countGraphemes` |
| 쓰지 않는 것 | 브라우저 `maxLength` (Safari에서 조합 중 한글을 자르고 이모지를 2자로 셈) |

⚠️ **E의 1~2주차 과부하 대응**: 1주차 말에 기본 컴포넌트가 나오지 않으면, 덜 급한 컴포넌트는 각자 화면에서 임시로 만들고 나중에 E가 공통으로 옮겨요.

### 6.2 인프라 (요약 — 세부값은 08 문서)

| 항목 | 내용 | 언제 |
|---|---|---|
| docker compose | `proxy`(nginx) · `web` · `admin` · `server`(외부 포트 없음, **1개 고정**). 서버 시간대 `TZ=UTC`(코드에서 KST 지정) · 로컬 개발도 같은 파일 + 개발용 덮어쓰기 | 1주차 |
| AWS 계정 | 팀 공용 이메일, 팀원별 IAM 사용자, 루트 계정 사용 금지, 리전 서울(`ap-northeast-2`), **1일차에 예산 알림** | 1주차 |
| AWS 리소스 | EC2(t3.large 🟡) · RDS PostgreSQL 15+ **+ PostGIS** · S3 공개/비공개 버킷 · IAM 역할(EC2 → S3) · SSM | 2주차 |
| 도메인 · Cloudflare | 도메인 구매 → Cloudflare DNS · HTTPS(Full strict) · 캐시 규칙 · WAF · **Access(어드민)** · 정적 점검 페이지 | 2주차 스켈레톤 배포 전 |
| 스켈레톤 배포 | 실제 도메인에서 로그인 → 홈 지도까지 (A · C와 함께 확인: 쿠키 · HTTPS · 지도 키 · PostGIS) | **2주차** |
| 비밀 값 | SSM Parameter Store에 E가 넣음. 값은 A · B · C가 전달 (08 §12) | 2주차~ |
| 리소스 정리 | 7주 뒤 삭제 날짜를 미리 정해 둠 (요금 방지) | 1주차에 날짜 결정 |

⚠️ 도메인은 카카오 · 네이버 redirect URI와 카카오맵 도메인 등록이 모두 묶여 있어서 **빨리 정할수록 좋아요.**

### 6.3 CI · main 보호 · CODEOWNERS (1주차 — 첫 PR부터 검사)

> 검사 목록 · 운영 규칙의 원본은 [08 §8.2](./08_배포_인프라.md)예요. 아래는 E가 할 일만 요약.

| 할 일 | 내용 |
|---|---|
| PR 워크플로 | 설치(`--frozen-lockfile`) · 린트 · 타입 검사 · 단위 테스트(Jest) · 빌드 · Prisma 검사 · API 계약 검사 · 통합 테스트(테스트 PostgreSQL) — 🟡 제안, 팀 확정 필요 |
| 바뀐 앱만 | `turbo run ... --filter=...[origin/main]` (무료 사용 시간 절약) |
| main 보호 | 직접 push 금지 · CI 통과 필수 · 리뷰 1명 이상 필수 |
| CODEOWNERS | 경로 → 주인 담당 자동 리뷰 지정 (08 §8.2 표) |
| Docker 빌드 검사 | **main에서만** `linux/amd64` 빌드 (`sharp` 등 OS별 문제를 배포 전에) |
| Jest 모노레포 설정 | `moduleNameMapper` · `transformIgnorePatterns` · `--passWithNoTests` (A와 함께, 1주차) |
| 배포 워크플로 | main 병합 → 바뀐 앱 Docker 빌드 → ECR → SSM Run Command → `docker compose up -d` (GitHub OIDC 역할) |

### 6.4 SEO 기본값 · PWA

| 할 일 | 내용 |
|---|---|
| 검색 노출 기본값 | 사용자 앱 레이아웃 기본 `noindex`. 허용 페이지만 `index`: 홈(고정 메타) · 고양이 상세(B) · 약관 |
| `app/robots.ts` | `/api/`와 비공개 경로 차단 + `Sitemap: https://gilnyang.kr/sitemap.xml`. 어드민 앱은 전체 `Disallow` + `noindex` |
| `app/sitemap.ts` (1단계 ✅) | 홈 · 이용약관 · 개인정보 처리방침 3개만. 백엔드 작업 없음. 2단계(고양이 상세)는 B가 API 추가 |
| 검색 등록 | 오픈 직전(7주차) **네이버 서치어드바이저** · **구글 서치 콘솔** 소유 확인(`metadata.verification`) + 사이트맵 등록 |
| `app/manifest.ts` | 앱 이름 · 아이콘 · 색. iOS는 홈 화면에 추가해야 웹 푸시가 돼요 |
| 서비스 워커 `public/sw.js` | **A** (웹 푸시 받기 · 클릭 이동). E는 manifest만 |

### 6.5 공지 — 사용자 화면 (`MY9-1`, `MY9-3`)

| 항목 | 규칙 |
|---|---|
| 위치 | A의 알림함 `MY9` 안 `공지` 탭. E는 **목록 컴포넌트 · 상세 페이지**를 만들어 A에게 제공 |
| 공지 목록 | 제목 + 게시일(`2026.11.27` 형식)만 |
| 공지 상세 | 텍스트. 본문 속 주소는 자동 링크(새 탭) — `linkify-react`, HTML을 직접 넣지 않음 |
| 읽음 | 상세를 열면 `notice_reads`에 기록 |
| 빨간 점 | A의 `unread-count`가 `notices` · `notice_reads`를 읽어 합산 (E는 읽음 기록만 정확히) |
| 삭제된 공지 | 목록에서 사라짐. 링크 · 예전 알림으로 들어오면 `㉟` |
| 공지 알림 | `notifications`(활동 탭)에 **넣지 않아요**. 웹 푸시만 |
| 비로그인 | 공지를 볼 수 없어요 (공지는 알림함에만 있음) |

### 6.6 약관 (`MY24`, `MY25`) · `TermsNotice`

| 항목 | 규칙 |
|---|---|
| 형식 | 고정 웹 페이지, 로그인 없이 열람, 검색 노출 허용 |
| 위치기반서비스 조항 | 이용약관 본문에 포함 |
| 개인정보 처리방침 | **외부 AI · 배경 제거 업체 사진 처리 위탁** 고지 포함 (B의 업체 확정 후) |
| 탈퇴 고지 | 탈퇴 후 14일 재가입 차단을 위한 최소 식별값 보관 고지 |
| ⚠️ 법률 검토 | 문구는 오픈 전 법률 검토 필요 (00 §11) |

### 6.7 어드민 공통 셸 (3주차 — A · C가 기다림)

| 요소 | 규칙 |
|---|---|
| 사이드바 순서 | `승급 심사 · 사용자 · 콘텐츠 · 초대 코드 · 공지 · 서비스 점검`, 아래 `Account` 박스(운영자 이메일 — A의 `GET /auth/me`) |
| 목록 | 20건 페이지네이션 (`@tanstack/react-table`), 0건이면 화면별 빈 목록 |
| 로딩 · 오류 | 표 스켈레톤, 조회 실패 시 `다시 시도` |
| 변경 실패 | 모달 · 입력값 유지 + 오류 안내 |
| 점검 중 | 사용자 앱이 `503`이어도 **어드민은 항상 동작** |
| 검색 노출 | 어드민 전체 `noindex` + `robots.txt` 전체 차단 |
| 접근 보호 | **Cloudflare Access**로 `admin.gilnyang.kr` 전체를 운영자 이메일만 통과 |
| 로그인 연결 | 셸은 A의 `adminAuthGuard`(서버)와 `A1` 로그인 화면을 전제로 해요. ⚠️ A1이 3주차에 완성되기 전에는 A의 **개발용 어드민 우회 로그인**으로 개발 |

| 빈 목록 화면 | 담당 |
|---|---|
| `A2-2` · `A4-4` · `A7-4` | E |
| `A3-6` | A |
| `A6-7` | C |

### 6.8 초대 코드 — `MY14` · `MY15` · `InviteCodeService`

| 규칙 | 내용 |
|---|---|
| 대상 | 수호집사만 (`guardianGuard`) |
| 코드 형식 | `GN-XXXX-XXXX` (영문 대문자 + 숫자 8자리). 운영자 코드와 같은 형식 |
| 발급 한도 | 계정당 **평생 3개**. 사용돼도 한도는 돌아오지 않아요 |
| 유효 기간 · 폐기 | 없음. 1회만 사용 가능. 수호집사는 회수할 방법이 없어요 |
| 처음 상태 | 빈 상태 `MY14-1` → `새 코드 발급하기` → `MY15` 모달 |
| 사용된 코드 | 목록에 `사용됨`으로 남아요. **누가 썼는지는 보여 주지 않아요** |
| 사용 알림 | 내 코드가 쓰이면 `🔑 초대 코드가 사용됐어요` (`consume` 안에서 커밋 후 1회) |
| 복사 | 성공 스낵바(체크) `코드를 복사했어요.` / 실패 `복사하지 못했어요. 코드를 길게 눌러 직접 복사해 주세요.` (`navigator.clipboard`) |

#### 발급 — 동시에 4개를 발급하려 하면?

```mermaid
sequenceDiagram
    participant E as E 발급 API
    participant A as A UserService
    participant DB as DB

    Note over E: 트랜잭션 시작
    E->>A: incrementInviteIssued(tx, userId)
    alt CHECK(0..3) 위반 (4번째)
        A-->>E: 제약 오류
        E-->>E: 롤백 → 400 INVITE_LIMIT_REACHED<br/>목록 새로고침 + 더 이상 발급할 수 없어요.
    else 성공
        E->>DB: generate() → invite_codes INSERT (issuer_type USER)
        Note over E: 커밋
    end
```

| `InviteCodeService` 함수 | 하는 일 | 알림 | 쓰는 곳 |
|---|---|---|---|
| `generate()` | 코드 문자열 생성. `crypto.randomInt`, `UNIQUE` 충돌이면 다시 뽑기 | — | E (`MY15` · `A7`) |
| `consume(tx, code, userId)` | `UPDATE invite_codes SET status = 'USED', used_by_user_id, used_at WHERE code = ? AND status = 'UNUSED'` — **0행이면 실패** (틀림 · 이미 사용 · 회수를 구분하지 않음) | **함수 안에서**: 수호집사 코드면 발급자에게 `INVITE_USED` (커밋 후). 운영자 코드 · 탈퇴한 발급자면 보내지 않음 | D 승급 A · 위저드 |

💡 **제안 — 팀 확인 필요**: 코드를 만들 때 헷갈리는 글자(`0`/`O`, `1`/`I`/`L`)를 빼는 것을 제안해요.

---

## 7. 어드민 (`A2` · `A4` · `A7`)

> 어드민 공통 규칙: 데스크톱 전용, 목록 20건씩, 빈 목록 전용 화면, 점검 중에도 동작. 로그인 · 가드는 A.

### 7.1 승급 심사 `A2` (화면 · 조회는 E, 처리는 D 함수)

| 규칙 | 내용 |
|---|---|
| 목록 | `PENDING`을 **가장 오래된 신청부터**(선착순), 20건씩. 0건이면 `A2-2`. D의 신청 테이블을 **읽어서** 표시 |
| 이전 신청 | 같은 사람의 이전 신청 수 · 이력을 참고로 표시. 없으면 행 숨김 |
| 상세 `A2-1` | 이전 신청 · 증빙 사진(B의 `sign`으로 서명 URL) · 희망 동네 |
| 승인 · 반려 | **확인 모달 없이** 버튼 누르면 즉시. 실행 취소 · 반려 사유 입력 · 보완 요청 **없음** |
| 처리 | 승인 → **D `GuardianApplicationService.approve(tx, id, adminId)`**, 반려 → **D `reject(tx, id, adminId)`**. E는 신청서 · `users` · 동네를 직접 바꾸지 않아요 |
| 경합 | D 함수가 `409`를 주면 `이미 처리되었거나 상태가 바뀐 신청이에요.` + 목록 새로고침 |
| 알림 | `PROMOTION_RESULT`는 D 함수 안에서 보내요. E는 보내지 않아요 |
| `A3`에서 들어올 때 | A의 `A3` 상세 `승급 심사에서 보기 ›` → 그 신청 상세 |

💡 **제안 — 팀 확인 필요**: 신청자가 탈퇴했거나 이미 승급 A로 수호집사가 된 경우 목록에 `탈퇴` · `이미 수호집사` 표시를 넣는 것을 제안해요(승인하면 어차피 409).

### 7.2 공지 `A4`

| 항목 | 규칙 |
|---|---|
| 입력 | 제목 최대 **40자**, 본문 최대 **2000자** |
| 목록 | 20건씩, 0건이면 `A4-4` |
| 등록 | 저장 즉시 게시 → `MY9-1` · `MY9-3`에 나타남 + **웹 알림을 허용한 사용자에게만** 웹 푸시 — A의 `NotificationService.sendNoticePush`를 **커밋 후** 호출. 활동 탭에는 넣지 않음 |
| 수정 | `A4-1` 폼 재사용(제목 `공지 수정`). **게시일 그대로**, 알림 다시 안 보냄 |
| 삭제 | `A4-3` 빨간 모달 → `deleted_at = NOW()`. 사용자 공지 탭에서 사라짐, 링크로 오면 `㉟` |

### 7.3 운영자 초대 코드 `A7`

| 항목 | 규칙 |
|---|---|
| 왜 있나 | 처음엔 수호집사가 없어서 아무도 코드를 만들 수 없기 때문에 운영자도 발급 |
| 형식 | `GN-XXXX-XXXX`, 1회용, 만료 없음, 발급 수 제한 없음 |
| 한 번에 발급 | 스테퍼로 **1~10개**, 발급 메모 최대 **30자**(운영자만 봄) |
| 저장 | `issuer_type = 'ADMIN'`, `issuer_admin_id` 기록 |
| 목록 필터 | 전체 · 사용 전 · 사용됨 · 폐기 / 검색: 코드 · 메모 · 사용한 사람 |
| 사용한 사람 표시 | 운영자 코드는 `사용한 사람` · `사용일` 표시 (수호집사 코드는 여전히 비공개) |
| 사용 알림 | 운영자 코드는 알림 없음 |
| 발급 완료 `A7-2` | `코드 N개를 발급했어요` + `확인` 버튼 하나 (복사 기능 없음, 새 코드는 목록 맨 위) |
| 회수 `A7-3` | 사용 전 코드만, 빨간 확인 모달. 직전에 사용됐으면 `이미 사용된 코드예요.` (`UPDATE ... WHERE status = 'UNUSED'`) |
| 회수된 코드를 앱에 입력 | `유효하지 않은 코드예요.` |
| 하지 않는 것 | 운영자가 수호집사 코드를 대신 발급 · 회수하지 않음 |

---

## 8. API

> 사용자 API 앞에 `/api/v1`, 어드민 API 앞에 `/api/admin/v1`.
> 가드 약어: **M** maintenance · **A** auth · **S** suspended · **G** guardian · **Adm** adminAuthGuard

### 8.1 사용자 앱 (4개)

| # | Method | 주소 | 가드 | 하는 일 |
|---|---|---|---|---|
| 1 | GET | `/notices` | M, A, S | 공지 목록 |
| 2 | GET | `/notices/:id` | M, A, S | 공지 상세 + 읽음 기록 (삭제면 `404`) |
| 3 | GET | `/me/invite-codes` | M, A, G, S | 내 초대 코드 + 발급 수 |
| 4 | POST | `/me/invite-codes` | M, A, G, S | 초대 코드 발급 (평생 3개) |

### 8.2 어드민 (12개)

| 화면 | Method | 주소 | 하는 일 |
|---|---|---|---|
| `A2` | GET | `/guardian-applications?status=PENDING&page=` | 심사 목록 (오래된 순, 20건) |
| `A2` | GET | `/guardian-applications/:id` | 상세 (이전 신청 · 증빙 서명 URL · 동네) |
| `A2` | POST | `/guardian-applications/:id/approve` | 승인 → D `approve` |
| `A2` | POST | `/guardian-applications/:id/reject` | 반려 → D `reject` |
| `A4` | GET | `/notices` | 공지 목록 (20건) |
| `A4` | GET | `/notices/:id` | 공지 상세 |
| `A4` | POST | `/notices` | 등록 + 웹 푸시 |
| `A4` | PATCH | `/notices/:id` | 수정 (게시일 유지, 알림 없음) |
| `A4` | DELETE | `/notices/:id` | 소프트 삭제 |
| `A7` | GET | `/invite-codes` | 운영자 코드 목록 |
| `A7` | POST | `/invite-codes/batch` | 1~10개 발급 (메모 ≤30) |
| `A7` | POST | `/invite-codes/:id/revoke` | 사용 전 코드 회수 |

> 모든 어드민 API의 가드는 `Adm`, 점검 가드 제외.

### 8.3 요청 · 응답 예시

**`POST /api/v1/me/invite-codes`** — 성공 / 한도 초과
```json
// 201
{ "code": "GN-5JRV-3MKC", "status": "UNUSED", "issuedCount": 2, "createdAt": "..." }
// 400
{ "code": "INVITE_LIMIT_REACHED", "message": "더 이상 발급할 수 없어요." }
```

**`POST /api/admin/v1/guardian-applications/31/approve`** — 경합
```json
// 409 (D 함수가 낸 오류를 그대로 전달)
{ "code": "APPLICATION_STATE_CHANGED", "message": "이미 처리되었거나 상태가 바뀐 신청이에요." }
```

**`POST /api/admin/v1/invite-codes/batch`**
```json
// 요청
{ "count": 5, "memo": "오픈 행사 배포용" }
// 201
{ "issued": 5 }
```

---

## 9. 다른 담당과 주고받는 것

### 9.1 E가 만들어 주는 것

| 이름 | 하는 일 | 쓰는 담당 | 언제 |
|---|---|---|---|
| `packages/shared` · `packages/theme` | §3.4 | 전원 | **1주차** |
| 공통 컴포넌트 (`Button` · `Modal` · `BottomSheet` · `Snackbar` · `SafeImage` · `EmptyState` · `ErrorState` · `NotFoundPage` · `Skeleton` · `TermsNotice` · `useCharLimit`) | §6.1 | 전원 | 1~2주차 |
| `AppLayout` · `TabBar` | §3.2 | 전원 | **1주차** |
| docker compose · PR CI · main 보호 · CODEOWNERS | §6.2 · §6.3 | 전원 | **1주차** |
| AWS · 도메인 · Cloudflare · 스켈레톤 배포 · SSM | §6.2 | 전원 | 2주차 |
| 어드민 공통 셸 | §6.7 | A · C | **3주차** |
| 공지 탭 목록 컴포넌트 · 공지 상세 페이지 | §6.5 | A `MY9` | 3주차 |
| `InviteCodeService.consume(tx, code, userId)` | §6.8 (함수 안에서 `INVITE_USED`) | D | 1주차 스텁, 3주차 완성 |
| **`NoticeService.removeReadsByUser(tx, userId)`** | 탈퇴자의 `notice_reads` 삭제 | A 탈퇴 | 1주차 스텁 |
| `packages/shared/error-codes.ts` | 오류 `code` 목록 (각자 추가) | 전원 | 1주차 틀 |

### 9.2 E가 가져다 쓰는 것

| 이름 | 주인 | 용도 |
|---|---|---|
| 가드 · `adminAuthGuard` · 우회 로그인(어드민 포함) · `afterCommit` · `@GraphemeLength` | A | 전체 |
| `NotificationService.sendNoticePush` | A | `A4` 등록 |
| `UserService.incrementInviteIssued` | A | 초대 코드 발급 |
| `GET /auth/me`(어드민) | A | 셸 `Account` 박스 |
| `GuardianApplicationService.approve` · `reject` | D | `A2` |
| `ImageUrlService.sign` | B | `A2-1` 증빙 사진 |
| 모색 13종 상수 내용 | B | `packages/shared`에 넣을 값 |

---

## 10. Cron

E는 Cron이 없어요. (Cron은 `server` 컨테이너 1개에서만 돌도록 인프라에서 보장 — 08 §7)

---

## 11. 구현 순서 (7주)

```mermaid
flowchart LR
    subgraph W1["1주차"]
        A["packages/shared · theme<br/>기본 컴포넌트 · AppLayout · TabBar<br/>docker compose · PR CI · main 보호<br/>AWS 계정 · 예산 알림"]
    end
    subgraph W2["2주차"]
        B["AWS 리소스 · 도메인 · Cloudflare<br/>스켈레톤 배포<br/>나머지 공통 컴포넌트"]
    end
    subgraph W3["3주차"]
        C["어드민 공통 셸<br/>공지 조회 · 공지 탭 컴포넌트<br/>초대 코드 발급 · InviteCodeService"]
    end
    subgraph W4["4주차"]
        D["A4 공지 · A7 운영자 초대 코드"]
    end
    subgraph W5["5주차"]
        E["A2 승급 심사 (D approve · reject 연결)"]
    end
    subgraph W67["6~7주차"]
        F["SEO 기본값 · PWA manifest · 배포 안정화<br/>→ 시연 환경 고정 · 검색 등록 · 리소스 정리 일정 확정"]
    end
    W1 --> W2 --> W3 --> W4 --> W5 --> W67
```

| 주차 | 끝났다는 기준 |
|---|---|
| 1주차 | 모두가 공통 UI · `shared`를 import 가능, 첫 PR부터 CI가 돌아감 |
| 2주차 | 배포 도메인에서 로그인 → 홈 지도까지 동작 (쿠키 · HTTPS · 지도 키 · PostGIS 확인) |
| 3주차 | 어드민 셸 배포 → A · C가 어드민 화면을 얹을 수 있음 |
| 5주차 | 어드민 전체 동작, 승급 전체 흐름(D 신청 → E 심사 → 수호집사) |
| 7주차 | 시연 며칠 전부터 서버를 계속 켜 둠, 리소스 정리 날짜 확정 |

| ⚠️ 의존 | 내용 |
|---|---|
| E 공통 UI(1주차) → 전원 프론트 | 늦어지면 각자 임시로 만들고 나중에 옮김 |
| E 어드민 셸(3주차) → A · C 어드민 | A의 `A1`도 3주차에 맞춰 완성 |
| D `approve` · `reject` → E `A2`(5주차) | 4주차에 D와 함께 흐름(`promote` · `setInitial`) 점검 |

---

## 12. 완료 체크리스트

| ✔ | 항목 |
|---|---|
| ☐ | `countGraphemes('🐱🐱') === 2`, dayjs 기본 `Asia/Seoul`, `isoWeek` |
| ☐ | 토큰이 §3.1 값과 같고 새 색 없음 |
| ☐ | 모달: 382px · 중첩 금지 · Esc/딤 = 취소(제출 중 제외), 확인 버튼 3색 |
| ☐ | 스낵바 하나 · 성공만 체크 · 되돌리기 없음 |
| ☐ | `useCharLimit`: 조합 중 안 자름, 이모지 1자, `maxLength` 미사용 |
| ☐ | `NotFoundPage` · `ErrorState` · `EmptyState` · `SafeImage` 동작 |
| ☐ | PR CI가 첫 PR부터 돌고, main 직접 push 불가, CODEOWNERS 자동 지정 |
| ☐ | 2주차 스켈레톤 배포 (HTTPS · 쿠키 · PostGIS · 지도 키) |
| ☐ | SSM에 비밀 값, Git에 키 없음, 예산 알림 설정 |
| ☐ | `noindex` 기본값 · `robots.ts` · 사이트맵 1단계 · 어드민 전체 차단 |
| ☐ | 공지: 클릭하면 읽음 기록, 삭제 후 링크 → `㉟`, 활동 탭엔 안 들어감 |
| ☐ | 초대 코드: 동시 발급 요청에도 3개 초과 불가(A 함수), 사용자 비공개, `INVITE_USED` 1회 |
| ☐ | `consume`: 동시 사용 1명만, 실패 이유 구분 없음 |
| ☐ | 어드민 셸: 사이드바 순서, 20건 페이지네이션, 점검 중에도 동작, Cloudflare Access |
| ☐ | `A2`: 오래된 순, 즉시 승인/반려는 D 함수, 409 처리 |
| ☐ | `A4`: 등록 즉시 게시 + 웹 푸시(커밋 후), 수정 시 게시일 유지 · 재알림 없음 |
| ☐ | `A7`: 1~10개 발급, 사용자 표시, 회수 경합 시 `이미 사용된 코드예요.` |

---

## 13. 자주 하는 실수

| ⚠️ 실수 | 올바른 방법 |
|---|---|
| `packages/shared`에 React · NestJS 코드 넣음 | 순수 함수 · 상수만 |
| 새 색을 임의로 추가 | 토큰만 |
| 입력창에 `maxLength` | `useCharLimit` |
| 모달 위에 모달 | 금지 |
| `A2`에서 신청서 · `users`를 직접 `UPDATE` | D `approve` · `reject` |
| 초대 코드 발급 수를 `SELECT` 후 `UPDATE` | A `incrementInviteIssued` (한 문장 + `CHECK`) |
| `INVITE_USED`를 호출한 쪽(D)이 또 보냄 | `consume` 안에서만 |
| 공지를 `notifications`에도 넣음 | 웹 푸시만 |
| 비밀 값을 `.env`째 Git에 올림 | SSM + 로컬 `.env`(gitignore) |
| EC2 443을 전체 공개 | Cloudflare IP 대역만 (08 §6) |
| `server` 컨테이너를 2개로 | 1개 고정 (Cron 중복) |
| Mac에서 Docker 이미지를 빌드해 배포 | GitHub Actions `linux/amd64` |
| 카카오 플랫폼에 배포 도메인 등록 누락 | 도메인 확정 즉시 A · C에게 알림 |

---

## 14. 팀 확인이 필요한 제안 모음 💡

| # | 내용 | 관련 |
|---|---|---|
| 1 | 초대 코드 생성 시 헷갈리는 글자(0/O, 1/I/L) 제외 | §6.8 |
| 2 | `A2` 목록에 `탈퇴` · `이미 수호집사` 표시 | §7.1 |
| 3 | CI 검사 목록 · 통합 테스트 범위 · CODEOWNERS 경로 확정 | §6.3 (08 §8.2) |
| 4 | 오류 `code` 공통 목록 `error-codes.ts` 운영 방식 | §9.1 |
