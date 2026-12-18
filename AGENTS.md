# 길냥 프로젝트 작업 지침

## 기준 문서와 우선순위

- 프로젝트 작업은 `docs/policies/`의 정책 문서, `docs/gilnyang_erd.md`, `docs/policies/06_API_엔드포인트_통합명세.md`를 최우선 기준으로 삼는다.
- 역할과 작업 범위는 정책 00~05와 `docs/guides/role-assignment.md`를 따른다. 설정·개발·폴더 구조는 `docs/guides/configuration.md`, `development.md`, `folder-structure.md`, `infrastructure.md`를 참조한다.
- 정책과 설정 사이 충돌 또는 문서 불일치는 임의로 해결하지 말고 근거와 함께 먼저 보고한다. 문서에 없는 기술·라이브러리·동작은 임의로 추가하지 않는다.
- 정책 문서와 ERD를 요약 문서로 대체하거나 임의 수정하지 않는다.
- **한시 규칙 (폴더 구조 기본 세팅 1차 확정 전까지):** 프로젝트 사용자가 요청한 수정 방안이 이 파일과 가이드의 기존 원칙·기록보다 우선한다. 요청에 따라 수정하면 그 결과를 이 파일(현재 진행 상태·보류 사항 등)과 관련 가이드에 바로 반영해 서로 어긋나지 않게 한다. 정책 원문(`docs/policies/`)·ERD와 달라지는 경우 정책 원문은 수정하지 않고 "사용자 결정, 정책 미개정"으로 차이를 기록·보고한다. 1차 확정 후에는 이 한시 규칙을 삭제하고 위 우선순위로 돌아간다.

## 역할 및 초기 환경 범위

- A~E 역할과 기존 파일의 담당자 표시는 유지한다. 최신 역할 표와 관리자 간 계약은 담당자 가이드 및 정책 00, 05를 따른다.
- E 담당자는 초기 환경 구축 범위에서 A 담당의 공통 설정 파일을 수정할 수 있다. 이 예외는 공통 개발 환경에만 해당하며 A의 도메인 기능·비즈니스 로직은 구현하거나 수정하지 않는다.
- 각 작업 전 관련 정책과 통합 개발 가이드를 확인한다. 파일·폴더 구조와 세부 구현 계약을 보존한다.

## 작업 원칙

- 학습 자료에서 익힌 방식과 확정 기술 스택을 우선한다. 설정 목적과 이유를 설명하고 검증 완료와 단순 작성 완료를 구분한다.
- 미구현 기능·검증하지 않은 항목을 완료로 표시하지 않는다. 새 충돌·미확정 사항은 임의 결정하지 않고 보고한다.
- 역할별 데이터는 소유자 계약으로 변경한다. 권한, 보안, 트랜잭션, 알림, API, Cron 규칙은 정책 원문을 따른다.

## 세부 버전 선정

- 팀에서 합의한 메이저 버전을 유지한다. 메이저 변경·기술 스택 변경은 별도 승인을 받는다.
- 메이저까지만 합의된 기술의 마이너·패치는 초기 환경 담당자가 공식 지원, 안정성, 보안, Node/peer dependency 호환성을 확인해 선정할 수 있다. 최신 안정판을 우선하며 충돌 시 같은 메이저의 호환 안정판을 선택한다.
- 선정 버전, 근거와 확인 시점을 통합 설정 가이드에 기록한다. peer 검사·보안 정책을 우회하지 않는다. 명시적으로 보류한 항목은 이 원칙으로 확정하지 않는다.
- Prisma는 2026-12-11 사용자 결정으로 **Prisma 8**을 사용한다. 정식판이 없어 RC를 정확한 버전으로 고정하며(`prisma 8.0.0-rc.42`, `@prisma/orm-* 8.0.0-rc.28`), 모든 `@prisma/orm-*` 패키지는 같은 RC로 맞춘다. 다른 RC·정식판으로의 변경은 별도 승인을 받는다. 상세 근거는 통합 설정 가이드를 따른다.

## 승인 및 단계 진행

- 변경 전 작업 단계의 계획과 이유를 제시하고 승인을 받는다. 승인된 단계 안에서 필요한 파일을 함께 변경할 수 있다.
- 승인받은 단계만 수행한다. 완료 후 변경 파일, 내용, 설정 이유, 검증 결과와 미검증 항목을 한국어로 보고한다.
- 사용자가 요청하지 않은 다음 단계로 넘어가지 않는다. 설치, Git 변경, 외부 리소스 생성은 해당 단계의 명시적 승인이 필요하다.

## 현재 진행 상태

- STEP 01-1~01-9 설정 및 공통 도구 설치·실행 버전·`pnpm install --frozen-lockfile` 검증이 완료되었다. Node 기준은 `26.14.0`, pnpm 기준은 `12.28.0`이다.
- STEP 02-1~02-8 공통 설정 작성이 완료되었다. ESLint 10 React 검사는 `@eslint-react/eslint-plugin` 대체 설정을 사용한다. 설정 검증은 상세 통합 가이드의 검증 결과·한계를 따른다.
- web·admin·server manifest는 이름·scripts·의존성이 채워졌다(admin 개발 포트 3001). server tsconfig(`tsconfig.json`·`tsconfig.build.json`)는 `nest new` 기본값 기반으로 작성되어 typecheck와 build(`dist/main.js`)를 확인했다. web·admin tsconfig는 Next.js 16 기본값 기반으로 작성되고 `@types/node`·`@types/react`·`@types/react-dom`이 설치되어 typecheck를 확인했다. 2026-12-14 사용자 요청으로 web·admin의 layout·page·error·loading·not-found·proxy(web은 robots·sitemap·manifest 포함)를 배포 확인용 임시 최소 코드(홈에 "준비중" 표시, proxy는 인증 없이 통과)로 채워 `next build`와 `linux/amd64` 이미지 빌드·`/healthz` 응답을 확인했다. 각 담당자의 실제 구현으로 교체해야 한다. 실제 앱 기능 검증은 완료되지 않았다. Turbo 로컬 캐시 hit/miss는 2026-12-15 검증했다(아래 항목).
- **packages 초기화(2026-12-15 사용자 요청):** `packages/*` 4개(`@gilnyang/shared`·`theme`·`ui`·`api`)의 manifest·tsconfig를 작성하고 web·admin에 4개, server에 shared를 `workspace:*`로 연결했다. shared만 `tsc`로 `dist`를 빌드해 내보내고(server가 Node로 실행하므로), theme·ui·api는 TypeScript 소스를 내보내 Next `transpilePackages`가 변환한다. api는 틀만 있고 orval 설치·설정은 A가 한다. 패키지 내용은 모두 스텁이다. Turbo `dev`·`typecheck`·앱별 `build`가 `^build`로 shared를 먼저 빌드하고, server Dockerfile이 `packages/shared/dist`를 복사한다. typecheck 8개 작업, 세 앱 build, 임시 코드로 server 실행·web·admin 렌더링과 세 Docker 이미지 안의 패키지 import를 확인했다(임시 코드는 되돌림).
- **packages/map 분리(2026-12-18, 정책 00 X6):** `packages/map`(`@gilnyang/map`)을 만들고 C의 `KakaoMap`(`MapGate` 포함)·`StaticMap`과 `env.d.ts`를 `packages/ui`에서 옮겼다(C·E에 알림, 담당 표시는 C 유지). 지도 SDK peer도 ui에서 map으로 옮겼고 web·admin 의존성·`transpilePackages`, ESLint React 대상에 추가했다. typecheck 9개·lint·`pnpm peers check`, 임시 import로 web·admin `next build`를 확인했다(임시 코드는 되돌림). `LocationPicker`는 C가 이 패키지에 만든다.
- **색상 전역 변수(2026-12-15 사용자 요청):** Figma 변수 `Color` 58개를 `packages/theme`에 vanilla-extract 전역 CSS 변수(`:root`의 `--color-*`, 코드에서는 `vars.color.*`)로 만들고 web·admin `layout.tsx`에서 import했다. 두 앱 `next build` 결과를 확인했다. 정책 00 §4.1 색 표와 일부 값이 달라 Figma를 따랐다(사용자 결정). 2026-12-15 정책 00 §4.1·05에 구현 메모로 반영했고 색 표 값은 그대로 두었으며, 값이 다른 4곳은 팀 확인이 필요하다(상세는 통합 설정 가이드). 이어서 간격(25)·모서리(11)·글꼴(1) 변수도 같은 방식(`vars.dimension`·`spacingX`·`spacingY`·`radius`·`typography`)으로 만들고 빌드 결과를 확인했다. Noto Sans KR은 web·admin `src/styles/fonts.ts`에서 `next/font/google`로 불러와 layout에 적용했다(빌드 시 인터넷 필요). 전역 기본 스타일 `reset.css.ts`도 작성해 theme import 시 함께 들어간다. Figma Layout 변수는 옮기지 않았다.
- **정책 상수(2026-12-15 사용자 요청):** `packages/shared`의 `policy.constants.ts`에 프론트·서버 공용 정책 확정 값(글자 수·3km·14일·KST·SOS 시간대·개수·사진 장수·업로드·초대 코드 형식)을 작성하고 내보냈다. 서버 전용 값·enum·확인 전 제안 값은 넣지 않았다. 각 값의 정책 담당 확인이 필요하다. 상세는 통합 설정 가이드를 따른다.
- **오류 코드(2026-12-15 사용자 요청):** `packages/shared`의 `error-codes.ts`에 정책 문서에 이미 있는 오류 `code` 14개(상태·문구·담당 포함)를 작성했다. 공통 목록 방식(X2)은 사용자 결정으로 확정해 정책 00·01·05·06에 반영했다(2026-12-15). 체크리스트의 서버 거절 중 정책에 code가 없는 것은 주석으로만 남겼고 각 담당이 이름을 정한다.
- **countGraphemes·dayjs KST(2026-12-15 사용자 요청):** `packages/shared`에 `countGraphemes`(`Intl.Segmenter`)와 KST dayjs 설정(`dayjs 1.11.23`을 shared에만 설치, `utc`·`timezone`·`isoWeek`·`ko`, 기본 `Asia/Seoul`, `nowKst`·`todayKst`·`toKst`)을 작성했다. 모든 workspace는 dayjs를 `@gilnyang/shared`에서 가져온다. 여러 시간대·Docker `linux/amd64`·web·admin 번들에서 동작을 확인했다. 테스트는 아래 Vitest 항목을 따른다.
- **Vitest·개발용 compose 삭제(2026-12-15 사용자 결정):** Jest를 지우고 Vitest(`vitest 5.1.2`, `vite 8.4.2`)를 `packages/shared`에만 설치해 `countGraphemes`·KST 날짜 테스트 21개를 작성했다(여러 시간대에서 통과). 앱 테스트는 나중에 Vitest로 추가한다. 2026.12.03 Vitest → Jest 변경을 되돌린 것이다. `docker-compose.dev.yml`을 지웠고, 로컬 개발은 로컬 DB 없이 SSM 터널로 공용 개발 DB에 접속해 `pnpm dev`로 한다. 정책 00·05·07·08에 반영했다.
- **공통 설정 누락분(2026-12-16, D 담당 사용자 요청):** server에 Vitest(`vitest 5.1.2`·`vite 8.4.2`, `test` script, 테스트 파일은 `dist` 제외)를 설치하고, `ScheduleModule.forRoot()` 등록, web·admin TanStack Query Provider(정책 07 기본값) 연결, lint에서 `_`로 시작하는 미사용 매개변수 허용을 추가했다. B의 기존 `node:test` 3개는 2026-12-17 Vitest로 전환되어 `vitest.config.ts` 제외를 해제했고 `@vitest/coverage-v8 5.1.2`를 추가했다. Prisma 연결·tx·`notify`·전역 검증 파이프·Swagger/orval·axios·가드는 A 확인 후 진행한다. 상세는 통합 설정 가이드.
- **workspace lint(2026-12-15 사용자 요청):** 7개 workspace에 `lint`(`eslint .`) script를 넣어 `pnpm lint`와 CI가 앱·패키지 코드를 검사한다. Prisma 생성물은 검사에서 뺐다. 통과·캐시 hit·일부러 넣은 오류 검출을 확인했다.
- **커밋 전 검사(2026-12-15 사용자 요청):** 루트에 `husky 9.1.7`·`lint-staged 17.7.0`을 설치했다. `git commit` 때 스테이징한 파일만 Prettier 정리·ESLint 검사를 한다. 커밋 메시지 규칙 검사는 팀 규칙이 정해진 뒤 추가한다.
- **Turbo 로컬 캐시 검증(2026-12-15 사용자 요청):** build·lint·typecheck 재실행 시 17개 작업 hit(41초→4.4초), 바뀐 workspace와 그 소비자만 miss, 공통 설정 변경 시 전체 miss, theme·ui·api 변경 시 web·admin build miss, 복원된 `.next`·`dist`가 새 빌드와 동일함을 확인했다. `turbo.json` 수정은 필요 없었다. 상세는 통합 설정 가이드.
- **브랜치·커밋 규칙(2026-12-16 팀 결정):** 커밋 `(접두사): 작업 내용`(범위 표기 금지), 브랜치 `(접두사)/브랜치-주제`(영문 소문자·숫자·하이픈), 접두사 `feat`·`fix`·`docs`·`refactor`·`test`·`chore`. commitlint `21.3.0`과 husky `commit-msg`·`pre-push`, CI(PR 브랜치 이름·새 커밋, develop → main PR은 커밋 검사 생략)로 검사하고 PR 제목은 검사하지 않는다. 정책 00 §12·08 §11·§13에 반영했다.
- **web 폴더 구조(2026-12-14):** Figma '서비스' 페이지 기준으로 `apps/web/src/app` 경로 27개를 세팅하고 web 빌드를 확인했다. 홈은 "준비중" 임시 화면이고 나머지는 스텁이며 화면 구현은 각 담당자가 한다. 세부 URL은 팀 확인 대상이다. 상세는 폴더 구조 가이드를 따른다.
- **admin 폴더 구조(2026-12-14):** Figma '어드민' 페이지 기준으로 `apps/admin/src/app` 페이지 경로 16개와 전체 차단 `robots.ts`를 세팅하고 admin 빌드를 확인했다. 홈은 "준비중" 임시 화면이고 나머지는 스텁이며 화면 구현은 각 담당자가 한다. 세부 URL은 팀 확인 대상이다.
- STEP 01-10 로컬 Git 저장소가 `main`/SHA-1로 초기화되고 local user 설정 및 실제 `.gitignore` 검증이 완료되었다. 이후 GitHub `origin` 연결과 commit/Push가 완료되어 작업 브랜치 → `develop` → `main` PR 순서로 병합한다.
- 일반 터미널에서 설치와 도구 검증이 완료되었다. Codex 환경에서 관찰된 DNS/store 접근 문제는 실행 환경 제한으로 기록하고 정확한 원인은 미확정으로 둔다. 이 환경에서 설치를 재시도하지 않는다.
- Docker Engine 동작(`docker version`, Server 29.10.1)을 2026-12-11 확인했다. Dockerfile 3개·Compose(`docker-compose.yml`·`.prod.yml`)·nginx·`.dockerignore`는 작성되었다. 첫 빌드 검증 중 `tsconfig.base.json` 누락(세 Dockerfile에 복사 추가)과 로컬 prune 산출물 `out/`이 빌드 컨텍스트에 섞인 문제(`.dockerignore`에 `out` 추가)를 고쳤다. 2026-12-11 가이드 15(Docker 첫 빌드 검증)에 따라 빈 틀 화면·서버 파일을 임시 코드로 채운 상태에서 web·admin·server 이미지 빌드, 컨테이너 헬스 체크(`/healthz`·`/health`) 응답, `linux/amd64` 빌드가 모두 통과했다(사용자 실행). compose 전체 실행(`migrate`·nginx 포함)은 2026-12-14 첫 EC2 배포로 확인했다(아래 CI/CD 항목). 실제 앱 기능 코드로의 빌드·배포는 미검증이다. OAuth 도메인, 앱별 구현 및 외부 서비스 연결 등은 각 가이드와 정책의 보류 상태를 유지한다.
- server는 Prisma 8 표준 구조로 전환되었다: `src/prisma/contract.prisma`(계약 원본, `contract.json`·`contract.d.ts` 생성), `migrations/`, `prisma.config.ts`(`definePrismaConfig`). 명령은 `prisma contract emit`(build에 포함)·`prisma db migrate`(운영 반영)이며 `prisma generate`·`migrate deploy`는 Prisma 8에 없다. 시드는 `scripts/seed.ts`로 옮겼다.
- **DB 계약(2026-12-14):** ERD 21개 테이블을 `contract.prisma`에 작성하고 마이그레이션 `erd_tables`와 PostGIS 확장(`@prisma/orm-extension-postgis 8.0.0-rc.28`)을 추가했다. 로컬 임시 DB에서 적용을 확인했고, 2026-12-16 2차 배포의 `migrate`로 공용 DB에 적용되어 테이블 21개를 DBeaver로 확인했다(사용자 확인). 담당자 리뷰는 남아 있다. Prisma 생성 파일은 Prettier로 포맷하지 않는다(Docker 빌드 실패).
- **server 기본 뼈대(2026-12-15 사용자 요청):** `main.ts`의 배포 확인용 임시 코드를 진입점·루트 모듈·`health/`·`common/lifecycle/graceful-shutdown.ts`로 교체했다. `app.module.ts`는 `RouterModule`로 사용자 API 모듈 목록에 `/api/v1`, 어드민 목록에 `/api/admin/v1`을 붙이며 두 목록은 비어 있다(도메인 모듈은 각 담당자가 구현 후 추가). `/health`는 앞부분 없이 응답하고 DB는 확인하지 않는다. SIGTERM·SIGINT를 받으면 처리 중인 요청을 마친 뒤 종료하고, 25초 안에 끝나지 않으면 강제 종료한다. typecheck·build·lint, 로컬 실행(주소 앞부분, 처리 중 요청 완료 후 종료 코드 0), Docker 이미지 헬스 체크·`docker stop` 정상 종료를 확인했다. 오류 필터·Swagger·Throttler·trust proxy는 TODO(A)로 남겼다(Prisma 연결·전역 검증 파이프는 2026-12-17·18에 구현, 아래). 2026-12-16 2차 배포로 EC2에 반영되었다.
- **의존성 추가(2026-12-15 사용자 요청):** server에 `@nestjs/schedule`·`@nestjs/throttler`·`class-validator`·`class-transformer`·`sharp`·AWS SDK(S3·presigner `3.1189.0`)·`web-push 3.6.7`·`zod`·`@nestjs/jwt 12.0.5`(사용자 결정, 정책에 라이브러리 미지정)를, web·admin에 `zod`와 `@heroicons/react 2.2.0`을 정확한 버전으로 설치했다. server의 zod는 환경변수·외부 응답 검증 전용이고, 요청 DTO는 `class-validator`를 쓴다(사용자 결정, 2026-12-15 정책 00 §9에 반영). pnpm이 자동으로 넣는 `minimumReleaseAgeExclude`(공급망 규칙 예외)는 쓰지 않는다. 테스트 도구와 나머지 프론트 라이브러리는 미설치다. 상세는 통합 설정 가이드를 따른다.
- **인증 설정 결정(2026-12-16 A 담당 사용자 결정):** server에 `@nestjs/config 12.1.1`·`cookie-parser 1.4.7`(dev: `@types/cookie-parser 1.4.10`·`@types/express 5.0.6`)을 설치했다. 환경변수는 `@nestjs/config` + `zod`로 검증하고 `ConfigService`로 읽으며, 쿠키는 `cookie-parser`로 읽는다. 쿠키 이름은 정책 01 §6.3 그대로 쓴다. 새 환경변수는 해당 기능 작업 때 추가하고 `main` 병합 전에 SSM에 등록한다. `NODE_ENV`·`DATABASE_URL` 검증과 `cookieParser` 연결까지 코드에 적용했다(상세는 통합 설정 가이드). JWT 서명 키는 3개(`JWT_USER_ACCESS_SECRET_KEY`·`JWT_USER_REFRESH_SECRET_KEY`·`JWT_ADMIN_ACCESS_SECRET_KEY`)로 정했고, 사용자 요청으로 정책 01·07·08에 반영했다(2026-12-16).
- **가드 틀(2026-12-16 A 담당, PR #27):** `common/guards/`에 `AuthGuard`·`OptionalAuthGuard`·`SuspendedUserGuard`·`GuardianGuard`·`MaintenanceGuard`·`AdminAuthGuard`와 `common/decorators/req-user.decorator.ts`(`RequestUser`·`AuthRequest`·`@ReqUser()`)를 틀로 작성했다. 토큰·DB 검사는 미구현이라 `AuthGuard`·`AdminAuthGuard`는 `NODE_ENV`가 development·test일 때만 `dev-user.ts`의 임시 사용자(`DEV_USER`: id 1, BUTLER, ACTIVE, DB에 없는 값)를 요청에 담아 통과시키고 그 밖에는 401이다. `OptionalAuthGuard`는 항상 통과하고(개발·테스트에서만 `DEV_USER`를 담음), `MaintenanceGuard`는 항상 통과한다. `SuspendedUserGuard`(정지 시 403 `USER_SUSPENDED`)와 `GuardianGuard`(수호집사가 아니면 403)는 `AuthGuard`가 담은 `request.user`로 실제 판단하며 `AuthGuard` 뒤에 쓴다. 다른 담당은 `@UseGuards(...)`와 `@ReqUser()`로 쓸 수 있다. 진짜 토큰 검사·쿠키 발급·점검 조회·`login-as` 로그인 우회는 미구현이다. 개발용 사용자 헤더는 아래 항목을 따른다.
- **Prisma 연결(2026-12-17 A 담당 사용자 요청, 브랜치 `feat/prisma-module`):** `database/prisma.service.ts`의 `PrismaService`가 `postgres<Contract>({ contract, url, extensions: [postgis] })`로 DB 클라이언트를 만들어 `db`로 노출하고, `@Global()` `PrismaModule`을 `app.module.ts`에 등록했다. 서버 시작 시 `User.first()`로 실제 접속을 확인해 `DB 연결 성공`·`DB 연결 실패`를 로그로 남기며 실패해도 서버는 시작한다. 종료 때는 `onApplicationShutdown`에서 `db.close()`를 호출한다. 트랜잭션 콜백의 `tx` 타입은 `common/transaction/transaction.types.ts`의 `Tx`로 정했다(D 스텁의 임시 `type Tx = unknown`은 각 담당이 교체). typecheck·lint·Prettier, `pnpm build` 후 `dist/prisma/contract.json` 포함, 빌드 결과로 SSM 터널(공용 개발 DB) 접속 성공, SIGTERM 시 `DB 연결 종료` 로그와 종료 코드 0을 확인했다. `/health`의 DB 확인(`SELECT 1`)은 배포 헬스 체크에 영향을 줘 별도 PR로 미뤘고, `db.transaction` 실제 실행·`afterCommit`은 미검증·미구현이다(시드는 아래). 정책 00·01의 `PrismaClient`·`$transaction` 표현은 수정하지 않았다(사용자 결정, 정책 미개정). 상세는 통합 설정 가이드.
- **개발용 사용자 헤더(2026-12-18 A 담당 사용자 요청, 브랜치 `feat/dev-user-header`):** `AuthGuard`·`OptionalAuthGuard`가 `NODE_ENV`가 development·test일 때만 요청 헤더 `x-dev-user-id`를 읽는다(D 담당 요청). 헤더가 없으면 DB 조회 없이 기존 `DEV_USER`(id 1)를 담고, 있으면 `dev-user.ts`의 `resolveDevUser`가 정수로 바꿔 `User` 테이블을 id로 조회해 `{ id, role, status }`를 `request.user`에 담는다. 정수가 아니거나 DB에 없는 id는 401이고, 정지 사용자도 담기며 403은 `SuspendedUserGuard`가 낸다. 운영(`NODE_ENV=production`)에서는 헤더를 무시하고 `AuthGuard`는 401이다. `AuthGuard`·`OptionalAuthGuard`가 `PrismaService`를 주입받는다. Vitest 16개(`auth.guard.test.ts`)와 typecheck·lint·Prettier를 확인했다. 공용 개발 DB(SSM 터널)에서 `GET /api/v1/cats/cared`로 헤더 없음·수호집사·정지(403)·없는 id(401)·정수 아님(401)을 curl로 확인했다(사용자 확인, 읽기만 수행). 진짜 토큰 검사로 바꾸면 이 헤더는 제거한다. 상세는 통합 설정 가이드.
- **시드(2026-12-17 A 담당 사용자 요청):** `apps/server/scripts/seed.ts`(`pnpm seed`)로 공용 개발 DB에 사용자 6명(집사 3·수호집사 2·정지 1, `provider='dev'`)과 운영자 1명을 넣는다. 사용자 6명과 운영자 1명이 들어간 것과 재실행 시 전부 건너뛰는 것을 DBeaver로 확인했다. 집사 id 1이 `DEV_USER.id`와 같다. `NODE_ENV=development`에서만 실행되며 운영자 이메일·비밀번호는 로컬 `.env.development`의 `SEED_ADMIN_EMAIL`·`SEED_ADMIN_PASSWORD`로만 받는다(커밋·SSM 등록 금지). 수호집사 동네와 `login-as` 우회는 후속이다. 상세는 통합 설정 가이드.
- **토큰·쿠키 1~2단계(2026-12-17 A 담당 사용자 요청, 브랜치 `feat/token-service`):** `config/env.validation.ts`에 서명 키 3개(필수, 32자 이상, 서로 달라야 함)·유효 기간 4개(`JWT_USER_ACCESS_TTL_SECONDS` 등, 기본값은 `common/constants/auth-constant.ts`의 정책 01 §6.3 값: 사용자 access 30분·refresh 14일(최대 90일)·어드민 8시간)·`AUTH_COOKIE_PREFIX_ENABLED`(기본 true, 로컬 HTTP에서 false로 두면 쿠키 접두사와 `Secure`를 끔)을 추가했고, `auth/token.service.ts`의 `TokenService`(`@nestjs/jwt`, 발급은 id만, 검증 실패는 `null`)를 `AuthModule`에 등록해 `app.module.ts`에 연결했다. **토큰 필드는 정책의 `sub` 대신 `userId`·`adminId`를 쓴다(사용자 결정, 정책 미개정).** Vitest(환경변수 10개·토큰 12개)와 서버 시작(DB는 꺼 둠)을 확인했다. `CookieService`·`login-as`·실제 가드는 아직 없다. 서명 키는 팀이 공유한 개발용 값을 각자 `.env.development`에 넣어야 하며(없으면 서버가 시작되지 않음), **`main` 병합 전에 개발용과 다른 운영용 키 3개를 SSM에 등록**해야 한다. 상세는 통합 설정 가이드.
- **전역 검증 파이프(2026-12-18 A 담당 사용자 요청, 브랜치 `feat/global-validation-pipe`):** `common/pipes/validation.pipe.ts`의 `createValidationPipe()`(`whitelist`·`forbidNonWhitelisted`·`transform`)를 `main.ts`에 전역 등록했다. 요청 DTO의 `class-validator` 데코레이터가 실제로 검사되며, **데코레이터가 없는 필드는 삭제되고 DTO에 없는 필드는 400**이다. 검증 실패 응답은 Nest 기본 모양이며 `{ code, message }` 통일은 오류 필터에서 한다. Vitest 6개를 확인했다. 상세는 통합 설정 가이드.
- **`@GraphemeLength`(2026-12-18 A 담당 사용자 요청, 브랜치 `feat/grapheme-length`):** `common/decorators/grapheme-length.decorator.ts`의 `GraphemeLength(min, max)`는 이모지 1개를 1자로 세는(`countGraphemes`) 요청 DTO 글자 수 검사다. `MaxLength`·`MinLength` 대신 쓰며 범위는 `TEXT_LENGTH`를 쓴다. Vitest 10개를 확인했다. B 담당 `cats` DTO 교체는 같은 PR에 포함한다. 상세는 통합 설정 가이드.
- **CI/CD(2026-12-14 첫 배포 성공):** CI(`.github/workflows/ci.yml`)는 `develop`·`main` 대상 PR과 병합 직후에 스타일·린트·타입·테스트·server 빌드와 세 앱의 Docker 빌드를 검사한다. CD(`cd.yml`)는 세 이미지를 커밋 SHA 태그로 ECR에, 배포 묶음(compose·nginx·스크립트)을 S3에 올린 뒤 SSM Run Command로 EC2에서 `infra/scripts/deploy.sh`를 실행한다. 첫 배포(커밋 `0d5c8f1`)에서 `migrate` 정상 종료, 세 앱 healthy, `https://gilnyang.com`·`https://admin.gilnyang.com`의 "준비중" 화면을 확인했다. 2026-12-16 develop → `main` 첫 병합(PR #18, 커밋 `9b562fb`)으로 2차 배포가 성공했고, EC2에서 세 컨테이너 이미지 태그가 최신 `main` 커밋 SHA와 같음을 확인했다(사용자 확인).
  - ⚠️ GitHub Variable `DEPLOY_ENABLED`가 `true`이므로 **`main`에 병합하면 EC2까지 자동 배포되고 공용 DB에 `prisma db migrate`가 실행된다.** 멈추려면 `false`로 바꾼다.
  - `main`·`develop` 브랜치 보호는 걸려 있지 않다(2026-12-14 확인. 비공개 저장소의 현재 GitHub 요금제에서 지원되지 않음). 직접 push해도 막히지 않으므로 PR과 CI 통과 후 병합 원칙을 사람이 지킨다.
  - 되돌리기는 Actions의 CD를 `main` 브랜치에서 실행하며 `tag`에 이전 커밋 SHA를 넣는다. DB 마이그레이션은 되돌아가지 않는다. 되돌리기는 아직 실행해 보지 않았다.
  - 계약(`contract.prisma`)을 바꾸면 `prisma migration plan`으로 만든 마이그레이션 파일도 함께 커밋한다. 첫 마이그레이션 `init`은 빈 계약 기준이며 앱 테이블을 만들지 않는다.
- **배포 환경(2026-12-14):** EC2 보안 그룹 인바운드는 Cloudflare IPv4 대역의 443만 허용한다. Cloudflare 대역이 바뀌면 갱신한다. 서버 비밀과 Origin 인증서는 SSM Parameter Store에 두고 배포 때 EC2가 받는다.
- **Pulumi(2026-12-14 사용자 확인):** 콘솔로 만든 AWS 리소스의 import가 완료되었다. 코드는 이 레포가 아니라 별도 저장소(`gilnyang-infra`)에서 관리한다. SSM 값과 Lambda `sns-to-discord`는 Pulumi로 관리하지 않는다.
  - AWS 설정을 콘솔에서 바꾸면 Pulumi 코드도 함께 맞추고, `pulumi up` 전에는 반드시 `pulumi preview`를 확인한다.
- **배포 후 남은 일:** admin은 로그인 확인이 없고 외부에서 열린다. 실제 화면을 넣기 전에 Cloudflare Access 또는 로그인 확인을 적용한다. JWT 서명 키 3개, 네이버 로그인 값 2개, `KAKAO_REST_API_KEY`, `WITHDRAWAL_HASH_SALT`는 SSM에 아직 없으며 해당 기능 배포 전에 등록한다. GitHub Variable `NEXT_PUBLIC_KAKAO_MAP_KEY`는 임시 값이며, 바꾼 뒤에는 이미지를 다시 빌드해야 한다.
- **Prisma 8 정책 반영(2026-12-15 사용자 요청):** 정책 00·01·07·08의 Prisma 7 기준 표기(`apps/server/prisma/schema.prisma`, `prisma migrate deploy`·`validate`·`migrate diff`, `$transaction`)를 Prisma 8 기준(`apps/server/src/prisma/contract.prisma`, `prisma db migrate`, `prisma contract emit`, `prisma migration plan`·`check`)으로 고쳤다. 01의 `afterCommit` 코드는 개념 예시로 두고 실제 트랜잭션 함수 모양은 A가 구현 때 맞춘다는 주석을 달았다. CI의 마이그레이션 누락 검사 세부는 구축 때 확정한다. 같은 날 ESM·`@nestjs/jwt`·server zod 용도도 정책 00 §9에 반영했다. NestJS 12 메이저 선정은 승인 기록이 없어 정책에 적지 않았다.
- **모듈 방식(2026-12-14 사용자 결정):** web·admin·server는 모두 ESM(`"type": "module"`)으로 통일했다. server의 상대 경로 import에는 `.js` 확장자를 붙인다. 상세는 통합 설정 가이드를 따른다.
- **도메인(2026-12-14 사용자 결정):** 실제 도메인은 `gilnyang.com`이다. 사용자 요청으로 정책 문서의 예시 도메인 `gilnyang.kr`을 모두 `gilnyang.com`으로 바꿨다(도메인 표기와 표 정렬 외 변경 없음).
- **ID 타입(2026-12-14 사용자 결정):** `BIGINT`였던 ID 컬럼(PK·FK 등)의 타입을 모두 `INT`로 바꿨다. ERD(명세·DDL)와 정책 01·02·04의 컬럼 표에 반영했다(타입 표기와 표 정렬 외 변경 없음). `contract.prisma` 모델도 `INT`를 기준으로 작성한다.
- STEP 01-10 추가 문서·주석 정리는 완료되었다. 정책/ERD와 실행 AST는 보존했고, README·가이드 통합, 중복 안내 정리 및 코드 주석 간소화를 검증했다. 후속 단계는 별도 승인 후 진행한다.

STEP 01의 승인 순서는 버전 설치·합의, Git/Docker 설치, 호환성 분석, 버전 관리, 루트 manifest, Workspace, Turbo, 공통 도구 설치, Git 초기화·원격 연결, 공통 설정 실행 검증이다. STEP 02 공통 설정 순서는 TypeScript, ESLint, Prettier, Prettier ignore, EditorConfig, 환경변수 예시, Git ignore, VS Code 설정이다. 실제 완료 상태는 위 현재 진행 상태와 통합 가이드를 기준으로 한다.

## 보류 및 금지 사항

- 앱·기능별 미확정 기술은 승인 전 확정하지 않는다. Prisma 버전 변경은 별도 승인을 받는다.
- 운영 DB에는 `prisma db migrate`만 사용한다. `prisma db update`와 DB 초기화·삭제는 운영 DB에 사용하지 않는다(Prisma 8 문서의 운영 규칙).
- 현재 RDS는 인스턴스 하나뿐이며 이름은 prod이지만, 서비스 배포 전까지 실제 서비스 데이터가 없는 **개발용 공용 DB**로 쓴다(2026-12-11 사용자 확인). 팀원은 각자 로컬에서 SSM 포트포워딩으로 접속한다. 위 운영 DB 규칙은 서비스 배포로 실제 데이터가 들어가는 시점부터 이 DB에 적용한다. 2026-12-14 첫 배포와 2026-12-16 2차 배포는 "준비중" 화면뿐이라 실제 서비스 데이터는 아직 없다(2차 배포로 ERD 테이블은 생성됨). 개발 기간 중 공용 DB에서 `prisma db update`를 쓰는 방식(누가·언제 적용할지)은 팀 결정 전이다.
- Git add/commit/Push, 패키지 설치, AWS 리소스 생성은 별도 승인 전 수행하지 않는다.
- 미구현 기능·정책·설정 후보를 실행 완료 상태로 표현하지 않는다.
- **원격 캐시 보류(2026-12-15 사용자 결정):** Turbo 원격 캐시와 Docker 레이어 캐시는 지금 도입하지 않는다. **CI 전체 시간이 5분을 넘으면** 도입을 검토한다. `ci.yml`의 `ci-duration` 작업이 5분 초과 시 실행 경고와 PR 댓글로 알린다.
  - 기준 시점 측정(2026-12-14~15 CI 4회): 전체 151~177초 = ci-check 약 50초(설치 약 15초·타입 9초 등) + docker 중 가장 늦은 server 96~118초. docker 작업은 ci-check가 끝난 뒤(`needs: check`) 시작한다.
  - 두 캐시는 다른 것이다. Turbo 캐시는 lint·typecheck·build 결과(`dist/`·`.next/`·로그)를 지문(입력 해시)으로 저장해 ci-check를 줄이고, Docker 레이어 캐시는 이미지 단계(예: `pnpm install`)를 저장해 docker 작업을 줄인다. 서로의 시간에는 영향이 없다.
  - **Docker 레이어 캐시(효과가 커서 먼저 검토):** CI docker 작업을 `docker/setup-buildx-action`·`build-push-action`과 `cache-from/cache-to: type=gha`로 바꾼다. 코드만 바꾼 PR에서 전체 약 100~120초로 예상(미측정). `package.json`·lockfile을 바꾸면 설치 단계부터 다시 실행해 효과가 없고, 저장소당 10GB 한도(server 이미지 약 1.5GB)에 주의한다. 기반 이미지가 오래된 채 남을 수 있어 CD에는 넣지 않는다.
  - **Turbo 원격 캐시:** 로컬 캐시 검증(`inputs`·`outputs` 정확성)은 2026-12-15 마쳤다(server build는 캐시 꺼짐). 빠뜨린 입력이 있으면 깨진 코드가 캐시로 통과할 수 있다. 처음에는 CI 전용 GitHub Actions 캐시(`.turbo/cache`)로 시작한다(예상 단축 0~10초). S3로 팀원과 공유하려면 Turbo 원격 캐시 API를 제공하는 캐시 서버가 필요하고(S3 직접 연결 불가), 지문에 OS가 들어가지 않아 다른 OS 결과물이 섞일 수 있으며, 캐시 오염을 막도록 쓰기는 develop·main CI만 허용한다. Docker 빌드에는 원격 캐시 토큰을 넘기지 않는다(운영 이미지 보호).
