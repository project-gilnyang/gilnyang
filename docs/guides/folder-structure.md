# 폴더 구조 및 코드 소유권

## 모노레포

```text
apps/
  web/       사용자용 Next.js 앱
  admin/     관리자용 Next.js 앱
  server/    NestJS API 서버 및 Prisma 스키마
packages/
  ui/        담당 E의 공용 React UI
  map/       담당 C의 지도 컴포넌트(사용자 앱·어드민 공용, 뼈대 E)
  cat-card/  담당 B의 냥이 카드 컴포넌트(사용자 앱·어드민 공용, 뼈대 E)
  theme/     담당 E의 공용 디자인 토큰
  api/       OpenAPI 원본과 Orval 생성 클라이언트
  shared/    앱·서버가 합의해 공유하는 범용 코드
infra/       배포 및 클라우드 구성의 작업 영역
docs/        정책, ERD, 개발 가이드, 약관 작업 공간
```

`docs/` 안에는 정책 원문(`policies/`), ERD(`gilnyang_erd.md`), 개발 가이드(`guides/`)와 약관 작업 공간(`legal/`, E)이 있다. `legal/`은 이용약관·개인정보 처리방침의 데이터 목록·결정 사항·초안·법률 검토 기록을 두는 작업 문서이며 정책 원문을 대신하지 않는다. 사용자에게 보이는 확정 문구는 web `features/legal/content/`에만 둔다(2026-12-22).

현재 pnpm Workspace glob은 `apps/*`, `packages/*`다. `infra`와 `docs`는 별도 Workspace가 아니다. 폴더가 존재한다는 사실은 앱이나 인프라 구현이 완료되었음을 뜻하지 않는다.

## 앱 내부 구성

- `apps/web/src/app`의 두 Route Group은 URL에 포함되지 않는다. 위저드 단계·바텀시트·모달·카드 오버레이는 별도 URL을 만들지 않는다. 기존 세부 URL의 팀 확인 상태는 유지한다.
  - 루트 `layout.tsx`에서 테마·글꼴·메타데이터·AppProviders를 유지한다. `error.tsx`·`loading.tsx`·`not-found.tsx`는 하위 AppLayout 적용이 보장되지 않는다. `healthz/`·`manifest.ts`·`robots.ts`·`sitemap.ts`도 루트에 둔다.
  - `(app)/layout.tsx`에서 일반 사용자 화면에 AppLayout을 한 번 적용한다(최대 440px, 최소 100dvh, 중앙 정렬).
  - `(app)/(tabs)/layout.tsx`는 홈·`cats/`·`care-logs/`·`me/`의 네 페이지에만 TabBarNavigation을 추가한다.
  - `(app)/` 바로 아래에 cats·me 하위 화면, feeding-sos·feeding-spots·guardian·login·maintenance·notices·notifications·privacy·suspended·terms를 둔다. B의 `cats/new/`는 page.tsx와 CatRegisterClient.tsx를 함께 둔다.
  - `ui-preview/`는 개발 전용이며 두 그룹 밖에 둔다(공통 미리보기 최대 960px).
  - **사용자 결정, 정책 미개정** — 정책 02·07의 경로 `app/cats/[catId]/opengraph-image.tsx`는 이 구조에서 `app/(app)/cats/[catId]/opengraph-image.tsx`에 해당한다. B가 구현한 공유 이미지와 상세 페이지를 같은 디렉터리에 두며, 상세 화면은 상위 그룹의 AppLayout을 사용한다.
- `apps/admin/src/app`: Next.js App Router 진입점·레이아웃·경로. 사이드바가 있는 화면은 Route Group `(console)`에 두고 로그인은 밖에 둔다. 모달·빈 목록은 별도 URL을 만들지 않는다. 세부 URL은 2026-12-14 Figma 기준 제안이며 팀 확인 대상이다. 홈을 제외한 페이지 파일은 동작 구현이 아닌 스텁이다.
- 프론트엔드 `src/features`: 화면 기능별 컴포넌트와 훅. `features/*`는 다른 `features/*`를 직접 import하지 않으며, 여러 담당이 함께 쓰는 웹 공용 컴포넌트(예: `PhotoUploader`)는 `src/components/`에 둔다. `components`, `hooks`, `providers` 등은 앱 공통 UI 기반이며 도메인 소유권을 바꾸지 않는다.
  - web `features/legal/content/`(E): 이용약관(`terms.ts`)·개인정보 처리방침(`privacy.ts`) 문서 데이터(제목·시행일·조항 배열)를 둔다. `features/legal/components/LegalPage`가 이 데이터를 그리며, 본문·시행일은 법률 검토와 팀 확인 후 이 파일들에만 넣는다(2026-12-21 기준 빈 구조).
- `apps/server/src/<domain>`: 도메인 모듈. 필요에 따라 controller(HTTP), service(정책·유스케이스), repository(저장소 접근), DTO(요청 검증), module(의존성 연결), 테스트(`*.test.ts`)를 둔다.
- `apps/server/src/common`: 담당 A가 소유하는 공통 가드·오류·예외·인터셉터 등. 다른 담당은 공통 기능을 중복 구현하지 않고 계약을 호출한다. `guards/`는 2026-12-20 실제 쿠키 검사로 구현됐고(개발용 헤더 제거, `login-as` 쿠키로 시험), 요청 사용자는 `decorators/req-user.decorator.ts`의 `@ReqUser()`로 꺼낸다.
- `apps/server/src/config` · `database` · `health`: 서버 환경변수 검증(`env.validation.ts`), Prisma 연결 모듈(`PrismaService`·`@Global()` `PrismaModule`), `/health` 체크를 둔다. 트랜잭션 콜백의 `tx` 타입 `Tx`는 `common/transaction/transaction.types.ts`에 있다. Swagger 문서 생성은 `common/swagger/`(`swagger.ts`·`error-response.dto.ts`), JSON 저장 스크립트는 `src/openapi/generate-openapi.ts`(`pnpm --filter @gilnyang/server openapi`, 출력 `packages/api/openapi/user.json`·`admin.json`)에 있다(2026-12-20, 상세는 [통합 설정 가이드](configuration.md)의 "Swagger 문서와 JSON 생성").
- `apps/server/src/prisma`: Prisma 8 데이터 계약. `contract.prisma`(원본, 정책의 단일 `schema.prisma` 역할)와 `prisma contract emit` 생성물 `contract.json`·`contract.d.ts`(직접 수정 금지)를 둔다.
- `apps/server/migrations`: Prisma 8 마이그레이션(`migrations/app/`에 생성). `apps/server/prisma.config.ts`가 위 경로를 설정한다. 시드는 `apps/server/scripts/seed.ts`다.
- 2026-12-11 Prisma 8 채택(사용자 결정) 및 2026-12-15 정책 반영에 따라 정책 00·01·07·08의 `schema.prisma` 표기도 `apps/server/src/prisma/contract.prisma` 기준으로 개정 완료되었다.
- `apps/server/test`: 통합 테스트 지원 영역. fixture/helper/setup은 실제 테스트 설계에 맞춰 사용한다.
- 앱의 `public`: 정적 파일. 실제 자산만 추가하고 가짜 이미지·생성물을 두지 않는다.

## 담당 영역

| 담당 | 주요 영역                                                 |
| ---- | --------------------------------------------------------- |
| A    | 백엔드 공통 기반, 인증·회원·알림, 어드민 A1/A3/A5, Cron ③ |
| B    | 도감·AI·고양이 상세·안부·공용 업로드, Cron ④              |
| C    | 지도·비밀 밥자리·위치·활동 동네, 어드민 A6                |
| D    | 급식 SOS·돌봄 일지·수호집사 승급, Cron ①②                 |
| E    | 인프라·CI·공통 UI·공지·초대 코드·어드민 셸 및 A2/A4/A7    |

어드민 A2의 화면·조회는 E가 맡고 승인·반려 로직은 D의 `GuardianApplicationService` 계약을 호출한다. 공용 업로드는 B 소유다. 나머지 담당 간 테이블 소유권, 함수 계약, Cron 시간·동작은 정책 원문을 따른다.

자세한 책임 표는 [담당자 가이드](role-assignment.md)와 `docs/policies/00~05`를 참조한다. 기존 정책 원문은 요약본으로 대체하지 않는다.

## 패키지 의존 원칙

- 앱은 실제 사용하는 공용 패키지만 `workspace:*`로 선언하고, 패키지 이름은 `@gilnyang/web`, `@gilnyang/admin`, `@gilnyang/server`, `@gilnyang/ui`, `@gilnyang/theme`, `@gilnyang/api`, `@gilnyang/shared`, `@gilnyang/map`, `@gilnyang/cat-card` 기준이다. 2026-12-18 현재 web·admin은 shared·theme·ui·api·map·cat-card 6개를, server는 shared만 연결했다. 패키지별 제공 방식(shared만 `dist` 빌드)은 [통합 설정 가이드](configuration.md)의 "공용 패키지 구성"을 따른다.
- 프론트엔드는 공용 UI·theme 및 API 클라이언트를 소비할 수 있다. 서버는 API 계약과 필요한 shared 코드를 소비할 수 있다. `ui`와 `theme`의 소유자는 E이며, 도메인 기능 소유권은 각 정책 담당자에게 남는다.
- 공용 패키지는 앱을 의존하지 않는다. `packages/` 간 의존 방향은 `ui` → `theme` · `shared`, `map` → `ui` · `theme`, `cat-card` → `ui` · `theme` · `shared`만 허용하며 순환 참조를 만들지 않는다. 세부 방향은 정책 00 §6.5를 따른다.
- 어드민(`admin`)과 함께 쓰는 담당 컴포넌트는 별도 패키지로 둔다: `packages/map`(C 소유, 어드민 `A6-3`, 2026-12-18 생성), `packages/cat-card`(B 소유, 어드민 `A6`, 2026-12-18 생성). 패키지 뼈대는 E가 맡는다(정책 00 §6.5 · X6).
- TypeScript `paths` 별칭은 각 앱 내부 경로에만 사용한다. 다른 Workspace는 패키지 이름과 exports로 접근한다.
- API 계약은 `docs/policies/06_API_엔드포인트_통합명세.md`가 기준이다. 생성 클라이언트는 Orval 절차에 따르며 생성물을 직접 편집하지 않는다.

## 기준 문서

정책과 ERD가 이 안내보다 우선한다. 인증·권한·보안·트랜잭션·Cron·API 계약은 해당 정책 절을 직접 확인한다.
