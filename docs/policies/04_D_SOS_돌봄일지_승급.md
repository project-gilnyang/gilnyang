# D. 급식 SOS · 돌봄 일지 · 수호집사 승급 · Cron ①②

> **이 문서는 D 담당자가 이 문서 하나만 읽고 개발할 수 있게 쓴 명세서예요.**
> 공통 규칙 중 D에게 필요한 것은 모두 §3에 옮겨 적었어요.
> 더 깊은 배경: [00 공통](./00_공통_아키텍처_및_Cron_규칙.md) · [06 API](./06_API_엔드포인트_통합명세.md) · [07 프론트 스택](./07_프론트엔드_기술스택.md) · [08 배포](./08_배포_인프라.md)
> 기준: R&R 분배표(2026.12.04, A~E) · 최종 정리 2026.12.04

---

## 0. 이 문서 읽는 법

| 표시 | 뜻 |
|---|---|
| ✅ **확정** | 결정된 정책. 그대로 구현해요. |
| 💡 **제안 — 팀 확인 필요** | 빠져 있던 부분을 채운 제안. 구현 전에 팀 확인. §14에 모음. |
| ⚠️ **주의** | 자주 틀리는 곳 |
| `⑪`, `⑲`, `㊲`, `㉔` | Figma 화면 이름. 괄호 안 숫자는 Figma 노드 ID(파일 `uvfHVVj1tv1O3BlU710dKI`) |
| A · B · C · D · E | 담당자. A 인증 · 회원 / B 도감 · AI · 업로드 / C 지도 · 밥자리 · 위치 / D SOS · 돌봄 일지 · 승급 / E 인프라 · 공통 UI · 콘텐츠 어드민 |
| `KST` | 한국 시간(`Asia/Seoul`) |

> 💬 도표는 Mermaid로 그렸어요(GitHub · Notion · VS Code · Obsidian에서 그림으로 보임).

---

## 1. 한눈에 보기

### 1.1 D가 맡는 일

| 구분 | 내용 |
|---|---|
| 📅 돌봄 일지 | 돌봄 탭 `㊲`~`㊶`: 주간 · 월간 달력(월요일 시작, `MonthCalendar`), 날짜별 밥자리 목록, 오늘 급식 기록, 이웃 대리 급식 표시, 돌봄 메모, 자정 차단 |
| 🚨 급식 SOS | 작성 · 관리 · 마감, 이웃 수락 · 포기 · 완료 · 완료 취소, 마감 안내 `㊱` |
| ⏰ Cron ①② | ① 요청한 시간대가 지났는데 완료가 없으면 알림 · ② 자정 지난 미완료 SOS 만료 (둘 다 5분마다) |
| 🌿 수호집사 승급 | 집사 돌봄 탭 안내 `㉔`, 인증 위저드 Step 0~4, 승급 A(초대 코드), 승급 B(서류 신청) |
| ✅ 승급 심사 처리 | 운영자 승인 · 반려 **함수**(`approve` · `reject`) — 어드민 `A2` **화면**은 E가 만들고 이 함수를 호출 |
| 🧩 다른 담당에 제공 | SOS 마감 · 재오픈 함수, 밥자리 화면용 SOS 정보 `getSpotSosView`, 오늘 기록 정리 `removeTodayBySpot` |

> 같은 데이터 · 규칙(급식 기록 · SOS · 자정 처리)을 쓰는 일은 D 한 사람이 맡아요. 밥자리 자체(등록 · 상세 화면 · 삭제)와 3km 판단은 **C**예요.

### 1.2 숫자로 보기

| 항목 | 수 |
|---|---|
| 사용자 앱 API | 15개 (SOS 7 + 돌봄 일지 5 + 승급 3) |
| 어드민 API | 0개 (`A2` API 4개는 E — 처리 로직은 D 함수) |
| 담당 테이블 | 6개 (`feeding_sos`, `care_logs`, `care_memos`, `guardian_applications`, `guardian_application_images`, `guardian_application_neighborhoods`) |
| 담당 Cron | 2개 |
| 업무 곡선 | 1~2주차 돌봄 일지 → SOS → 승급 |

### 1.3 다른 담당과의 관계

```mermaid
flowchart LR
    D["D<br/>SOS · 돌봄 일지 · 승급"]
    A["A"] -- "가드 · notify · afterCommit · promote" --> D
    C["C"] -- "canView · changeFeedCount ·<br/>setInitial · findGuardianIdsWithin · NeighborhoodSearch" --> D
    B["B"] -- "PhotoUploader · sign" --> D
    E["E"] -- "InviteCodeService.consume · 공통 UI" --> D
    D -- "getSpotSosView · closeActiveBySpot · removeTodayBySpot" --> C
    D -- "reopenByAcceptor · closeActiveByRequester" --> A
    D -- "approve · reject" --> E
```

---

## 2. 용어 사전

| 용어 | 뜻 |
|---|---|
| 밥자리 | 수호집사가 길고양이 밥을 주는 장소 (`feeding_spots`, C의 테이블) |
| 급식 기록 (`care_logs`) | "이 밥자리에 오늘 밥을 줬다" 기록. **하루 · 밥자리당 1개** |
| `OWNER` 기록 | 밥자리 작성자가 직접 누른 급식 기록 |
| `SOS_NEIGHBOR` 기록 | 급식 SOS를 수락한 이웃이 완료해서 생긴 기록 (`🤝 이웃이 급식했어요`) |
| 돌봄 메모 (`care_memos`) | 날짜별 짧은 메모. 밥자리 소개 메모(`feeding_spots.memo`)와 **다른 것** |
| 누적 급식 수 | `feeding_spots.total_feed_count`. 칸은 C의 테이블 → D는 C의 `changeFeedCount`로만 바꿔요 |
| 급식 SOS | 밥자리 작성자(요청자)가 못 가는 날, 이웃 수호집사에게 밥을 부탁하는 요청 |
| 요청자 · 수락자 | SOS를 만든 사람(= 밥자리 작성자) · SOS를 맡은 이웃 수호집사 |
| 이웃 | 밥자리가 내 활동 동네 3km 안인 다른 수호집사 (C의 `canView`로 판단) |
| 시간대 (`time_slot`) | `MORNING` 06~12 · `AFTERNOON` 12~18 · `EVENING` 18~24 · `ANY` 상관없음 |
| 대상일 (`target_date`) | 밥을 줘야 하는 날짜 (KST) |
| 활성 SOS | `OPEN` 또는 `ACCEPTED`. **밥자리당 1개만** |
| 마감 (`CLOSED`) · 만료 (`EXPIRED`) | 요청자 마감 · 밥자리 삭제 · 운영자 조치로 끝남 · 대상일 자정까지 완료되지 않아 Cron ②가 끝냄 |
| 승급 A (Track A) · 승급 B (Track B) | 초대 코드로 **즉시** 수호집사 · 돌봄 활동 사진 · 소개를 내고 **운영자 심사** |
| 활동 동네 · 14일 제한 | 수호집사가 고른 동네 1~2곳(C) · 설정하면 그 동네는 14일 동안 못 바꿈 |

---

## 3. D가 꼭 알아야 할 공통 규칙

### 3.1 누가 쓸 수 있나

| 기능 | 비로그인 | 집사 | 수호집사 | 정지된 사용자 |
|---|---|---|---|---|
| 돌봄 탭 | ❌ → 로그인 | `㉔` 안내 화면 | ✅ 돌봄 일지 | ❌ (`㊽-2`) |
| SOS 전체 | ❌ | ❌ | ✅ | ❌ |
| SOS 만들기 · 마감 | | | 그 밥자리 **작성자**만 | |
| SOS 수락 | | | 작성자가 **아닌** 이웃 (`canView` 통과) | |
| 포기 · 완료 · 완료 취소 | | | **수락자**만 | |
| 승급 위저드 | Step 0(로그인)부터 | Step 1부터 | ❌ 홈으로 | ❌ |

### 3.2 가드와 오류 (A 제공)

> 돌봄 일지 · SOS API는 `maintenance` · `auth` · `guardian` · `suspended` 가드 4개를 모두 붙여요.

| 가드 | 실패 시 |
|---|---|
| `maintenanceGuard` | `503` → `㊽-1` (전역) |
| `authGuard` (DB에서 사용자 조회) | `401` → refresh → `①` (전역) |
| `guardianGuard` | `403` |
| `suspendedUserGuard` | `403 USER_SUSPENDED` → `㊽-2` (전역) |

⚠️ 토큰에는 사용자 ID만 있어요. 역할 · 상태는 `authGuard`가 DB에서 읽은 값을 써요. 그래서 승급하면 **다음 요청부터 바로** 수호집사로 인식돼요. 프론트는 승급 성공 직후 `me` 쿼리를 무효화해요.

| HTTP | D에서 나오는 경우 | 화면 |
|---|---|---|
| `409` | SOS 동시 수락 실패 | `㉑` 화면을 `ACCEPTED`로 새로고침 |
| `409` | 마감 모달 중 상태가 바뀜 | 모달 닫기 + 새로고침 + `상태가 바뀌었어요. 다시 확인해 주세요.` |
| `409` | 승급 심사를 다른 운영자가 먼저 처리 (E 화면에 전달) | 안내 + 목록 새로고침 |
| `400` | 지난 시간대(`이미 지난 시간대예요.`), 자정 지남(`이미 마감된 요청이에요.` / `DATE_CHANGED`), 초대 코드 틀림, 글자 수 | 스낵바 |
| `404` | 볼 수 없는 SOS | `㉟` (예외는 §6.11) |

### 3.3 한국 시간 (KST) — D에서 가장 중요

| 규칙 | 내용 |
|---|---|
| "오늘" | **서버 KST** 기준 (`(NOW() AT TIME ZONE 'Asia/Seoul')::date`, `dayjs().tz('Asia/Seoul')`) |
| 날짜 칸 | `care_logs.care_date`, `care_memos.memo_date`, `feeding_sos.target_date`는 **`DATE`(KST 날짜)** |
| 자정 | 대상일 **24:00 KST** = 다음 날 00:00 |
| Cron | 모든 `@Cron`에 `timeZone: 'Asia/Seoul'` |
| 달력 | **월요일 시작** (`dayjs` `isoWeek`) |
| `dayjs` 설정 | E의 `packages/shared`를 가져다 써요 |

```ts
// 서버에서 "오늘(KST)" 구하기
const todayKst = dayjs().tz('Asia/Seoul').format('YYYY-MM-DD');
```

⚠️ `new Date().toISOString().slice(0, 10)`은 **UTC 날짜**예요. 한국 오전 0~9시에는 어제 날짜가 나와요.

### 3.4 글자 수 (이모지 1개 = 1자)

| 필드 | 하한 | 상한 |
|---|---|---|
| SOS 메모 | **10** | **200** |
| 돌봄 메모 `content` | 0 (0자 저장 = 삭제) | **200** |
| 승급 B 돌봄 활동 소개 `intro` | **20** | **200** |
| 초대 코드 입력 | 형식 `GN-XXXX-XXXX` | |

- E의 `countGraphemes`로 세요(백엔드는 A의 `@GraphemeLength`). zod `.max()` · `MaxLength` 금지.
- 하한이 있는 입력은 라벨에 `(필수 · 10자 이상)`처럼 쓰고, 채울 때까지 버튼을 비활성(이유 문구 없음). 카운터 `(N/200)`.

### 3.5 다른 담당 테이블은 직접 바꾸지 않아요

| 하고 싶은 일 | 직접 하면 ❌ | 이렇게 ✅ |
|---|---|---|
| 급식 기록이 생기거나 지워질 때 누적 급식 수 ±1 | `UPDATE feeding_spots SET total_feed_count` | C `SpotService.changeFeedCount(tx, spotId, ±1)` |
| SOS 상세 · 수락 접근 판단 | 3km 쿼리 직접 작성 | C `SpotService.canView` (+ 수락자 예외는 D가 얹음) |
| SOS 알림 받을 이웃 찾기 | 쿼리 직접 작성 | C `NeighborhoodService.findGuardianIdsWithin` |
| 초대 코드 사용 처리 | `UPDATE invite_codes` | E `InviteCodeService.consume(tx, code, userId)` |
| 수호집사로 바꾸기 | `UPDATE users SET role` | A `UserService.promote(tx, userId, type)` |
| 활동 동네 저장 | `INSERT user_neighborhoods` | C `NeighborhoodService.setInitial(tx, userId, regions)` |

- 읽기(`SELECT`)는 직접 해도 돼요. 예: 돌봄 탭의 "그날 존재했던 내 밥자리" 목록, SOS 작성 때 밥자리 작성자 · 숨김 확인.

### 3.6 알림은 한 곳에서만, 커밋 후에

| 알림 | 보내는 곳 (모두 D) |
|---|---|
| `SOS_ACCEPTED` · `SOS_COMPLETED` · `SOS_CORRECTED` | 각 API |
| `SOS_REOPENED` | 포기 API, **`reopenByAcceptor` 함수 안** |
| `SOS_CLOSED` | 마감 API, **`closeActiveBySpot` · `closeActiveByRequester` 함수 안** (C · A가 불러도 D 함수가 보냄) |
| `SOS_TIME_PASSED` · `SOS_EXPIRED` | Cron ① · ② |
| `PROMOTION_RESULT` | **`approve` · `reject` 함수 안** (E의 `A2`가 불러도 D가 보냄) |
| (`SOS_CREATED` — 💡 제안) | SOS 작성 API |

- 모든 알림은 A의 `afterCommit` + `NotificationService.notify`로 **커밋 후** 보내요. 알림 문구에 닉네임은 넣지 않아요.
- `INVITE_USED`는 D가 보내지 않아요 — E의 `consume` 안에서 보내요.

### 3.7 공통 화면 규칙 (요약, 컴포넌트는 E)

| 요소 | 규칙 |
|---|---|
| 모달 확인 버튼 | 일반 `#2A3038` / 진행 `#FF6600` / 삭제 `#FA342C`. SOS 포기 · 완료 취소 모달은 **중립 `#2A3038`** |
| 스낵바 | `#2A3038`, 성공만 체크 아이콘 |
| 로딩 · 오류 | 스켈레톤 `㊻`(돌봄 탭은 `㊲-2`), 제출 중 `㊼`, 오류 `㊽`(돌봄 탭은 `㊲-3`) |
| 임시저장 | 없음. 새로고침하면 여러 단계 흐름(위저드 · 승급)은 **1단계로** |
| 새로고침 | 돌봄 탭은 **오늘**로 돌아감(선택 날짜 기억 안 함) |
| 갱신 | **실시간 아님.** 화면에 들어올 때 · 브라우저로 돌아올 때 다시 조회 |

---

## 4. 화면 목록

### 4.1 돌봄 탭 (`09 구역`)

| 화면 | 이름 | Figma |
|---|---|---|
| `㊲` | 돌봄 일지 기본 (오늘) | `175:357` |
| `㊲-1` | 밥자리 삭제 직후 (C가 이 화면으로 보냄) | `235:326` |
| `㊲-2` | 로딩 (주간 헤더 유지 · 카드 스켈레톤) | `285:393` |
| `㊲-3` | 오류 (`다시 시도`) | `285:473` |
| `㊲-4` | 스크롤 시 헤더 · 달력 고정 | `393:1035` |
| `㊲-5` | 오늘 메모 없음 (`📝 메모 남기기`) | `592:622` |
| `㊲-6` | 메모 작성 · 수정 시트 | `592:816` |
| `㊲-7` | 오늘 메모 미리보기 | `592:917` |
| `㊲-8` | 메모 비운 채 저장 안내 | `595:702` |
| `㊲-9` | 급식 기록 실패 스낵바 | `631:680` |
| `㊲-10` | 과거 날짜의 삭제된 밥자리 `삭제` 배지 | `662:844` |
| `㊲-11` | 이웃 대리 급식 `🤝 HH:MM 이웃이 급식했어요` | `718:752` |
| `㊳` | 과거 날짜 | `175:460` |
| `㊳-1` / `㊳-2` | 그날 밥자리 0개 (`🍚 이 날은 돌보던 밥자리가 없었어요`) | `232:322` / `234:324` |
| `㊳-3` / `㊳-4` | 과거 메모 미리보기 / 읽기 전용 시트 | `592:716` / `592:1020` |
| `㊴` | 월간 달력 시트 (범위 밖 `#B0B3BA`) | `175:670` |
| `㊵` | 미래 날짜 | `175:560` |
| `㊶` | 밥자리를 한 번도 안 만듦 (`+` 버튼 → C의 `㊷`) | `175:956` |

### 4.2 급식 SOS (`11 구역`)

| 화면 | 이름 | Figma |
|---|---|---|
| `⑪` / `⑪-2` | SOS 작성 / 입력 · 오류 상태 | `84:2` / `216:322` |
| `⑫` | 날짜 선택 달력 시트 (월요일 시작) | `84:84` / `712:759` |
| `⑬` | 시간대 선택 | `87:2` |
| `⑭` / `⑮` | 작성 검증 · 전송 직전 | `84:43` / `86:2` |
| `⑦-1` / `⑧-2` | 요청자 관리 (`OPEN` / `ACCEPTED`) | `327:447` / `327:479` |
| `⑯` / `⑯-1` | 요청자 마감 모달 (`OPEN` / `ACCEPTED`) | `330:453` / `329:451` |
| `⑰` / `⑰-1` | 이웃 수락 대기 / 포기 후 스낵바 `인계를 포기했어요.` | `84:297` / `162:236` |
| `⑱` / `⑱-1` | 수락 확정 진행 | `84:325` / `151:311` |
| `⑲` | 수락자 진행 (`급식 완료하기` · `인계 포기하기`) | `84:353` |
| `⑲-1` | 포기 확인 모달 (중립 `#2A3038`) | `161:236` |
| `⑲-2` | 완료 취소 후 + 스낵바 `급식 완료를 취소했어요.` | `162:268` |
| `⑳` | 완료된 SOS (`완료 취소하기`) | `89:2` |
| `⑳-1` | 완료 취소 확인 모달 (중립) | `161:275` |
| `⑳-2` | 새 SOS가 있어 완료 취소 불가 | `183:314` |
| `㉑` | 동시 수락 실패 후 `ACCEPTED`로 새로고침 | `84:381` |
| `㉑-1` | 마감 · 만료 · 삭제된 요청 수락 실패 | `341:451` |
| `㊱` | 밥자리 삭제로 마감 안내 | `170:254` |
| `㊱-1` | 운영자 조치로 마감 안내 | `667:728` |

> 밥자리 상세(`⑥`~`⑩-2`)는 C 화면이에요. 그 아래 버튼이 D의 SOS 화면으로 보내요.

### 4.3 승급 (`04 · 06~08 구역`)

| 흐름 | 화면 | Figma |
|---|---|---|
| 집사 돌봄 탭 안내 | `㉔` (승급 A / B 입구) | `96:115` |
| 위저드 Step 0 (비로그인만) | 로그인 | `722:758` |
| 위저드 Step 1 | 연대 안내 (체크박스 없는 한 번 탭 동의) | `79:2` |
| 위저드 Step 2 | 활동 동네 설정 (C의 `NeighborhoodSearch`) | `94:2`, `79:24`, `92:119` |
| 위저드 Step 3 | 초대 코드 입력 (기본 / 실패 / 성공) | `80:2`, `80:23`, `80:44` |
| 위저드 Step 4 | 최종 확인 · 승급 완료 | `79:72` |
| 승급 A | 초대 코드 승급 `㉕`~`㉛` | `98:3`, `98:25`, `98:50`, `98:75`(코드 입력), `98:96`(코드 실패), `98:117`, `98:142` / `104:2`(완료: 동네 1곳 / 2곳) |
| 승급 B Step 1 | 안내 | `99:3` |
| 승급 B Step 2 | 활동 동네 | `99:25` / `99:50` |
| 승급 B Step 3 | 사진 · 소개 | `99:75`, `99:110`, `101:2`, `309:401`, `309:452` |
| 승급 B 접수 완료 | 동네 1곳 / 2곳 | `99:149` / `103:2` |

> 운영자 심사 화면 `A2`는 E가 만들어요(§6.17).

---

## 5. 데이터

### 5.1 테이블 관계

```mermaid
erDiagram
    feeding_spots ||--o{ care_logs : "날짜별 급식 (하루 1)"
    feeding_spots ||--o{ care_memos : "날짜별 메모 (하루 1)"
    feeding_spots ||--o{ feeding_sos : "급식 SOS"
    users ||--o{ feeding_sos : "요청 · 수락"
    users ||--o{ guardian_applications : "승급 B 신청"
    guardian_applications ||--o{ guardian_application_images : "증빙 사진 1~5"
    guardian_applications ||--o{ guardian_application_neighborhoods : "희망 동네 1~2"
```

> `feeding_spots` · `users`는 다른 담당 테이블이에요(읽기만).

### 5.2 돌봄 일지 테이블

| 테이블 | 컬럼 | 제약 · 주의 |
|---|---|---|
| `care_logs` | `id`, `spot_id`, `care_date(DATE)`, `fed_by_type(OWNER·SOS_NEIGHBOR)`, `fed_by_user_id`, `fed_at` | **`UNIQUE(spot_id, care_date)`** — 하루 1개. 해제하면 **물리 삭제** |
| `care_memos` | `id`, `spot_id`, `author_id`, `memo_date(DATE)`, `content(200)`, `created_at`, `updated_at` | **`UNIQUE(spot_id, memo_date)`**. 0자 저장하면 **물리 삭제** |

### 5.3 `feeding_sos`

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | BIGINT | |
| `spot_id` | BIGINT | 밥자리 (C). 밥자리는 소프트 삭제라 항상 남아 있음 |
| `requester_id` | BIGINT | 요청자 = 밥자리 작성자 |
| `target_date` | DATE | 대상일 (오늘 ~ 다음 주 일요일) |
| `time_slot` | VARCHAR | `MORNING` · `AFTERNOON` · `EVENING` · `ANY` |
| `memo` | VARCHAR(200) | 10~200자 |
| `status` | VARCHAR | `OPEN` · `ACCEPTED` · `COMPLETED` · `CLOSED` · `EXPIRED` |
| `close_reason` | VARCHAR | `CLOSED`일 때만: `OWNER_CLOSED` · `SPOT_DELETED` · `ADMIN_ACTION` |
| `accepted_by_user_id` · `accepted_at` | | 수락자 · 수락 시각 (포기하면 `NULL`) |
| `completed_at` · `closed_at` | | |
| `time_slot_notified_at` | TIMESTAMPTZ | Cron ① 알림을 보낸 시각 (중복 방지) |
| `created_at` | | |

| 인덱스 | 이유 |
|---|---|
| `UNIQUE (spot_id) WHERE status IN ('OPEN','ACCEPTED')` (`uq_feeding_sos_active_per_spot`) | **밥자리당 활성 SOS 1개**를 DB가 보장. 날짜가 달라도 1개 |
| `INDEX (status, target_date)` | Cron ① · ② 조회 |
| `INDEX (requester_id, status)` · `INDEX (accepted_by_user_id, status)` | 정지 · 탈퇴 때 그 사람의 SOS 찾기 |

### 5.4 SOS 상태 변화 — D의 핵심

```mermaid
stateDiagram-v2
    [*] --> OPEN: 요청자 작성 ⑪<br/>+ 3km 이웃 알림
    OPEN --> ACCEPTED: 이웃 수락<br/>(SOS_ACCEPTED → 요청자)
    ACCEPTED --> OPEN: 수락자 포기 · 수락자 정지 · 수락자 탈퇴<br/>(SOS_REOPENED → 요청자)
    ACCEPTED --> COMPLETED: 수락자 급식 완료<br/>(SOS_COMPLETED → 요청자)
    COMPLETED --> ACCEPTED: 수락자 완료 취소 (자정 전)<br/>(SOS_CORRECTED → 요청자)
    OPEN --> CLOSED: 요청자 마감 · 밥자리 삭제 · 운영자 조치 · 요청자 정지
    ACCEPTED --> CLOSED: 요청자 마감 · 밥자리 삭제 · 운영자 조치 · 요청자 정지<br/>(SOS_CLOSED → 수락자)
    OPEN --> EXPIRED: 대상일 자정 지남 (Cron ②)
    ACCEPTED --> EXPIRED: 대상일 자정 지남 (Cron ②)<br/>(SOS_EXPIRED → 요청자)
    COMPLETED --> [*]
    CLOSED --> [*]
    EXPIRED --> [*]
```

| 상태 | 뜻 | 활성? |
|---|---|---|
| `OPEN` | 수락 기다리는 중 | ✅ |
| `ACCEPTED` | 누군가 맡음 | ✅ |
| `COMPLETED` | 급식 완료 | ❌ (자정 전엔 완료 취소로 `ACCEPTED`로 돌아갈 수 있음) |
| `CLOSED` | 마감 (이유 3가지) | ❌ |
| `EXPIRED` | 자정까지 완료 안 됨 | ❌ |

### 5.5 승급 B 테이블

| 테이블 | 컬럼 | 제약 · 주의 |
|---|---|---|
| `guardian_applications` | `id`, `user_id`, `intro(200)`, `status(PENDING·APPROVED·REJECTED)`, `reviewed_by_admin_id`, `reviewed_at`, `created_at` | `UNIQUE(user_id) WHERE status = 'PENDING'` → 한 사람이 심사 중 신청을 2개 가질 수 없음 |
| `guardian_application_images` | `id`, `application_id`, `image_url`(**S3 키**), `sort_order(1~5)` | 비공개 버킷 |
| `guardian_application_neighborhoods` | `id`, `application_id`, `slot(1·2)`, `region_code`, `region_name`, `lat`, `lng` | `UNIQUE(application_id, slot)`, `UNIQUE(application_id, region_code)`. ⚠️ **승인 전에는 `user_neighborhoods`(C)에 넣지 않아요** |

---

## 6. 기능별 정책

> **📅 돌봄 일지 — §6.1 ~ §6.5**

### 6.1 달력 (`㊲`, `㊴`) · `MonthCalendar`

```mermaid
flowchart LR
    subgraph RANGE["탐색할 수 있는 날짜"]
        P["과거 끝:<br/>내 첫 밥자리 생성일이 속한 주의 월요일<br/>(삭제된 밥자리 포함)"] --- T["오늘 (KST)"] --- F["미래 끝:<br/>다음 주 일요일"]
    end
```

| 규칙 | 내용 |
|---|---|
| 처음 들어오면 | 항상 **오늘(KST)** 선택 |
| 요일 순서 | `월 화 수 목 금 토 일` (주간 줄 · 월간 시트 모두) |
| 위쪽 `YYYY년 M월` | **선택한 날짜** 기준 |
| 주 이동 (`<` `>`) | 같은 요일을 유지한 채 한 주씩 |
| 주황 점 | 그날 **내 밥자리 중 급식 기록이 1개 이상** (`OWNER` · `SOS_NEIGHBOR` 모두) |
| 범위 밖 날짜 | 회색 `#B0B3BA` + 탭 안 됨 |
| 스크롤 | 헤더 + 주간 줄 고정(`㊲-4`) |
| 로딩 · 오류 | `㊲-2`(주간 헤더는 보이고 카드만 스켈레톤) · `㊲-3` |
| 달력 UI | 라이브러리 없이 직접 구현 (`dayjs` + `isoWeek`). **`MonthCalendar` 하나를 돌봄 탭 `㊴`과 SOS 날짜 시트 `⑫`가 같이 써요**(둘 다 D) |

### 6.2 날짜별 밥자리 목록

```sql
-- 선택한 날짜 D(KST)에 "그날 존재했던" 내 밥자리 (C의 테이블을 읽기만)
WHERE author_id = $1
  AND (created_at AT TIME ZONE 'Asia/Seoul')::date <= $2
  AND (deleted_at IS NULL OR (deleted_at AT TIME ZONE 'Asia/Seoul')::date > $2)
```

| 상황 | 화면 |
|---|---|
| 밥자리를 **한 번도** 만든 적 없음 | `㊶` (`+ 밥자리 추가하기` → C의 `㊷`) |
| 만든 적은 있는데 그날엔 0개 | `㊳-1` / `㊳-2` `🍚 이 날은 돌보던 밥자리가 없었어요` (추가 버튼 **없음**) |
| 과거 날짜에 지금은 삭제된 밥자리 | 별칭 왼쪽 위 `삭제` 배지(`㊲-10`) |
| 밥자리 카드를 누르면 | C의 밥자리 상세 `⑥` |

> 이 구분을 위해 `GET /care-logs` 응답에 `hasEverCreatedSpot`(삭제 포함 한 번이라도 만들었나)을 넣어요.

### 6.3 오늘 급식 기록 (`care_logs`)

```mermaid
stateDiagram-v2
    [*] --> 기록없음
    기록없음 --> 내가급식: 🥣 급식 기록하기 (OWNER, 누적 +1)
    내가급식 --> 기록없음: ✅ HH:MM 급식 완료 다시 탭 (확인 없이 삭제, 누적 -1)
    기록없음 --> 이웃급식: 이웃이 SOS 완료 (SOS_NEIGHBOR, 누적 +1)
    이웃급식 --> 기록없음: 이웃이 완료 취소 (누적 -1)
    note right of 이웃급식
        🤝 HH:MM 이웃이 급식했어요
        회색 · 읽기 전용 (작성자가 못 누름)
    end note
```

| 버튼 | 상태 |
|---|---|
| `🥣 급식 기록하기` | 그날 기록 없음 |
| `✅ HH:MM 급식 완료` | `OWNER` 기록 (다시 누르면 해제) |
| `🤝 HH:MM 이웃이 급식했어요` (`㊲-11`) | `SOS_NEIGHBOR` 기록, 회색 · **누를 수 없음** |

| 규칙 | 내용 |
|---|---|
| 조작 가능 날짜 | **오늘만**. 과거 · 미래는 보기만 |
| 해제 | 확인 모달 · 되돌리기 스낵바 없이 **즉시 삭제** |
| 하루 1개 | `UNIQUE(spot_id, care_date)` + `ON CONFLICT` |
| 누적 급식 수 | 기록이 **새로 생기면** C `changeFeedCount(+1)`, **지워지면** `changeFeedCount(-1)` — 같은 트랜잭션 |
| `OWNER` 우선 | 작성자가 먼저 기록했으면, 나중에 SOS가 완료돼도 `OWNER` 기록 유지 + 수 증가 없음 |
| 이웃 기록 해제 | 작성자는 `SOS_NEIGHBOR` 기록을 **지울 수 없음** (API가 거절) |
| 연타 | 요청 중 추가 탭 무시 |
| 실패 | 이전 상태로 되돌리고 스낵바 `급식 기록을 하지 못했어요. 다시 시도해 주세요.` (`㊲-9`) |
| 프론트 | TanStack Query 낙관적 업데이트 |

```sql
-- 이웃 기록 넣기 (OWNER 우선) — D 내부 함수 upsertNeighborLog
INSERT INTO care_logs (spot_id, care_date, fed_by_type, fed_by_user_id, fed_at)
VALUES ($1, $2, 'SOS_NEIGHBOR', $3, NOW())
ON CONFLICT (spot_id, care_date) DO NOTHING
RETURNING id;
-- 행이 반환되면(새로 생겼으면) C changeFeedCount(tx, spotId, +1)
```

### 6.4 돌봄 메모 (`care_memos`)

| 날짜 | 메모 없을 때 | 메모 있을 때 |
|---|---|---|
| 오늘 | `📝 메모 남기기`(`㊲-5`) → 시트 `㊲-6` | 미리보기 `㊲-7` → 눌러서 수정 |
| 과거 | **메모 줄 숨김** | 미리보기 `㊳-3` → 읽기 전용 시트 `㊳-4` |
| 미래 | 메모 줄 없음 | — |

| 규칙 | 내용 |
|---|---|
| 개수 · 길이 | 하루 · 밥자리당 1개, 최대 200자 |
| 급식 기록과 관계 | **독립** (급식 안 해도 메모 가능) |
| 0자로 저장 | 행 **삭제** (`㊲-8` `비운 채 저장하면...` 안내) |
| 저장 버튼 활성 | 💡 내용이 처음과 달라졌을 때만 |
| 실패 | `메모를 저장하지 못했어요. 다시 시도해 주세요.` |

### 6.5 자정이 지났을 때 (✅ 2026.12.02 확정 — 엄격 차단)

```mermaid
sequenceDiagram
    actor U as 사용자
    participant W as 웹
    participant S as 서버

    Note over U,W: 23:58 돌봄 탭(12월 3일)을 열어 둠
    Note over S: 00:00 KST — 서버의 오늘이 12월 4일이 됨
    U->>W: 00:01 급식 기록 탭
    W->>S: POST care-log (targetDate = 2026-12-03)
    S->>S: targetDate ≠ 오늘(12-04)
    S-->>W: 400 DATE_CHANGED
    W->>U: 스낵바로 날짜가 바뀌었다고 안내
    W->>S: 돌봄 탭을 새 오늘(12-04)로 다시 조회
```

| 규칙 | 내용 |
|---|---|
| 대상 | 급식 기록 추가 · 해제, 돌봄 메모 저장 |
| 요청에 담는 값 | `targetDate` (화면이 생각하는 오늘) |
| 서버 판단 | `targetDate !== 서버 KST 오늘`이면 **유예 없이** `400` |
| 프론트 | 스낵바 안내 + 돌봄 탭을 새 오늘로 즉시 새로고침 |

💡 **제안 — 팀 확인 필요**: 오류 코드 `DATE_CHANGED`, 스낵바 문구 `날짜가 바뀌었어요. 오늘 기록을 다시 확인해 주세요.`를 제안해요(정해진 문구가 없어요).

> **🚨 급식 SOS — §6.6 ~ §6.12**

### 6.6 SOS 작성 (`⑪`~`⑮`)

| 항목 | 규칙 |
|---|---|
| 들어오는 곳 | C의 밥자리 상세 `⑥`의 `부재 중 급식 SOS 요청하기` (활성 SOS가 없고 숨김이 아닐 때만 보임) |
| 날짜 (`⑫`) | **오늘(KST) ~ 다음 주 일요일**, 월요일 시작 달력(`MonthCalendar`) |
| 시간대 (`⑬`) | `MORNING` 06~12 · `AFTERNOON` 12~18 · `EVENING` 18~24 · `ANY` 상관없음(00~06 포함) |
| 오늘을 고르면 | 이미 끝난 시간대는 비활성. 남은 시간대가 하나도 없으면 `오늘` 칩 자체를 비활성 |
| 메모 | **10~200자** 필수 |
| 밥자리당 | 활성 SOS **1개**. 날짜가 달라도 새로 못 만듦 |

```mermaid
flowchart TD
    A["POST /feeding-spots/:spotId/sos"] --> B{"내 밥자리 · 삭제 아님 · 숨김 아님?<br/>(C 테이블 읽기)"}
    B -- "아니요" --> X1["404 / 403"]
    B -- "예" --> C{"날짜가 오늘 ~ 다음 주 일요일?"}
    C -- "아니요" --> X2["400"]
    C -- "예" --> D{"오늘이면 그 시간대가 아직 안 끝났나?"}
    D -- "끝남" --> X3["400 이미 지난 시간대예요."]
    D -- "안 끝남" --> E["INSERT feeding_sos (OPEN)"]
    E -- "부분 유니크 위반" --> X4["409 이미 진행 중인 SOS가 있어요"]
    E -- "성공" --> F["커밋"]
    F --> G["C findGuardianIdsWithin(밥자리 좌표, 3km, 요청자 제외)<br/>→ 🚨 급식 SOS 알림"]
```

| 알림 규칙 | 내용 |
|---|---|
| 받는 사람 | 밥자리에서 **3km 안에 활동 동네가 있는 수호집사**, 요청자 제외 |
| 0명 | 오류 없이 성공 |
| 한 번 보낸 알림 | 나중에 마감 · 만료돼도 **취소 · 회수하지 않음** |

⚠️ 폼을 오래 열어 두면 시간대가 지날 수 있어요. 프론트 비활성만 믿지 말고 **서버가 다시 검사**해요.

💡 **제안 — 팀 확인 필요**: SOS 생성 알림의 `type`이 알림 12종에 없어요. **`SOS_CREATED`(제목 예: `🚨 근처 밥자리에 급식 SOS가 왔어요`, 이동 → `⑰`)를 13번째로 추가**하는 것을 제안해요. A의 알림 이동 표도 함께 갱신해야 해요.

### 6.7 요청자 관리 · 마감 (`⑦-1`, `⑧-2`, `⑯`, `⑯-1`)

| 규칙 | 내용 |
|---|---|
| 마감 버튼 | 연회색 `급식 SOS 마감하기` → `⑯`(OPEN) / `⑯-1`(ACCEPTED) 모달 |
| 상태 재확인 | 요청에 `expectedStatus`(화면이 알던 상태)를 넣고, DB 상태와 다르면 `409` → 모달 닫고 새로고침 + `상태가 바뀌었어요. 다시 확인해 주세요.` |
| 처리 | `status = 'CLOSED'`, `close_reason = 'OWNER_CLOSED'`, `closed_at = NOW()` |
| 알림 | 이전 상태가 `ACCEPTED`였으면 수락자에게 `SOS_CLOSED` `🍚 급식 SOS가 마감됐어요` |
| 끝나면 | 밥자리 상세 `⑥` + 스낵바 `요청을 마감했어요.` |

```sql
UPDATE feeding_sos
SET status = 'CLOSED', close_reason = 'OWNER_CLOSED', closed_at = NOW()
WHERE id = $1 AND requester_id = $2 AND status = $3   -- $3 = expectedStatus
RETURNING accepted_by_user_id;
-- 0행 → 409
```

### 6.8 이웃 수락 (`⑰`, `⑱`, `㉑`, `㉑-1`)

```mermaid
flowchart TD
    A["POST /feeding-sos/:id/accept"] --> B{"내가 요청자?"}
    B -- "예" --> X0["403 (본인 수락 불가)"]
    B -- "아니요" --> C["UPDATE ... SET ACCEPTED WHERE id = ? AND status = OPEN"]
    C -- "1행" --> OK["성공 → 요청자에게 SOS_ACCEPTED → ⑱"]
    C -- "0행" --> D{"지금 상태는?"}
    D -- "ACCEPTED (남이 먼저)" --> R1["409 → ㉑ ACCEPTED 화면으로 새로고침"]
    D -- "CLOSED SPOT_DELETED" --> R2["㉑-1 밥자리가 삭제되어 마감된 요청이에요."]
    D -- "CLOSED 기타 · EXPIRED" --> R3["㉑-1 이미 마감된 요청이에요."]
```

```sql
-- 동시에 두 명이 눌러도 한 명만 성공
UPDATE feeding_sos
SET status = 'ACCEPTED', accepted_by_user_id = $1, accepted_at = NOW()
WHERE id = $2 AND status = 'OPEN'
RETURNING *;
```

| 규칙 | 내용 |
|---|---|
| 접근 | C `canView` 통과한 이웃만 (아니면 `404`) |
| 제목 줄 | `닉네임 님의 급식 SOS 요청` — 길어도 잘리지 않고 **자연스럽게 줄바꿈** |
| 알림 문구 | 닉네임 넣지 않음 |
| 수락 시점 | 💡 대상일 전에도 수락 가능 (제안 — 미리 맡아 두기) |

### 6.9 수락자: 포기 · 완료 · 완료 취소 (`⑲`, `⑳`)

> 모두 **대상일 자정(24:00 KST) 전까지**, 횟수 제한 없이 가능해요. 자정이 지나면 서버가 `이미 마감된 요청이에요.`로 거절해요.

| 동작 | 확인 모달 | 상태 변화 | 급식 기록 · 누적 수 | 알림 → 요청자 | 화면 |
|---|---|---|---|---|---|
| **인계 포기** `⑲-1` | 중립 `#2A3038` | `ACCEPTED → OPEN`, 수락자 · 수락 시각 `NULL` | — | `SOS_REOPENED` `🚨 급식 SOS가 다시 열렸어요` (**주변 이웃에게 다시 알리지 않음**) | 같은 화면이 `⑰`로 + 스낵바 `인계를 포기했어요.` (`⑰-1`) |
| **급식 완료** `⑲` | **없음 (바로 처리)** | `ACCEPTED → COMPLETED`, `completed_at` | 그날 기록이 없을 때만 `SOS_NEIGHBOR` 추가 + C `changeFeedCount(+1)`. `OWNER` 기록이 있으면 그대로 | `SOS_COMPLETED` `✅ 급식이 완료됐어요` | `⑳` |
| **완료 취소** `⑳-1` | 중립 `#2A3038` | `COMPLETED → ACCEPTED` | `SOS_NEIGHBOR`였을 때만 삭제 + C `changeFeedCount(-1)` | `SOS_CORRECTED` `🔄 급식 완료 기록이 정정됐어요` | `⑲` + 스낵바 `급식 완료를 취소했어요.` (`⑲-2`) |

#### 완료 취소가 막히는 경우 (`⑳-2`)

```mermaid
flowchart TD
    A["완료 취소 요청"] --> B{"자정 전?"}
    B -- "아니요" --> X1["400 이미 마감된 요청이에요."]
    B -- "예" --> C{"같은 밥자리에 새 활성 SOS(OPEN/ACCEPTED)가 있나?"}
    C -- "예" --> X2["⑳-2 이미 새 SOS가 등록되어 취소할 수 없어요."]
    C -- "아니요" --> D["COMPLETED → ACCEPTED + 급식 기록 정리 + SOS_CORRECTED"]
```

> 왜 막나요? 완료된 SOS가 `ACCEPTED`로 돌아가면 "밥자리당 활성 SOS 1개" 규칙과 부딪혀요. DB 부분 유니크 인덱스도 막아 주지만, 사용자에게는 `⑳-2`로 안내해요.

💡 **제안 — 팀 확인 필요**: **급식 완료는 대상일 당일에만** 누를 수 있게 하는 것을 제안해요. 지금 규칙("자정 전까지")만으로는 다음 주 SOS를 오늘 완료할 수 있고, 그러면 급식 기록이 미래 날짜(`target_date`)에 생겨요. 수락 · 포기는 대상일 전에도 가능하게 둬요.

### 6.10 Cron ② 직전의 경합 방어

| 위험 | 방어 |
|---|---|
| 00:00:02에 수락자가 `완료` 요청, Cron ②는 00:05에 돎 | 포기 · 완료 · 완료 취소 API가 **직접** `target_date < 오늘(KST)`이면 거절 |

```sql
-- 완료 API 예
UPDATE feeding_sos
SET status = 'COMPLETED', completed_at = NOW()
WHERE id = $1
  AND accepted_by_user_id = $2
  AND status = 'ACCEPTED'
  AND target_date >= (NOW() AT TIME ZONE 'Asia/Seoul')::date
RETURNING spot_id, target_date, requester_id;
-- 0행이면 지금 상태를 보고 400(자정 지남) 또는 409
```

### 6.11 SOS 상세를 볼 수 있는 사람 (`GET /feeding-sos/:id`)

| 보는 사람 · 상태 | 결과 |
|---|---|
| 요청자 | `⑦-1` / `⑧-2` (마감 · 완료 후에도 결과 화면) |
| 이웃 (C `canView` 통과), `OPEN` | `⑰` |
| 이웃, 남이 `ACCEPTED` | `㉑` 모양 |
| **수락자**, `ACCEPTED` | `⑲` — **동네를 바꿔 3km 밖이 되어도 자정 전까지 허용** (D의 예외) |
| 수락자, `COMPLETED` (자정 전) | `⑳` |
| `close_reason = SPOT_DELETED` | `㊱` |
| `close_reason = ADMIN_ACTION` | `㊱-1` `밥자리를 더 이상 볼 수 없어 마감된 요청이에요.` |
| `EXPIRED`, 3km 밖(예외 아님), 남의 `OWNER_CLOSED` | `㉟` |
| **예외**: 요청자가 `SOS_EXPIRED` 알림을 눌러 들어옴 | 밥자리 상세 `⑥` (알림 `target_type = 'SPOT'`) |

### 6.12 밥자리 화면용 SOS 정보 — `SosService.getSpotSosView(viewer, spotId)` (✅ 2026.12.04)

> C의 밥자리 상세 `⑥`~`⑩-2` 아래쪽 버튼은 SOS 상태에 따라 달라져요. "내가 수락했나", "오늘 내가 완료했고 자정 전인가" 같은 판단은 D만 알고 있어서 **D가 읽기 전용 함수로 제공**해요. C는 이 결과로만 분기해요.

| 돌려주는 `view` | 조건 |
|---|---|
| `OWNER_HIDDEN` | 보는 사람이 작성자 · 밥자리가 운영자 숨김 |
| `OWNER_NO_SOS` / `OWNER_OPEN` / `OWNER_ACCEPTED` | 작성자 · 활성 SOS 없음 / `OPEN` / `ACCEPTED` |
| `NEIGHBOR_OPEN` | 이웃 · `OPEN` |
| `NEIGHBOR_MINE_ACCEPTED` | 이웃 · 내가 수락한 `ACCEPTED` |
| `NEIGHBOR_MINE_COMPLETED` | 이웃 · **오늘(KST)** 내가 완료한 `COMPLETED` |
| `NEIGHBOR_OTHER` | 이웃 · 남이 수락 · 완료 |
| `NEIGHBOR_NO_SOS` | 이웃 · 활성 SOS 없음 |

| 함께 돌려주는 값 | `sos: { id, status, targetDate, timeSlot } \| null` |
|---|---|

> **🌿 수호집사 승급 — §6.13 ~ §6.17**

### 6.13 승급 전체 지도 · 집사 돌봄 탭 `㉔`

```mermaid
flowchart TD
    S0["⓪ 로그인 화면의<br/>수호집사 인증 시작하기"] --> W0["Step 0 로그인<br/>(비로그인만)"]
    W0 -- "로그인 성공 + returnTo" --> CHK{"이미 수호집사?"}
    CHK -- "예" --> HOME["홈 + 스낵바<br/>이미 수호집사로 활동 중이에요."]
    CHK -- "아니요 (심사 중 포함)" --> W1
    LOGGED["로그인한 집사"] --> W1["Step 1 연대 안내"]
    W1 --> W2["Step 2 활동 동네 1~2곳"]
    W2 --> W3["Step 3 초대 코드"]
    W3 --> W4["Step 4 최종 확인"]
    W4 -- "🌿 수호집사 승급 완료하기" --> DONE["즉시 수호집사"]

    T["㉔ 돌봄 탭 안내"] -- "승급 A" --> A["㉕~㉛ 초대 코드 승급"]
    A --> DONE
    T -- "승급 B" --> B1["Step 1 안내 → Step 2 동네 → Step 3 사진 · 소개"]
    B1 --> B2["접수 완료 (PENDING)"]
    B2 -- "운영자 A2 승인 (E 화면 → D approve)" --> DONE
    B2 -- "운영자 A2 반려 (E 화면 → D reject)" --> REJ["MY3 반려 → 바로 재신청 가능"]
```

| 길 | 어디서 시작 | 결과 | 사용하는 API |
|---|---|---|---|
| 인증 위저드 (Step 0~4) | 로그인 화면의 `수호집사 인증 시작하기` 등 | **즉시** 수호집사 | `POST /guardian/promote-by-code` |
| 승급 A (`㉕`~`㉛`) | 돌봄 탭 `㉔` | **즉시** 수호집사 | `POST /guardian/promote-by-code` |
| 승급 B | 돌봄 탭 `㉔` | 심사 대기 → 운영자 승인 시 수호집사 | `POST /guardian/applications` |

| 집사가 돌봄 탭을 누르면 | 화면 |
|---|---|
| 집사 (신청 없음 · 반려) | `㉔` 안내 + 승급 A / 승급 B 버튼 |
| 집사 (승급 B **심사 중**) | `㉔` 그대로 (승인 전까지 돌봄 기능 없음) |
| 수호집사 | 돌봄 일지 `㊲` |

### 6.14 위저드 공통 규칙

| 상황 | 결과 |
|---|---|
| 진행 표시 | Step 1~4는 `1/4`~`4/4`. **Step 0은 번호 없음** |
| Step 0 문구 | 제목 `로그인하고 수호집사 인증을 시작해요` / 본문 `처음이라면 바로 가입되고, 이미 가입했다면 내 계정으로 이어져요. 로그인하면 바로 1단계로 넘어가요.` / 아래 `TermsNotice`(E) |
| Step 0 로그인 성공 | **홈이 아니라 Step 1**로 (A에 `returnTo` 전달 — 앱 내부 경로만) |
| Step 0에서 로그인 → 이미 수호집사 | 홈 + 스낵바 `이미 수호집사로 활동 중이에요.` |
| 이미 수호집사가 위저드 주소로 직접 들어옴 | 안내 없이 조용히 홈 |
| 승급 B 심사 중인 집사 | **Step 1 진입 허용** (초대 코드를 얻으면 즉시 승급할 수 있게) |
| Step 0의 `✕` | 로그인 화면 `⓪` 또는 직전 화면 |
| Step 1의 `✕` · `<` | 위저드를 닫고 홈 |
| Step 2~4의 `<` | 바로 앞 단계 |
| **어느 단계든 새로고침** | 경고 없이 **Step 1로**, 입력값 모두 사라짐 |
| 입력값 보관 | zustand에 두되 **`persist` 금지** |
| 동네 고르기 | C의 `NeighborhoodSearch` (`mode = 'select-1-or-2'`). 아직 동네가 없으니 14일 거절은 없음 |

### 6.15 승급 A — 초대 코드로 즉시 승급

| 규칙 | 내용 |
|---|---|
| 코드 형식 | `GN-XXXX-XXXX` (영문 · 숫자 8자리). 수호집사 코드와 운영자 코드를 **구분하지 않음** |
| 실패 문구 | **하나로 통일**: `유효하지 않은 코드예요. 다시 확인해 주세요.` (틀림 · 이미 사용 · 회수 · 없음을 구분하지 않음) |
| 틀렸을 때 | 입력한 값을 지우지 않음. **재시도 횟수 제한 없음** |
| 성공 | 아래 트랜잭션 → 완료 화면 `㉛` (동네 1곳 `98:142` / 2곳 `104:2`) |

```mermaid
sequenceDiagram
    participant Dp as D promote-by-code
    participant E as E InviteCodeService
    participant A as A UserService
    participant C as C NeighborhoodService

    Note over Dp: 트랜잭션 시작
    Dp->>E: consume(tx, code, userId)
    alt 0행 (틀림 · 이미 사용 · 회수)
        E-->>Dp: 실패
        Dp-->>Dp: 롤백 → 400 유효하지 않은 코드예요.
    else 1행
        Dp->>A: promote(tx, userId, INVITE_CODE)
        Dp->>C: setInitial(tx, userId, 동네 1~2) - 14일 제한 시작
        Note over Dp: 커밋
        E-->>E: (커밋 후) 수호집사 코드였다면 발급자에게 INVITE_USED
    end
```

| 주의 | 내용 |
|---|---|
| ⚠️ 동시에 두 사람이 같은 코드 | `consume`의 `WHERE status = 'UNUSED'` 조건 덕분에 한 명만 성공 |
| ⚠️ `INVITE_USED` 알림 | E의 `consume` **안에서** 보내요. D는 보내지 않아요 |
| 승급 B 심사 중에 승급 A 성공 | 허용. 나중에 운영자가 그 신청을 승인하려 하면 `approve`가 "이미 수호집사"라 거절 |
| 💡 심사 중 신청은? | 승급 A가 성공하면 그 `PENDING` 신청을 함께 `REJECTED`로 닫을지 정해야 해요. **그대로 두고 `A2` 승인 시 경합 거절**(현재 규칙)을 유지하되, `A2` 목록에 `이미 수호집사` 표시를 제안해요 |

### 6.16 승급 B — 서류 신청

| 단계 | 내용 |
|---|---|
| Step 1 | 안내 |
| Step 2 | 활동 동네 1~2곳 → `guardian_application_neighborhoods`에**만** 저장 |
| Step 3 | 증빙 사진 **1~5장(필수)** + 돌봄 활동 소개 **20~200자(필수)**, 카운터 `(N/200)` |
| 제출 | `PENDING` 신청 생성 → 접수 완료 화면 |

| 상황 | 결과 |
|---|---|
| 이미 `PENDING` 신청이 있는데 승급 B로 다시 들어옴 | 입력 폼 대신 **접수 완료 화면** (`99:149` / `103:2`) |
| 동시에 두 번 제출 | DB 부분 유니크(`WHERE status = 'PENDING'`)가 하나만 허용 |
| 반려된 뒤 | **쿨타임 없이** 바로 다시 신청. 반려 사유는 보여 주지 않음 |
| 심사 결과 | `PROMOTION_RESULT` 알림 `🌿 수호집사 승급 심사가 끝났어요` → MY 홈 |

| 증빙 사진 (B의 `PhotoUploader`, 최대 5장) | 내용 |
|---|---|
| 형식 | JPG · PNG · WebP · HEIC, 원본 20MB 이하 |
| 받을 수 없는 사진 | 그 사진만 건너뛰고 스낵바 (나머지는 올림) |
| 5장 넘게 선택 | 앞의 5장만, 안내 없이 |
| 업로드 중 · 실패 | 사진마다 스피너 / 그 사진을 목록에서 빼고 `사진을 올리지 못했어요. 다시 시도해 주세요.` |
| 저장 | **비공개 버킷**, E의 `A2-1`에서만 B의 `sign`으로 서명 URL |

### 6.17 승급 심사 처리 — `GuardianApplicationService.approve` · `reject` (✅ 2026.12.04)

> 어드민 `A2` **화면 · 목록 · 상세 API**는 E가 만들어요. 하지만 신청서 테이블의 주인은 D라서, **상태를 바꾸는 일은 D의 함수**로만 해요. E는 승인 · 반려 버튼에서 이 함수를 부르기만 해요.

```mermaid
flowchart TD
    A["E A2 승인 버튼 → D approve(tx, applicationId, adminId)"] --> B{"신청 PENDING?<br/>사용자 ACTIVE?<br/>사용자 역할 BUTLER?"}
    B -- "하나라도 아니요" --> X["409 이미 처리되었거나 상태가 바뀐 신청이에요."]
    B -- "모두 예" --> C["신청 status APPROVED, reviewed_by_admin_id, reviewed_at"]
    C --> D["C setInitial<br/>신청 동네 1~2곳 복사 + 14일 제한"]
    D --> E["A promote(EVIDENCE)"]
    E --> F["커밋 후 PROMOTION_RESULT 알림 (D)"]
```

| 경합 상황 | 결과 |
|---|---|
| 다른 운영자가 먼저 처리 | `409` `이미 처리되었거나 상태가 바뀐 신청이에요.` |
| 심사 중 사용자가 승급 A로 이미 수호집사 | 같은 문구로 거절 |
| 심사 중 사용자가 탈퇴 · 정지 | 같은 문구로 거절 |

| `reject(tx, applicationId, adminId)` | 내용 |
|---|---|
| 처리 | `status = 'REJECTED'`, `reviewed_by_admin_id`, `reviewed_at` (`WHERE status = 'PENDING'`, 0행이면 409) |
| 알림 | 같은 `PROMOTION_RESULT` (커밋 후, D) |
| 사용자 | `MY3` 반려 콜아웃, 쿨타임 없이 바로 재신청 |

```sql
-- 승인 · 반려의 첫 UPDATE는 항상 상태 조건 (경합 방지)
UPDATE guardian_applications
SET status = 'APPROVED', reviewed_by_admin_id = $1, reviewed_at = NOW()
WHERE id = $2 AND status = 'PENDING';
-- 0행이면 409
```

---

## 7. 어드민

D는 어드민 화면이 없어요. 승급 심사 `A2`는 E의 화면이 D의 `approve` · `reject`(§6.17)를 호출해요. 운영자 정지(`A3`, A)와 콘텐츠 숨김(`A6`, C)은 D의 SOS 함수를 호출해요(§9.1).

---

## 8. API

> 사용자 API 앞에 `/api/v1`. 가드 약어: **M** maintenance · **A** auth · **G** guardian · **S** suspended

### 8.1 급식 SOS (7개) — 가드: M · A · G · S

| # | Method | 주소 | 하는 일 |
|---|---|---|---|
| 1 | POST | `/feeding-spots/:spotId/sos` | SOS 작성 + 3km 이웃 알림 |
| 2 | GET | `/feeding-sos/:sosId` | 상세 (보는 사람 · 상태별 화면 분기) |
| 3 | POST | `/feeding-sos/:sosId/close` | 요청자 마감 (`expectedStatus`) |
| 4 | POST | `/feeding-sos/:sosId/accept` | 이웃 수락 (409 경합) |
| 5 | POST | `/feeding-sos/:sosId/give-up` | 인계 포기 |
| 6 | POST | `/feeding-sos/:sosId/complete` | 급식 완료 |
| 7 | POST | `/feeding-sos/:sosId/cancel-complete` | 완료 취소 |

### 8.2 돌봄 일지 (5개) — 가드: M · A · G · S

| # | Method | 주소 | 하는 일 |
|---|---|---|---|
| 8 | GET | `/care-logs/calendar` | 달력 범위 + 주황 점 날짜 |
| 9 | GET | `/care-logs?date=YYYY-MM-DD` | 그날 밥자리 목록 · 급식 상태 · 메모 · `hasEverCreatedSpot` |
| 10 | POST | `/feeding-spots/:spotId/care-log` | 오늘 급식 기록 (`targetDate` 검사) |
| 11 | DELETE | `/feeding-spots/:spotId/care-log` | 오늘 급식 기록 해제 (`SOS_NEIGHBOR`는 불가) |
| 12 | PUT | `/feeding-spots/:spotId/care-memo` | 오늘 메모 저장 · 수정 · 0자 삭제 |

### 8.3 승급 (3개)

| # | Method | 주소 | 가드 | 하는 일 |
|---|---|---|---|---|
| 13 | POST | `/guardian/promote-by-code` | M, A, S | 초대 코드 승급 (위저드 · 승급 A) |
| 14 | GET | `/guardian/applications/me` | M, A | 내 심사 중 신청 확인 |
| 15 | POST | `/guardian/applications` | M, A, S | 승급 B 신청 |

> 주소가 `/feeding-spots/...`로 시작하는 SOS 작성 · 급식 기록 · 메모 API도 **D의 컨트롤러**예요(밥자리에 딸린 주소일 뿐). C의 `/feeding-spots/:spotId`와 겹치지 않게 경로를 끝까지 써서 등록해요.

### 8.4 요청 · 응답 예시

**`POST /api/v1/feeding-spots/12/sos`**
```json
// 요청
{ "targetDate": "2026-12-04", "timeSlot": "EVENING", "memo": "사료는 문 옆 통에 있어요. 물도 갈아 주세요." }
// 지난 시간대 400
{ "code": "TIME_SLOT_PASSED", "message": "이미 지난 시간대예요." }
```

**`POST /api/v1/feeding-sos/77/accept`** — 남이 먼저 수락
```json
// 409
{ "code": "ALREADY_ACCEPTED", "sos": { "id": 77, "status": "ACCEPTED" } }
```

**`GET /api/v1/care-logs?date=2026-12-03`**
```json
{
  "date": "2026-12-03",
  "hasEverCreatedSpot": true,
  "spots": [
    {
      "spotId": 12, "alias": "연남동 놀이터 뒤", "isDeleted": false,
      "careLog": { "type": "SOS_NEIGHBOR", "fedAt": "2026-12-03T18:40:00+09:00" },
      "memo": { "content": "오늘은 두 마리만 왔어요" }
    }
  ]
}
```

**`POST /api/v1/feeding-spots/12/care-log`**
```json
// 요청
{ "targetDate": "2026-12-03" }
// 자정 지남 400
{ "code": "DATE_CHANGED", "message": "날짜가 바뀌었어요. 오늘 기록을 다시 확인해 주세요." }
```

**`POST /api/v1/guardian/promote-by-code`**
```json
// 요청
{
  "code": "GN-5JRV-3MKC",
  "neighborhoods": [
    { "regionCode": "1144071000", "regionName": "마포구 연남동", "lat": 37.5635, "lng": 126.9235 }
  ]
}
// 실패 400
{ "code": "INVALID_INVITE_CODE", "message": "유효하지 않은 코드예요. 다시 확인해 주세요." }
```

**`POST /api/v1/guardian/applications`**
```json
{
  "intro": "연남동 골목에서 2년째 고양이 세 마리 밥을 챙기고 있어요.",
  "imageKeys": ["private/evidence/42/a.jpg", "private/evidence/42/b.jpg"],
  "neighborhoods": [{ "regionCode": "1144071000", "regionName": "마포구 연남동", "lat": 37.5635, "lng": 126.9235 }]
}
```

---

## 9. 다른 담당과 주고받는 것

### 9.1 D가 만들어 주는 것

| 함수 · 컴포넌트 | 하는 일 | 알림 (커밋 후, 함수 안에서) | 부르는 곳 | 언제 |
|---|---|---|---|---|
| `SosService.closeActiveBySpot(tx, spotId, reason)` | 그 밥자리 활성 SOS를 `CLOSED`(`reason`) | 수락자가 있었으면 `SOS_CLOSED` | C 밥자리 삭제 · C 탈퇴 처리(`SPOT_DELETED`), C `A6`(`ADMIN_ACTION`) | 1주차 스텁 |
| **`SosService.closeActiveByRequester(tx, userId, reason)`** | 그 사람이 **요청한** 활성 SOS를 모두 `CLOSED` | 수락자가 있었던 SOS마다 `SOS_CLOSED` | A `A3` 정지(`ADMIN_ACTION`) | 1주차 스텁 |
| `SosService.reopenByAcceptor(tx, userId)` | 그 사람이 수락 중인 `ACCEPTED`를 모두 `OPEN` | 각 요청자에게 `SOS_REOPENED` | A 탈퇴, A `A3` 정지 | 1주차 스텁 |
| **`SosService.getSpotSosView(viewer, spotId)`** | §6.12 (읽기 전용) | 없음 | C 밥자리 상세 | 3주차 (C 상세와 같은 주) |
| **`CareLogService.removeTodayBySpot(tx, spotId)`** | 그 밥자리의 **오늘(KST)** `care_logs` · `care_memos` 삭제. 반환 `{ removedLog: boolean }` — C가 누적 수를 줄일지 판단 | 없음 | C 밥자리 삭제 · `softDeleteAllByAuthor` | 1주차 스텁 |
| **`GuardianApplicationService.approve(tx, id, adminId)`** · **`reject(tx, id, adminId)`** | §6.17 | `PROMOTION_RESULT` | E `A2` | 1주차 스텁, 5주차 완성 |
| `MonthCalendar` | 월간 달력 (월요일 시작 · 범위 밖 회색) | — | D 자체(`㊴` · `⑫`) | 1주차 |

### 9.2 D가 가져다 쓰는 것

| 이름 | 주인 | 용도 |
|---|---|---|
| 가드 · 우회 로그인 · `afterCommit` · `NotificationService.notify` · `@GraphemeLength` | A | 전체 · 알림 |
| `UserService.promote` | A | 승급 A · 승인 |
| `returnTo` 처리 | A | 위저드 Step 0 |
| `SpotService.canView` | C | SOS 상세 · 수락 |
| `SpotService.changeFeedCount` | C | 급식 기록 · SOS 완료 · 완료 취소 |
| `NeighborhoodService.findGuardianIdsWithin` · `setInitial` | C | SOS 알림 대상 · 승급 |
| `NeighborhoodSearch` | C | 위저드 · 승급 A · 승급 B Step 2 |
| 밥자리 상세 `⑥` · 등록 `㊷` 화면 | C | 돌봄 탭에서 이동 |
| `InviteCodeService.consume` | E | 승급 A |
| `PhotoUploader` · 공용 업로드 | B | 승급 B 증빙 |
| 공통 UI · `TermsNotice` · `countGraphemes` · dayjs KST | E | 전체 |

---

## 10. Cron ① · ②

> 공통: `@nestjs/schedule`, `timeZone: 'Asia/Seoul'`, 매 5분(`*/5 * * * *`). `server` 컨테이너가 **1개**라 한 번만 돌아요 — 늘리면 알림이 중복으로 가요.

### 10.1 Cron ① — 요청한 시간대가 지났는데 완료가 없을 때

| 시간대 | 끝나는 시각 (KST) | 알림 |
|---|---|---|
| `MORNING` | 대상일 12:00 | ✅ |
| `AFTERNOON` | 대상일 18:00 | ✅ |
| `EVENING` | 자정 | ❌ (Cron ② 만료로 처리) |
| `ANY` | — | ❌ |

| 대상 조건 (모두 만족) |
|---|
| `target_date = 오늘(KST)` |
| `status IN ('OPEN','ACCEPTED')` |
| `time_slot IN ('MORNING','AFTERNOON')` 이고 끝나는 시각이 지남 |
| `time_slot_notified_at IS NULL` |
| 그날 그 밥자리에 `care_logs`가 **없음** (작성자가 직접 줬으면 보내지 않음 — D 자기 테이블) |

| 받는 사람 | 제목 | 이동 |
|---|---|---|
| 요청자 | `요청한 시간대가 지났는데 아직 완료 소식이 없어요` | SOS 상세 |
| 수락자 (있으면) | `급식 완료를 알려 주세요` | SOS 상세 |

```sql
-- 보내기 전에 먼저 표시 (중복 방지 — 0행이면 다른 회차가 이미 보냄)
UPDATE feeding_sos SET time_slot_notified_at = NOW()
WHERE id = $1 AND time_slot_notified_at IS NULL
RETURNING requester_id, accepted_by_user_id;
```

### 10.2 Cron ② — 자정 지난 미완료 SOS 만료

```sql
UPDATE feeding_sos
SET status = 'EXPIRED'
WHERE target_date < (NOW() AT TIME ZONE 'Asia/Seoul')::date
  AND status IN ('OPEN', 'ACCEPTED')
RETURNING id, spot_id, requester_id;
```

| 규칙 | 내용 |
|---|---|
| 알림 | **요청자에게만** `SOS_EXPIRED` `⏰ 급식이 완료로 확인되지 않았어요` → 누르면 밥자리 상세 `⑥` |
| 수락자 | 알림 · 불이익 없음 |
| 5분마다 도는 이유 | 배포로 재시작돼 00:00 회차를 놓쳐도 다음 회차에 처리 |

---

## 11. 구현 순서 (7주)

```mermaid
flowchart LR
    subgraph W1["1주차"]
        A["자기 모델 작성 · SOS 상태 머신 설계<br/>SosService · CareLogService ·<br/>GuardianApplicationService 스텁<br/>MonthCalendar"]
    end
    subgraph W2["2주차"]
        B["돌봄 일지: 달력 · 목록 · 급식 기록 ·<br/>메모 · 자정 차단 (시드 데이터로)"]
    end
    subgraph W3["3주차"]
        C["SOS 작성 · 상세 · 수락<br/>getSpotSosView"]
    end
    subgraph W4["4주차"]
        D["SOS 포기 · 완료 · 완료 취소 · 마감"]
    end
    subgraph W5["5주차"]
        E["승급 위저드 · 승급 A · 승급 B<br/>approve · reject (E의 A2와 연결)"]
    end
    subgraph W67["6~7주차"]
        F["Cron ① · ② · 자정 경계 테스트<br/>→ 통합 테스트 · SOS 시나리오"]
    end
    W1 --> W2 --> W3 --> W4 --> W5 --> W67
```

| 주차 | 끝났다는 기준 |
|---|---|
| 1주차 | 남이 부를 함수 시그니처 스텁 배포 (C · A · E가 막히지 않음) |
| 4주차 | 핵심 흐름 1차 완성: SOS |
| 5주차 | 승급 전체 흐름(신청 → E의 `A2` 심사 → 수호집사) |
| 6주차 | Cron ①② 동작, 자정 경계 테스트 통과 |

### 꼭 해 볼 테스트

| 시나리오 | 기대 결과 |
|---|---|
| 두 명이 같은 SOS를 동시에 수락 | 1명만 성공, 다른 1명 `409` |
| 23:59:59에 완료, 00:00:01에 완료 | 앞은 성공, 뒤는 `400` |
| 완료 → 요청자가 새 SOS 생성 → 완료 취소 | `⑳-2` |
| 작성자가 먼저 급식 기록 → SOS 완료 | `OWNER` 유지, 누적 수 그대로 |
| Cron ① 두 번 연속 실행 | 알림 1번만 |
| `MORNING` SOS, 11:59 / 12:05 | 12:05 회차에 알림 |
| 정지된 사람이 수락한 SOS | `OPEN` + 요청자 `SOS_REOPENED` |
| 정지된 사람이 요청한 SOS | `CLOSED`(`ADMIN_ACTION`) + 수락자 `SOS_CLOSED` |
| 23:58에 열어 둔 돌봄 탭에서 00:01에 급식 기록 | `400 DATE_CHANGED` |
| 두 운영자가 같은 신청을 동시에 승인 | 1명만 성공, 다른 1명 `409` |

---

## 12. 완료 체크리스트

| ✔ | 항목 |
|---|---|
| ☐ | 달력: 월요일 시작, KST, 첫 밥자리 주 월요일 ~ 다음 주 일요일, 범위 밖 회색 |
| ☐ | `㊶`(한 번도 없음) vs `㊳-1`(그날 없음) 구분, `삭제` 배지 |
| ☐ | 급식 기록: 오늘만, 즉시 해제, 이웃 기록은 읽기 전용, `OWNER` 우선, 실패 되돌리기, 누적 수는 C 함수로 |
| ☐ | 메모: 0자 저장 = 삭제, 과거 읽기 전용, 미래 없음 |
| ☐ | 자정 넘어 저장 → `400` → 새 오늘로 새로고침 |
| ☐ | SOS: 밥자리당 활성 1개(DB), 날짜 오늘~다음 주 일요일, 지난 시간대 서버 거절, 3km 이웃 알림 |
| ☐ | 동시 수락 `409` → `㉑`, 마감 · 만료 · 삭제 → `㉑-1` |
| ☐ | 포기 `⑰-1`, 완료(모달 없음) + 급식 기록, 완료 취소 + 새 SOS 충돌 `⑳-2` |
| ☐ | 모든 수락자 동작은 자정 전에만, API가 직접 검사 |
| ☐ | 요청자 마감 `expectedStatus` 재확인 |
| ☐ | 상세 접근: `canView` + 수락자 예외 + `㊱` / `㊱-1` / `㉟` / `SOS_EXPIRED → ⑥` |
| ☐ | `getSpotSosView`가 9가지 `view`를 정확히 돌려줌 |
| ☐ | `closeActiveBySpot` · `closeActiveByRequester` · `reopenByAcceptor`: 알림은 함수 안에서 커밋 후 1회 |
| ☐ | `removeTodayBySpot`: 오늘 것만 삭제, `removedLog` 반환 |
| ☐ | 위저드: Step 0 → Step 1, 기승급자 스낵바, 새로고침 → Step 1, 심사 중 진입 허용 |
| ☐ | 초대 코드 승급: 동시 사용 1명만, 실패 문구 1개, 입력 유지, `INVITE_USED`는 D가 안 보냄 |
| ☐ | 승급 B: 동네는 신청 테이블에만, `PENDING` 재진입 → 접수 완료 화면, 반려 후 즉시 재신청 |
| ☐ | `approve` · `reject`: 경합 3종 거절, 승인 시 동네 + 14일 제한, `PROMOTION_RESULT` 1회 |
| ☐ | Cron ①: `MORNING`·`AFTERNOON`만, 급식 기록 있으면 안 보냄, 1회만 / Cron ②: 요청자에게만 |

---

## 13. 자주 하는 실수

| ⚠️ 실수 | 올바른 방법 |
|---|---|
| "오늘"을 UTC로 계산 | `dayjs().tz('Asia/Seoul')` |
| `@Cron`에 `timeZone` 빠뜨림 | `timeZone: 'Asia/Seoul'` |
| 수락을 `SELECT` 후 `UPDATE` | `UPDATE ... WHERE status = 'OPEN'` |
| 자정 검사를 Cron ②에만 맡김 | 수락자 · 급식 기록 API도 직접 검사 |
| `total_feed_count`를 D가 직접 `UPDATE` | C `changeFeedCount` |
| 같은 날 기록을 `SELECT` 후 `INSERT` | `UNIQUE` + `ON CONFLICT` |
| 작성자가 `SOS_NEIGHBOR` 기록을 해제할 수 있음 | API에서 거절 |
| 포기 시 주변 이웃에게 다시 알림 | 요청자에게만 `SOS_REOPENED` |
| Cron ①에서 알림 보낸 뒤 `time_slot_notified_at` 갱신 | **먼저** 조건부 갱신, 성공한 경우만 발송 |
| `EVENING` · `ANY`에도 Cron ① 알림 | `MORNING` · `AFTERNOON`만 |
| 3km 판단을 D가 다시 작성 | C `canView` |
| `INVITE_USED`를 D가 또 보냄 | E `consume` 안에서만 |
| 승급 B 동네를 바로 `user_neighborhoods`에 저장 | 승인(`approve`)에서만 C `setInitial` |
| 승인에서 `SELECT` 후 `UPDATE` (경합) | `UPDATE ... WHERE status = 'PENDING'` 0행이면 409 |
| 위저드 입력을 `localStorage`에 저장 | zustand 메모리만 (`persist` 금지) |
| 승급 후 화면이 집사 그대로 | 성공 직후 `me` 쿼리 무효화 |
| `server`를 2개로 늘림 | 1개 고정 (Cron 중복) |

---

## 14. 팀 확인이 필요한 제안 모음 💡

| # | 내용 | 관련 |
|---|---|---|
| 1 | SOS 생성 알림 종류 `SOS_CREATED` 추가 (지금 12종에 없음) | §6.6 |
| 2 | 대상일 전 수락 허용 | §6.8 |
| 3 | **급식 완료는 대상일 당일에만** | §6.9 |
| 4 | 자정 오류 코드 `DATE_CHANGED` · 스낵바 문구 | §6.5 |
| 5 | 메모 저장 버튼은 내용이 바뀌었을 때만 | §6.4 |
| 6 | 승급 A 성공 시 심사 중 신청 처리 · `A2` 표시 | §6.15 |
