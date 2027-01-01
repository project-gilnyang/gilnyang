# 공통 개발 설정

이 문서는 루트 설정의 현재 값, 선택 이유, 적용 범위 및 실제 검증 상태를 모은다. 상세 도메인 계약은 정책 문서를 따른다. 설정 파일의 값은 이 문서가 아니라 실제 설정 파일을 기준으로 한다.

JSON은 주석을 지원하지 않으므로 JSON 내부에 설명 주석을 추가하지 않는다. 목적과 선택 이유는 여기에서 설명하고, 실제 설정값은 JSON 파일에서 관리한다.

## 런타임 및 패키지 관리

- `.nvmrc`: Node.js `26.15.1`; `package.json` engines 허용 범위는 Node `>=26 <27`, pnpm `>=12 <13`이다.
- **Node.js 보안 업데이트(2026-12-21 확인)** [2026-12-09 보안 릴리스 26.15.0](https://nodejs.org/en/blog/release/v26.15.0)까지의 모든 26.x 버전은 [CVE-2026-143945 공식 공지](https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability)에 명시된 `JSON.parse()` 메모리 손상 취약점(Critical)의 영향을 받는다. 이 취약점을 수정한 [2026-12-17 릴리스 26.15.1 LTS](https://nodejs.org/en/blog/release/v26.15.1)를 개발·CI·세 앱 Docker 이미지의 기준으로 정했다.
- Node.js `26.15.1`은 아래 Prisma·NestJS의 Node 허용 범위를 충족한다. 2026-12-21 사용자가 Apple Silicon Mac의 일반 macOS 터미널에서 다음 결과를 확인했다.
  - Node.js 다운로드 파일의 SHA-256 체크섬을 검증하고 `v26.15.1`을 설치·활성화했다. pnpm `12.28.0` 실행, `pnpm install --frozen-lockfile`, 공급망 보안 정책 검사, `pnpm peers check`가 모두 통과했다.
  - Turbo 캐시를 사용하지 않고 `pnpm turbo run typecheck --force`(10/10), `pnpm turbo run lint lint:root --force`(10/10)를 통과했다.
  - `pnpm turbo run test --force`는 2개 작업 모두 통과했다. shared 21개와 server 280개로 총 301개 테스트가 통과했고 실패는 없었다. server 통합 테스트 6개는 건너뛰어 미검증 상태다.
  - `pnpm turbo run build --force`는 4개 작업 모두 통과했다. shared TypeScript 빌드, server의 Prisma 계약 생성과 빌드, web·admin 프로덕션 빌드를 확인했다.
  - `git diff --check`를 통과했다. 승인된 9개 파일만 변경했으며 `pnpm-lock.yaml`과 각 `package.json`은 그대로다.
  - Docker 이미지 빌드는 PR CI에서 확인할 예정이다. 컨테이너 실행과 헬스 체크도 아직 검증하지 않았다.
- 루트 `packageManager`: `pnpm@12.28.0`; private workspace 루트이며 공통 도구 11개를 정확한 버전으로 기록한다.
- `pnpm-workspace.yaml`은 `apps/*`, `packages/*`를 탐색한다. web·admin·server `package.json`은 이름(`@gilnyang/web`·`@gilnyang/admin`·`@gilnyang/server`), scripts, 의존성이 채워졌다. `packages/*`의 `package.json`은 2026-12-15에 초기화했다(아래 "공용 패키지 구성").
- `allowBuilds`는 설치 스크립트 실행 허용 목록이다. pnpm 12의 "awaiting approval"에 `prisma`·`@prisma/orm-postgres`·`@tanstack/react-table`이 표시되는 것은 빌드 스크립트가 아니라 **skills**(패키지가 제공하는 AI 에이전트 문서) 승인 요청이며 빌드·설치 결과와 무관하다. 두 Prisma 패키지에는 설치 스크립트가 없어 `allowBuilds`에 넣지 않는다.
- `.nvmrc`는 기준 세부 버전, `engines`는 허용 메이저 범위다. 둘 다 모든 셸/CI/컨테이너에서 자동 설치·전환을 보장하지 않는다. Node.js 26에는 Corepack이 기본 포함되지 않으므로 팀원은 Node를 활성화한 뒤 `npm install --global pnpm@12.28.0` 등 승인된 방식으로 pnpm을 준비하고 `node -v`, `pnpm -v`를 확인한다. Windows는 Windows용 버전 관리 도구의 명시적 버전 명령을 사용한다.
- 루트 도구: `turbo 2.11.14`, `typescript 6.0.3`, `eslint 10.16.0`, `@eslint/js 10.0.1`, `typescript-eslint 8.75.0`, `@eslint-react/eslint-plugin 5.30.8`, `eslint-plugin-react-hooks 7.1.1`, `@next/eslint-plugin-next 16.5.1`, `globals 17.15.0`, `eslint-config-prettier 10.1.9`, `prettier 3.10.2`.
- 세부 버전 선정 기록(2026-12-09 검토, 설치는 2026-12-10 일반 터미널에서 확인): Turbo는 당시 안정 릴리스 및 pnpm 8+ 지원 범위, ESLint/`@eslint/js`는 10 메이저 정렬, `typescript-eslint`는 ESLint 10 지원 및 TS `<6.1.0` peer 범위, TypeScript `6.0.3`은 그 범위 안에서 채택했다. ESLint 10에서 `eslint-plugin-react`의 peer 범위가 맞지 않아 ESLint 10을 지원하는 React 플러그인으로 대체했고 `@eslint/compat`은 더 이상 필요하지 않아 포함하지 않았다. React Hooks 플러그인은 ESLint 10 peer 범위를 포함한다. `@next/eslint-plugin-next`는 Next.js와 같은 `16.5.1`, globals는 환경 전역 집합 제공, `eslint-config-prettier`는 Prettier와 겹치는 ESLint 포맷 규칙 비활성화, Prettier `3.10.2`는 공통 formatter로 선정했다. 정확한 선언 버전은 root `package.json`이 기준이다.
- 프론트엔드 공통 기준은 Next.js 및 `@next/eslint-plugin-next` `16.5.1`, React/React DOM `19.3.1`이며 web·admin manifest에 반영되었다. 앱별 테스트 도구(나중에 Vitest)와 기타 앱별 의존성의 세부 버전·설정은 후속 단계에서 결정한다. Pulumi는 AWS 리소스 관리용으로 별도 저장소에서 쓴다(`AGENTS.md` 참고). Prisma는 아래 "Prisma 8 선정 기록"을 따른다.
- Next.js `16.5.1` peer 범위는 React와 React DOM `^18.2.0` 또는 `^19.0.0`이며 `19.3.1`은 허용 범위 안이다. React와 React DOM은 같은 버전으로 앱별 runtime dependency로 둘 계획이다. TypeScript 6.0.3은 기존 검토 당시 `typescript-eslint` peer `<6.1.0`에 포함됐다. NestJS 메이저는 미확정이며, NestJS 12 공식 migration 자료의 TS 6 호환 언급만으로 NestJS 12를 선택하지 않는다. Jest 30은 Node 18+/TS 5.4+ 조건을 충족하고, `ts-jest` 29.4.15 peer는 Jest 29/30 및 TS `<7`을 허용한다고 확인했지만 해당 조합은 앱에서 실제 실행 검증하지 않았다. 현재 server manifest에는 NestJS `12.6.3`(npm `latest`, engines Node `>= 20`)과 `@nestjs/cli 12.0.15`가 선언·설치되어 있으나 NestJS 12 메이저 선정의 승인·근거 기록은 이 문서에 없으므로 팀 확인이 필요하다. Jest/ts-jest는 설치·선정하지 않았고, 2026-12-15 Vitest로 결정해 이 Jest 검토는 기록으로만 남긴다.

### Prisma 8 선정 기록 (2026-12-11)

- **결정:** 사용자 결정으로 Prisma 8을 사용한다. Prisma 8은 정식판이 없고 RC만 배포되므로(확인 시점 npm `latest` = `prisma 8.0.0-rc.42`, `@prisma/orm-postgres 8.0.0-rc.28`) 최신 RC를 정확한 버전으로 고정한다. 정식판 최신은 Prisma 7 `7.10.1`이다.
- **호환 조합:** 두 패키지는 RC 번호가 독립적이다. `prisma` CLI가 의존하는 `@prisma/orm-toolchain` 버전과 `@prisma/orm-*` 버전을 일치시켜야 하며, `prisma 8.0.0-rc.39~42`의 짝은 `8.0.0-rc.28`이다(npm 레지스트리 의존성 선언으로 확인).
- **선언 패키지(server, 모두 정확한 버전):** dependencies — `prisma 8.0.0-rc.42`, `@prisma/orm-postgres`·`@prisma/orm-framework`·`@prisma/orm-toolchain`·`@prisma/orm-family-sql`·`@prisma/orm-target-postgres` `8.0.0-rc.28`, `pg 8.23.1`, `temporal-polyfill 1.0.9`; devDependencies — `@types/pg 8.23.1`, `@types/node 26.6.11`. `@prisma/orm-postgres` README가 앱에 플랫폼 패키지 4개와 `pg`·`@types/pg`·`temporal-polyfill`을 함께 선언하도록 안내한다. `prisma`는 운영 이미지의 `migrate` 서비스가 실행하므로 dependencies에 둔다.
- **초기 설정 당시 호환성:** Prisma engines `^22.18.0 || ^24.11.0 || >=26.0.0`, NestJS 12.6.3 engines `>= 20`으로 Node 26.14.0과 맞는다. Prisma와 NestJS 사이 peer 요구는 없다. TypeScript `>=5.9` 요구를 6.0.3이 충족한다. `pnpm peers check` 결과 문제 없음.
- **Prisma 7과 다른 점:** 쿼리 엔진 바이너리가 없고 `pg` 드라이버를 쓴다(`binaryTargets`·openssl 불필요). `prisma generate` 대신 `prisma contract emit`이 `contract.json`·`contract.d.ts`를 만든다. 운영 반영은 `prisma migrate deploy` 대신 `prisma db migrate`다. 설정은 `prisma.config.ts`의 `definePrismaConfig({ orm: ormConfig({...}) })` 형식만 허용된다.
- **구조(Prisma 8 표준):** `apps/server/prisma.config.ts`, `apps/server/src/prisma/contract.prisma`(원본)와 생성물 `contract.json`·`contract.d.ts`, `apps/server/migrations/`(마이그레이션은 `migrations/app/`에 생성). capability는 정책 08의 PostgreSQL 15+에 맞춰 `postgres15`를 요구한다. 시드는 `apps/server/scripts/seed.ts`다.
- **위험·미해결:** RC 사이에 호환되지 않는 변경이 있을 수 있어 일정 중 버전을 올리지 않는다. `pnpm audit --prod`에서 Prisma CLI 내부 경로(`@prisma/compute-sdk`·`@alchemy.run/prisma` → `@vercel/nft` → `tar` 7.x)의 high 취약점이 보고되며 Prisma 내부 의존성이라 직접 고치지 않았다. deprecated 경고 28건도 Prisma 내부 빌드 도구에서 나온다. PostGIS는 `@prisma/orm-extension-postgis` 설치·등록이 필요하며 아직 설치하지 않았다. `contract.json`·`contract.d.ts`는 Prisma 8 업그레이드 안내("rewrites `contract.json` and `contract.d.ts`; commit both")에 따라 Git에 커밋한다(2026-12-11 사용자 승인).
- **정책 반영(2026-12-15 사용자 요청):** 정책 00·01·07·08의 Prisma 7 기준 표기를 Prisma 8 기준(`contract.prisma` 경로, `prisma db migrate`, `prisma contract emit`, `prisma migration plan`·`check`)으로 고쳤다. 01 `afterCommit` 예시의 `prisma.$transaction`은 개념 예시로 두고, Prisma 8의 실제 트랜잭션 함수는 A가 구현 때 맞춘다(패키지에서 공개 API 이름을 확정하지 못함).

### 앱 의존성 추가 기록 (2026-12-15)

- **server dependencies(정확한 버전):** `@nestjs/schedule 12.0.4`(Cron, 정책 00 §7), `@nestjs/throttler 6.8.0`(요청 제한, 01 §7), `class-validator 0.15.1`·`class-transformer 0.5.1`(요청 DTO 검증, 06 §1.4. `ValidationPipe`가 둘을 함께 요구), `sharp 0.35.6`(이미지 처리, 00 §9), `@aws-sdk/client-s3`·`@aws-sdk/s3-request-presigner 3.1189.0`(S3·5분 서명 URL, 02 §3.4·06 §1.5), `web-push 3.6.7`(웹 푸시·VAPID, 01), `zod 4.6.7`. devDependencies: `@types/web-push 3.6.4`.
- **JWT(사용자 결정, 정책에 라이브러리 미지정):** server에 `@nestjs/jwt 12.0.5`를 추가했다. NestJS 공식 JWT 모듈이고 peer가 NestJS 12를 포함하며, 내부에서 `jsonwebtoken 9.0.3`과 그 타입을 함께 가져온다. 비밀번호 해시는 기존 `bcrypt 6.0.0`을 쓴다(정책 01은 `argon2` 또는 `bcrypt`). 로컬과 `linux/amd64` 이미지에서 토큰 서명·검증과 bcrypt 해시·비교를 확인했다. 쿠키 인증(06 §1.1)의 쿠키 읽기 방식은 아래 "인증 설정 결정 (2026-12-16)"을 따른다.
- **web·admin:** `zod 4.6.7`(폼 규칙, 07 §3.4). `@heroicons/react 2.2.0`(기능 아이콘, 07 §3.5. 2026-12-15 사용자 요청으로 추가. 최신 안정판이며 peer `react >= 16`을 만족한다. 공급망 규칙 예외 없이 설치했고, peer 검사·`--frozen-lockfile`·두 앱에서 아이콘 import·렌더링·typecheck를 확인했다). `react-kakao-maps-sdk 1.2.2`(카카오 지도, 07 §3·03 §6.1. 2026-12-16 사용자 승인으로 추가. 최신 안정판(2026-08-13 배포)이며 peer `react ^16.8 || … || ^19`를 만족한다. 필수 peer인 타입 패키지 `kakao.maps.d.ts 0.1.40`은 pnpm이 자동으로 함께 설치해 lockfile에만 기록되고 `package.json`에는 없다. 공급망 규칙 예외 없이 설치했고, `--frozen-lockfile`·typecheck·lint·web·admin build를 확인했다. 지도 화면 동작은 `KakaoMap` 래퍼 구현 후 확인한다. 클러스터 모듈은 정책에 따라 import하지 않는다). `embla-carousel-react 8.6.0`(web, 사진 슬라이더, 07 §3·03 §6.9. 2026-12-24 사용자 승인으로 추가. 최신 안정판이며(9.0은 RC) peer `react ^19`를 만족한다. 공급망 규칙 예외 없이 설치했고 peer 검사·typecheck·lint·web build를 확인했다). 07 §3의 나머지 프론트 라이브러리(`@hookform/resolvers`, `@radix-ui/react-dialog`, `vaul` 등)는 아직 설치하지 않았다.
- **선정 근거:** 확인 시점(2026-12-15) npm 최신 안정판을 기준으로 했다. `@nestjs/schedule`·`@nestjs/throttler`의 peer는 NestJS 12를 포함하고, 모든 패키지의 engines가 Node 26과 맞는다. `pnpm peers check` 결과 문제가 없다. 예외 두 가지는 아래와 같다.
  - `web-push`는 최신 4.0.0(2026-11-06 새 메이저) 대신 3.6.7을 골랐다. 타입 패키지 `@types/web-push 3.6.4`가 3.x 기준이기 때문이다.
  - AWS SDK는 최신 3.1190.0 대신 3.1189.0을 골랐다. 3.1190.0과 내부 의존성은 나온 지 하루가 지나지 않아 pnpm 기본 공급망 규칙(`minimumReleaseAge`)에 걸린다. pnpm이 `pnpm-workspace.yaml`에 자동으로 넣은 `minimumReleaseAgeExclude` 예외는 보안 정책 우회라 되돌렸다.
- **zod 용도(사용자 결정, 2026-12-15 정책 00 §9에 반영):** 정책은 zod를 프론트(폼·orval 생성) 도구로 적고 있다. server에서는 **환경변수 검증과 외부 API 응답 검증에만** 쓴다. 요청 DTO 검증은 정책대로 `class-validator` + `@ApiProperty`로 하며 zod를 쓰지 않는다(Swagger → orval 흐름 유지). `nestjs-zod`는 확인 시점 최신 5.6.0의 peer가 NestJS 10·11, `@nestjs/swagger` 7·8·11까지여서 쓰지 않는다. zod를 import하는 workspace마다 각자 선언하고 버전은 모두 같게 맞춘다(나중에 `packages/api` 포함).
- **검증:** `pnpm install --frozen-lockfile`, server typecheck·build, web·admin typecheck, 로컬 import 확인을 마쳤다. server Docker 이미지를 `linux/arm64`·`linux/amd64`로 빌드해 컨테이너 안에서 `sharp` 변환과 `web-push`·AWS SDK·`@nestjs/schedule` import를 확인했다. `pnpm audit --prod`(server)의 22건(high 21, moderate 1)은 모두 기존 Prisma 내부 경로(`prisma > @prisma/compute-sdk > … > tar`)이며 새 패키지에서 나온 것은 없다. 각 패키지의 실제 기능 연결(Cron 등록, 전역 검증 파이프, S3 호출, 푸시 발송)은 담당자 구현 때 검증한다.
- **보류 및 확정:** 앱(web·admin) 테스트 도구는 아래 "테스트 도구(Vitest)" 기록대로 나중에 Vitest로 추가한다. AI SDK는 B 스파이크 결과 `@google/genai 3.9.0`이 확정·설치되었고(`@tensorflow/tfjs-node`·`openai` 미사용), server에는 `@nestjs/swagger 12.1.3`·`helmet 8.3.0`도 설치되어 있다.

### 촬영 월 읽기 `exifr` (2026-12-21)

- **추가:** web dependencies에 `exifr 7.1.3`(MIT, 의존성 없음)을 정확한 버전으로 넣었다. 도감 등록에서 원본 사진의 촬영 시각만 읽어 월(1~12)을 `takenMonth`로 보낸다(정책 02 §6.2 · 07 §3.9). 위치는 읽지 않는다.
- **선정 근거:** 확인 시점(2026-12-21) 최신 안정판이다. `exifreader 4.58.0`은 WebP까지 지원하지만 용량이 약 두 배(gzip 약 50KB, `exifr` 약 26KB)라 고르지 않았다. `exifr`는 2022년 이후 새 버전이 없다. 작은 묶음인 `exifr/dist/lite`는 촬영 시각만 골라 읽을 때 오류가 나서 기본 묶음(full)을 쓴다.
- **동작:** 사진을 골랐을 때만 동적 import한다. 촬영 시각이 없거나, 읽지 못하거나(WebP 포함), 3초를 넘기면 촬영 월 없이 등록을 이어간다.
- **검증:** `--frozen-lockfile`·`pnpm peers check`·typecheck·lint·web build를 확인했다. 개발 서버와 운영 빌드의 헤드리스 Chrome에서 API 응답을 가짜로 두고 JPG·PNG·HEIC의 월 전송, WebP·촬영일 없는 사진의 미전송, `다시 시도` 때 같은 월 전송, `exifr` 다운로드가 멈춘 상황을 확인했다. 촬영일이 있는 사진은 만든 시험용 파일이며, **휴대폰 원본 사진과 실제 AI 배경의 계절 반영은 미검증**이다.

### 인증 설정 결정 (2026-12-16)

A 담당 사용자 결정이다. 쿠키 읽기 방식과 `@nestjs/config`는 정책에 정해져 있지 않아 A가 정했다. **코드에는 `NODE_ENV`·`DATABASE_URL` 검증과 `cookieParser` 연결까지 적용했다.** 쿠키·토큰 코드는 아직 없다.

- **server dependencies:** `@nestjs/config 12.1.1`(`ConfigModule`·`ConfigService`), `cookie-parser 1.4.7`. **devDependencies:** `@types/cookie-parser 1.4.10`, `@types/express 5.0.6`. 2026-12-16 확인한 npm 최신 안정판이며, `@nestjs/config`의 peer는 NestJS 11·12를 포함한다. `@types/express`는 쿠키 코드에서 Express의 `Request`·`Response` 타입을 쓰기 위한 것이다.
- **환경변수 검증:** `@nestjs/config`의 `ConfigModule`에 `zod` 스키마를 연결하고 값은 `ConfigService`로 꺼낸다.
- **쿠키:** `cookie-parser`로 읽는다. 쿠키 이름은 정책 01 §6.3 그대로(`__Host-gn_at`·`__Secure-gn_rt`·`__Host-gn_admin_at`) 쓰고, 로컬에서는 정책대로 환경변수로 접두사를 끌 수 있게 한다(변수 이름 미정).
- **JWT 서명 키 3개:** `JWT_USER_ACCESS_SECRET_KEY`·`JWT_USER_REFRESH_SECRET_KEY`·`JWT_ADMIN_ACCESS_SECRET_KEY`를 서로 다른 값으로 쓴다. access와 refresh의 키를 나눠 refresh 토큰이 access 검증을 통과하지 못하게 한다. 사용자 요청으로 정책 01 §6.3·07 §4.9·08에 반영했다.
- **환경변수 추가 순서:** 값이 필요한 기능을 작업할 때 스키마와 `apps/server/.env.example`에 키를 추가하고, `main`에 병합하기 전에 SSM `/gilnyang/prod/server/`에 등록한다. 배포 스크립트가 이 경로의 값을 모두 가져간다.
- **검증(설치):** 설치 버전 일치, server typecheck·lint, `pnpm peers check`, 두 패키지의 import를 확인했다.
- **검증(코드 적용):** typecheck·lint·Prettier가 통과했다. 빌드 결과물을 실행해 `DATABASE_URL`이 없거나 형식이 틀리면 값 노출 없이 시작에 실패하고, 로컬 `.env.development`로는 `/health`가 200을 돌려주는 것을 확인했다. DB 접속과 Docker 이미지는 확인하지 않았다(이미지는 CI에서 검사).

### Prisma 연결 (2026-12-17)

A 담당 사용자 요청이다. Prisma 8 런타임은 `PrismaClient`·`$connect`·`$transaction`이 없는 구조라 정책 00·01의 해당 표현과 모양이 다르다. 정책 원문은 수정하지 않았다(사용자 결정, 정책 미개정).

- **구성:** `apps/server/src/database/prisma.service.ts`가 `postgres<Contract>({ contract, url, extensions: [postgis] })`로 클라이언트를 만들어 `db`로 노출한다. `contract`는 `contractFromJson<Contract>(contract.json)`, `url`은 `ConfigService`의 `DATABASE_URL`이다. `extensions: [postgis]`가 없으면 클라이언트 생성이 실패한다. `prisma.module.ts`는 `@Global()`이라 다른 모듈은 `imports` 없이 `PrismaService`만 주입하면 되고, `app.module.ts`에 등록했다.
- **사용:** 조회는 `this.prisma.db.orm.public.<모델>`, 트랜잭션은 `this.prisma.db.transaction(async (tx) => ...)`이다.
- **연결 시점:** 풀은 첫 조회 때 열린다(`connect()`는 접속 확인이 아니다). 그래서 시작 로그용으로 `User.first()`를 한 번 실행해 `DB 연결 성공`·`DB 연결 실패`를 남기고, 실패해도 던지지 않아 터널이 없는 팀원도 서버는 시작한다. `DATABASE_URL`이나 비밀번호는 로그에 남기지 않는다.
- **종료:** `onApplicationShutdown`에서 `db.close()`를 호출하고 `DB 연결 종료`를 남긴다. 처리 중인 요청이 끝난 뒤에 실행되도록 `onModuleDestroy`가 아닌 이 훅을 쓴다(`graceful-shutdown.ts` 순서).
- **`Tx` 타입:** `common/transaction/transaction.types.ts`가 `db.transaction` 콜백이 받는 `tx`의 타입을 `Tx`로 내보낸다. 다른 담당은 `tx`를 받는 함수 매개변수에 `import type { Tx }`로 쓴다. D 스텁(`care-logs`·`feeding-sos`·`guardian`)의 임시 `type Tx = unknown;`은 각 담당이 교체한다. 정책 01의 `afterCommit` 코드는 개념 예시이고 `common/transaction/after-commit.ts`는 아직 스텁이다.
- **로컬 접속:** `.env.development`의 `DATABASE_URL`에 비밀번호와 터널의 로컬 포트를 넣는다(실습용처럼 비밀번호 없는 주소를 넣으면 `client password must be a string` 오류가 난다). 로컬 터널 주소는 `localhost`라서 `sslmode=no-verify`를 쓴다.
- **검증:** typecheck·ESLint·Prettier 통과, `pnpm build` 후 `dist/prisma/contract.json` 포함 확인, 빌드 결과(`node dist/main.js`)를 SSM 터널로 실행해 `DB 연결 성공`, SIGTERM 수신 시 `DB 연결 종료` 로그와 종료 코드 0을 확인했다.
- **미검증·후속:** `/health`의 DB 확인(`SELECT 1`)은 배포 헬스 체크에 영향을 주므로 제한 시간과 실패 시 동작을 팀과 정한 뒤 별도 PR로 한다. `db.transaction` 실제 실행과 `afterCommit` 구현은 하지 않았다(시드는 아래 "시드" 항목). `Ctrl+C`(SIGINT) 종료 코드는 터미널에서 130으로 보였고 `kill -TERM` 방식으로는 0이었다(운영은 SIGTERM).

### 시드 (2026-12-17)

A 담당 사용자 요청·승인이다. 정책 01 "개발용 로그인 우회 · 시드"의 시드 부분이며 `login-as` 우회는 토큰·쿠키 작업 뒤에 한다.

- **파일·실행:** `apps/server/scripts/seed.ts`, `pnpm seed`(= `node --env-file=.env.development scripts/seed.ts`, Node의 TypeScript 직접 실행). `apps/server`에서 SSM 터널을 연 상태로 실행한다.
- **넣는 데이터:** 집사(`테스트집사`)·수호집사(`테스트수호`, `promotionType=EVIDENCE`, `promotedAt`)·정지 사용자(`테스트정지`, `suspendedAt`)와 추가 사용자 집사2·집사3·수호집사2(두 명 이상이 필요한 SOS·초대 코드·알림·동네 범위 시험용, 2026-12-17 사용자 결정으로 6명), 운영자 1명. 새 사용자는 목록 맨 아래에 추가하며 이미 만든 사용자는 건너뛰므로 기존 id는 바뀌지 않는다. 사용자는 `provider='dev'`, `socialId='seed-butler'` 등으로 구분해 실제 카카오·네이버 계정과 겹치지 않고, 시드 사용자만 골라 지울 수 있다(사용자 결정 A안). id는 지정하지 않고 집사를 먼저 넣어 빈 테이블이면 1이 된다(가드 틀 `DEV_USER.id`와 맞추기 위함). 수호집사의 동네는 C 함수 이후로 미뤘다.
- **운영자 계정:** 이메일·비밀번호는 로컬 `.env.development`의 `SEED_ADMIN_EMAIL`·`SEED_ADMIN_PASSWORD`로만 받는다. 서버는 읽지 않으므로 SSM에 등록하지 않고 커밋하지 않는다. DB에는 `bcrypt`(비용 12) 해시만 저장한다. 검증 규칙은 중프(bias-photo) `auth.dto.js`를 참고했다: 이메일 형식·소문자 변환·120자 이하(`admins.email` 길이), 비밀번호 8~12자·영문+숫자. 정책 01 §7.1에는 비밀번호 규칙이 없고, 이 규칙을 A1 로그인 DTO(`class-validator`)에 그대로 쓸지는 정해지지 않았다.
- **안전장치:** `NODE_ENV=development`가 아니면 실행하지 않는다. 이미 있으면 건너뛰고(운영자 비밀번호도 바꾸지 않음) 삭제·초기화는 하지 않는다. 한 트랜잭션이라 실패하면 전체를 되돌린다. 비밀번호·해시·접속 정보는 출력하지 않는다.
- **검증:** typecheck·lint·Prettier 통과, 환경변수 오류·운영 차단 경로를 DB 접속 없이 확인했다. 공용 개발 DB에 실행해 사용자 6명(처음 3명은 같은 `created_at`으로 한 트랜잭션)과 운영자 1명이 들어갔고, 재실행 시 모두 건너뛰는 것과 DBeaver의 데이터를 확인했다(`db.transaction` 실제 동작 포함). 공용 DB라서 팀에 알린 뒤 실행한다.

### 토큰·쿠키 환경변수 (2026-12-17)

A 담당 사용자 요청이며 토큰·쿠키 작업의 1~2단계다(정책 01 §6.3). 1단계는 환경변수·상수, 2단계는 `TokenService`다. 쿠키 서비스(`CookieService`, 3단계)는 아래 절을 따른다.

- **서명 키 3개(필수):** `JWT_USER_ACCESS_SECRET_KEY`·`JWT_USER_REFRESH_SECRET_KEY`·`JWT_ADMIN_ACCESS_SECRET_KEY`는 32자 이상이고 **셋 다 서로 달라야** 한다(어긋나면 서버가 시작하지 않고 오류에는 변수 이름만 나온다). 팀이 공유한 개발용 값을 각자 `.env.development`에 넣는다. **운영용 키는 개발용과 다른 값**으로 `main` 병합 전에 SSM `/gilnyang/prod/server/`에 등록해야 하며, 없으면 배포된 서버가 시작하지 않는다.
- **유효 기간(선택, 초):** `JWT_USER_ACCESS_TTL_SECONDS`·`JWT_USER_REFRESH_TTL_SECONDS`·`JWT_USER_REFRESH_MAX_LIFETIME_SECONDS`·`JWT_ADMIN_ACCESS_TTL_SECONDS`. 정하지 않으면 `apps/server/src/common/constants/auth-constant.ts`의 정책 값(30분·14일·90일·8시간)을 쓴다. 정책 01 §6.3이 "유효 기간 숫자는 모두 환경 변수"로 정해서 상수를 환경변수 기본값으로 연결했다. 시계 차이 30초 여유(`TOKEN_CLOCK_TOLERANCE_SECONDS`)는 환경변수가 아닌 고정 상수다.
- **`AUTH_COOKIE_PREFIX_ENABLED`(선택, 기본 `true`):** `false`이면 쿠키 이름의 `__Host-`·`__Secure-` 접두사와 `Secure`를 끈다. 접두사 쿠키는 HTTPS가 아니면 브라우저가 저장을 거부할 수 있어 로컬 HTTP용으로 둔 스위치다(정책 01 §6.3 "환경 변수로 접두사를 끌 수 있게"). 운영은 기본값(켬)이다. 환경변수는 문자열이라 `'true'`·`'false'`만 받고 `z.coerce.boolean()`은 쓰지 않는다(`'false'`도 true가 된다).
- **상수 파일:** 시간 단위 상수는 `apps/server/src/common/constants/time.ts`(server에만 둠, 프론트에서 쓸 일이 없음), 토큰 유효 기간은 `auth-constant.ts`다. 둘 다 중프(bias-photo)의 `time.js`·`auth-constant.js`를 TypeScript로 옮겨 정책 값으로 바꿨다. 중프의 로그인 시도 제한 상수는 정책에 없어 가져오지 않았다.
- **이름 결정(사용자 결정):** refresh 토큰에 넣는 "처음 로그인 시각" 필드 이름은 `fia`(first issued at)로 한다. 정책에는 이름이 없다.
- **`TokenService`(`apps/server/src/auth/token.service.ts`):** `@nestjs/jwt`의 `JwtService`로 사용자 access·refresh, 어드민 access 토큰을 발급·검증한다. 서명 키·유효 기간은 `ConfigService`로 읽고, 발급은 id만 받으며, 검증 실패(위조·만료·형식 오류)는 예외 대신 `null`이다. 알고리즘은 `HS256`으로 고정하고 시계 차이 30초를 허용한다. refresh는 `fia` 기준 90일 상한을 넘으면 거절하고, 갱신 시 `fia`를 그대로 넘긴다. `AuthModule`에 `JwtModule.register({})`(키는 호출마다 넘김)와 `TokenService`를 등록·export하고 `app.module.ts`의 사용자 API 모듈에 `AuthModule`을 넣었다(컨트롤러가 없어 라우트는 없음).
- **토큰 필드 이름(사용자 결정, 정책 미개정):** 정책 01 §6.3은 id를 `sub`로 적었지만 사용자 토큰은 `userId`, 어드민 토큰은 `adminId`로 쓴다. 검증 결과를 그대로 `userId`로 읽어 이름을 바꿔 옮기지 않기 위해서다. 토큰에는 id(와 `iat`·`exp`, refresh는 `fia`)만 넣고 role·status는 넣지 않는다(가드가 매 요청 DB에서 읽음).
- **검증:** typecheck·lint·Prettier, Vitest `env.validation.test.ts` 10개(기본값 적용, 문자열 숫자 덮어쓰기, 잘못된 값 거절, `'false'` 처리, 키 짧음·누락, 키 3쌍 중복 거절, 오류에 키 값 미노출)와 `token.service.test.ts` 12개(종류별 발급·검증, 다른 키·다른 알고리즘·변조·잘못된 형식 거절, 만료 경계 ±30초, refresh 90일 상한·`fia` 유지)를 확인했다. `AuthModule` 등록 후 서버 시작(DB는 꺼 둠)에서 DI 오류가 없음을 사용자가 확인했다. `main` 병합 시 SSM 키가 없을 때의 배포 동작은 확인하지 않았다.

### 쿠키 서비스 `CookieService` (2026-12-18)

A 담당 사용자 요청이며 토큰·쿠키 작업의 3단계다(정책 01 §6.3). 토큰을 만드는 것은 `TokenService`이고, 이 서비스는 토큰을 쿠키로 담고 지우고 읽기만 한다.

- **구성:** `apps/server/src/auth/cookie.service.ts`를 `AuthModule`에 등록·export했다. 쿠키 이름의 기본 부분과 refresh 경로는 `common/constants/auth-constant.ts`의 `COOKIE_BASE_NAMES`·`USER_REFRESH_COOKIE_PATH`에 둔다.
- **쿠키 3종:** 사용자 access `__Host-gn_at`(경로 `/`, 기본 30분), 사용자 refresh `__Secure-gn_rt`(경로 `/api/v1/auth/refresh`, 기본 14일), 어드민 access `__Host-gn_admin_at`(경로 `/`, 기본 8시간). 모두 `HttpOnly`·`SameSite=Lax`, `Domain` 없음. refresh는 경로가 `/`가 아니라 `__Host-`를 쓸 수 없어 `__Secure-`다. 유효 기간은 `JWT_*_TTL_SECONDS`(환경변수)를 따른다.
- **메서드:** `setUserCookies(res, { accessToken, refreshToken })`·`setAdminCookies(res, { accessToken })`, `clearUserCookies(res)`·`clearAdminCookies(res)`(발급 때와 같은 이름·경로·옵션으로 지움), `getUserAccessToken`·`getUserRefreshToken`·`getAdminAccessToken(req)`(없으면 `null`, `cookie-parser`가 읽은 `req.cookies` 사용, 5단계 가드가 사용).
- **로컬 개발:** `AUTH_COOKIE_PREFIX_ENABLED=false`이면 이름이 `gn_at`·`gn_rt`·`gn_admin_at`이 되고 `Secure`가 꺼진다. 운영은 기본값(켬). 로컬 HTTP에서 쿠키가 저장되지 않으면 `.env.development`에 `AUTH_COOKIE_PREFIX_ENABLED=false`를 넣었는지 확인한다(`.env.development`는 커밋하지 않음).
- **90일 상한:** refresh 쿠키 `Max-Age`는 14일로 고정이고, 처음 로그인부터 90일은 refresh 처리(6단계)에서 토큰의 `fia`로 검사한다.
- **범위 밖:** 소셜 로그인 임시 쿠키(nonce·verifier)는 정책 쿠키 3종에 없어 7단계에서 정한다.
- **검증:** typecheck·lint·Prettier와 임시 Vitest(접두사 켬·끔의 이름·경로·`Secure`·`Max-Age`, 삭제 옵션, 읽기 `null`)를 확인했다. 테스트 파일은 사용자 결정으로 남기지 않았다. 이 서비스를 호출하는 `login-as`(4단계)로 curl에서 `Set-Cookie`가 내려오는 것까지 확인했고, 실제 브라우저 저장은 확인하지 않았다(미검증).

### 전역 검증 파이프 (2026-12-18)

A 담당 사용자 요청이다(정책 06 §1.3·§1.4, 00 §5.4). 요청 DTO의 `class-validator` 데코레이터를 서버 전체에서 실제로 실행한다.

- **구성:** Nest 기본 `ValidationPipe`를 `createValidationPipe()`(`apps/server/src/common/pipes/validation.pipe.ts`)로 만들어 `main.ts`에서 `app.useGlobalPipes(...)`로 등록했다. 테스트가 같은 옵션을 쓰도록 함수로 감쌌다.
- **옵션:** `whitelist: true`(DTO에 없는 필드 삭제), `forbidNonWhitelisted: true`(DTO에 없는 필드가 오면 400), `transform: true`(요청 값을 DTO 클래스 인스턴스로 변환).
- **주의(다른 담당):** `whitelist` 때문에 **검증 데코레이터가 하나도 없는 요청 DTO 필드는 삭제**된다. 요청 DTO는 필드마다 데코레이터를 붙인다. 응답 DTO는 검사하지 않는다. 글자 수는 `MaxLength` 대신 `@GraphemeLength`(아래)를 쓴다.
- **범위 밖:** 검증 실패 응답은 Nest 기본 모양(`message` 배열)이다. 정책 06 §1.3의 `{ code, message }` 통일은 공통 오류 필터 작업에서 한다.
- **검증:** typecheck·lint·Prettier, Vitest `validation.pipe.test.ts` 6개(정상 통과·DTO 인스턴스 변환, 선택 필드, 타입 오류·필수 누락·없는 필드 거절, 오류에 필드 이름 포함)를 확인했다. 현재 요청 DTO(B 담당) 중 데코레이터 없는 필드는 없음을 코드 분석으로 확인했다(없던 72개는 모두 응답 DTO). 서버 시작은 사용자가 확인한다.

### 개발용 사용자 헤더 (2026-12-18)

A 담당 사용자 요청이다(D 담당 요청, 정책 01 §6.1의 개발용 우회 전 임시 방편). 공용 개발 DB에는 집사·수호집사·정지 사용자가 있으므로, 요청마다 사용자를 바꿔 시험하게 한다.

- **구성:** `apps/server/src/common/guards/dev-user.ts`의 `DEV_USER_HEADER`(`x-dev-user-id`)와 `resolveDevUser(prisma, header)`를 `AuthGuard`·`OptionalAuthGuard`가 호출한다. 두 가드는 `PrismaService`를 생성자로 주입받고 `canActivate`가 `async`다.
- **동작:** `NODE_ENV`가 development·test가 아니면 헤더를 읽지 않는다(`AuthGuard`는 401, `OptionalAuthGuard`는 사용자 없이 통과). 헤더가 없거나 빈 값이면 DB 조회 없이 `DEV_USER`를 담아 터널 없이도 시험할 수 있다. 헤더가 있으면 `Number()`로 바꿔 정수가 아니면 401, `User.first({ id })`로 조회해 없으면 401, 있으면 DB의 `id`·`role`·`status`를 담는다. 정지 사용자도 담으며 403 `USER_SUSPENDED`는 `SuspendedUserGuard`가 낸다.
- **시드 id(`pnpm seed` 입력 순서):** 1 집사, 2 수호집사, 3 정지, 4 집사2, 5 집사3, 6 수호집사2. 시험 예: `curl -H 'x-dev-user-id: 2' …`.
- **범위 밖:** 어드민(`AdminAuthGuard`)에는 적용하지 않는다. 진짜 토큰 검사(`CookieService`·실제 가드)로 바꿀 때 이 헤더와 `DEV_USER` 우회를 함께 제거한다.
- **검증:** typecheck·lint·Prettier, Vitest `auth.guard.test.ts` 16개(헤더 없음·빈 값, 정상 조회, 정지 사용자, 정수 아님 4종, 없는 id, 운영 환경에서 헤더 무시와 DB 미조회)를 확인했다. Vitest는 DB를 가짜로 대체했다. 실제 확인은 공용 개발 DB(SSM 터널)에서 서버를 켜고 `GET /api/v1/cats/cared`로 헤더 없음(통과)·`2`(통과)·`3`(403)·`999`(401)·`abc`(401)를 curl로 시험해 예상대로임을 확인했다(사용자 확인, 읽기만 수행).

### 글자 수 검사 `@GraphemeLength` (2026-12-18)

A 담당 사용자 요청이다(정책 00 §5.4, 01, 07). 이모지 1개를 1자로 세는 요청 DTO용 데코레이터다.

- **구성:** `apps/server/src/common/decorators/grapheme-length.decorator.ts`의 `GraphemeLength(min, max, validationOptions?)`가 `class-validator`의 `registerDecorator`로 등록되고, 글자 수는 `@gilnyang/shared`의 `countGraphemes`로 센다. 프론트와 같은 계산이라 결과가 같다.
- **사용:** DTO 필드 위에 `@GraphemeLength(TEXT_LENGTH.catName.min, TEXT_LENGTH.catName.max)`처럼 붙인다. 범위는 `@gilnyang/shared`의 `TEXT_LENGTH`를 쓴다. `MaxLength`·`MinLength`는 이모지를 2자 이상으로 세므로 쓰지 않는다.
- **동작:** 문자열이 아니면 거절하고, 최소 0이면 빈 문자열은 통과한다. 값이 없을 수 있는 필드는 `@IsOptional()`과 함께 쓴다. 기본 메시지는 `N~M자로 입력해 주세요`이고 `validationOptions`의 `message`로 덮어쓸 수 있다. 앞뒤 공백은 자르지 않는다(호출하는 쪽 책임). Swagger의 `minLength`·`maxLength`는 DTO 작성자가 `@ApiProperty`로 따로 적는다.
- **검증:** typecheck·lint·Prettier, Vitest `grapheme-length.decorator.test.ts` 10개(범위 경계, 이모지·가족 이모지·국기 1자, 문자열 아닌 값 거절, `@IsOptional`, 기본·사용자 지정 메시지)를 확인했다. 서버 전체 테스트도 통과했다. B 담당 `cats` DTO의 `MaxLength`·`MinLength`는 이 데코레이터로 교체한다.

### 개발용 로그인 우회 `login-as` (2026-12-18)

A 담당 사용자 요청이며 토큰·쿠키 작업의 4단계다(정책 01 "개발용 로그인 우회 · 시드"). 소셜 로그인 없이 시드 계정으로 로그인해 가드·화면을 시험하는 개발용이다.

- **구성:** 사용자 `apps/server/src/login-as/`(`DevController`·`DevService`·`DevModule`, DTO `PostDevLoginAsDto`), 어드민 `apps/server/src/admin/login-as/`(`AdminDevController`·`AdminDevService`·`AdminDevModule`). 둘 다 `AuthModule`을 import해 `TokenService`·`CookieService`를 쓴다.
- **주소·응답:** 사용자 `POST /api/v1/dev/login-as`, body 선택값 `role`(`BUTLER`·`GUARDIAN_BUTLER`)·`status`(`ACTIVE`·`SUSPENDED`)·`userId`(1 이상 정수), 응답 `{ id, nickname, role, status }`. 어드민 `POST /api/admin/v1/dev/login-as`, body 없음, 응답 `{ id }`(이메일 미포함). 둘 다 200이고 쿠키로 토큰을 내린다(응답 body에 토큰 없음).
- **대상 제한:** 사용자는 `provider='dev'`인 시드 사용자만(`userId` 없으면 `role` 기본 `BUTLER`·`status` 기본 `ACTIVE` 중 id가 가장 작은 1명), 어드민은 `Admin` 중 id가 가장 작은 1명이다. 없으면 404(`pnpm seed` 안내 문구).
- **운영 차단:** `app.module.ts`의 `DEV_USER_MODULES`·`DEV_ADMIN_MODULES`가 `NODE_ENV=production`이면 빈 배열이라 라우트가 없고, 서비스도 `isStubAllowed()`(개발·테스트만 허용)로 404를 낸다. 진짜 로그인이 생기면 이 모듈과 `x-dev-user-id` 헤더·`DEV_USER` 우회를 함께 제거한다.
- **로컬 쿠키:** `.env.development`에 `AUTH_COOKIE_PREFIX_ENABLED=false`가 없으면 `Secure` 쿠키라 Safari는 `localhost`에서 저장하지 않는다(Chrome은 저장).
- **검증:** typecheck·lint·Prettier와 공용 개발 DB(SSM 터널)에서 서버를 켜고 curl로 확인했다. 사용자: 기본(id 1)·`GUARDIAN_BUTLER`(id 2)·`SUSPENDED`(id 3)는 200, `userId` 999는 404, `role: ADMIN`은 400, 쿠키 `__Host-gn_at`(`Max-Age=1800`)·`__Secure-gn_rt`(`Path=/api/v1/auth/refresh`, `Max-Age=1209600`). 어드민: 200 `{"id":1}`, `__Host-gn_admin_at`(`Path=/`, `Max-Age=28800`). 쿠키 값은 출력하지 않았다. **Vitest는 사용자 결정으로 만들지 않았다.** 운영(`NODE_ENV=production`)에서 404인지와 브라우저 저장은 확인하지 않았다(미검증).

### 커밋 후 실행 `afterCommit` (2026-12-18)

A 담당(제이) 사용자 요청이다(정책 01 §3.8·§6.1, 00 §6.5). 알림처럼 "저장이 확정된 뒤에만" 해야 하는 일을 등록하는 도우미다. 정책 01의 코드 예시는 `prisma.$transaction`이지만 Prisma 8에는 없어 `db.transaction`으로 쓴다(정책 미개정, 사용자 결정).

- **왜 감싸나:** Prisma 8의 `db.transaction(fn)`에는 커밋 뒤 훅이 없다. 그래서 `PrismaService` 생성자가 `enableAfterCommit(this.db)`로 `db.transaction`을 같은 이름·같은 시그니처로 감싼다(사용자 결정: 팀원이 쓰는 호출 방식 유지). `db` 객체는 그대로이고 `transaction` 값만 바뀌어 `db.orm`·`db.close` 등은 영향이 없다. Prisma 런타임이 `await transaction.commit()` 뒤에 결과를 돌려주므로(`runAndSettleTransaction`) `transaction()`이 resolve된 직후가 곧 커밋 직후다.
- **사용:**
  ```ts
  await this.prisma.db.transaction(async (tx) => {
    await this.repository.close(tx, sosId);
    afterCommit(tx, () => this.notificationService.notify({/* ... */})); // 커밋 뒤에만 실행
  });
  ```
  남이 넘겨준 `tx`(예: D의 `closeActiveBySpot(tx, ...)`)에도 등록할 수 있고, 실행은 트랜잭션을 연 쪽이 커밋할 때 한다.
- **규칙:** 등록 순서대로 하나씩 `await` 실행한다. 롤백(콜백이나 커밋이 오류)이면 등록한 함수를 모두 버리고 오류는 그대로 던진다. 등록한 함수가 실패하면 `Logger.error`만 남기고 던지지 않으며 다음 함수는 계속 실행한다(이미 커밋된 데이터는 되돌리지 않음).
- **제약:** 바깥(맨 처음) 트랜잭션의 `tx`에만 등록한다. `tx.transaction(...)`으로 연 안쪽(savepoint) `tx`, 이미 끝난 트랜잭션의 `tx`, `PrismaService`를 거치지 않은 `tx`에 등록하면 오류를 던진다(알림이 조용히 사라지지 않게 하려는 것이다).
- **구현 선택:** 정책은 AsyncLocalStorage 래퍼를 예로 들고 세부는 A가 정한다고 했다. 남이 넘겨준 `tx`에도 등록해야 하고 `tx` 객체가 트랜잭션마다 하나라서 `tx`를 키로 한 `WeakMap`이 더 단순해 이 방식을 택했다(정책 미개정).
- **테스트 예시(D 등 서비스 테스트용):** 가짜 db를 만들어 `enableAfterCommit(db)`를 적용하고, 서비스에 그 db를 가진 `PrismaService` 대역을 넣는다. 가짜 `transaction`이 "콜백이 끝나면 커밋"을 흉내 내면 된다. 구체 코드는 `after-commit.test.ts`의 `createFakeDb`를 참고한다. 가짜 `tx`를 `enableAfterCommit` 없이 `afterCommit`에 넘기면 위 제약 때문에 오류가 나므로, 서비스 테스트에서 알림 호출 자체를 확인하려면 `afterCommit` 모듈을 `vi.mock`해도 된다.
- **검증:** Vitest `after-commit.test.ts` 11개(커밋 후·등록 순서, 반환값, 롤백 시 미실행, 커밋 실패 시 미실행, 함수 실패 시 로그만·다음 함수 계속, 남이 넘겨준 `tx`, 트랜잭션별 목록 분리, 래퍼 밖·중첩·커밋 뒤 재등록 오류, `orm`·`close` 유지·옵션 전달)와 typecheck·lint·Prettier, 서버 전체 테스트를 확인했다. Vitest는 DB를 가짜로 대체했다.
- **실제 DB 검증(2026-12-18, 사용자 실행·확인):** 임시 스크립트(커밋하지 않고 삭제)를 공용 개발 DB(SSM 터널)에서 실행해 `db.orm` 조회, 커밋 시 다른 연결에서 행이 보이는 시점(=커밋 이후)에 실행, 롤백 시 미실행·오류 전달·행 없음, 사용자 콜백의 `tx`로 등록 성공(동일성), 중첩 `tx` 거절, 함수 실패 시 오류 미전파·커밋된 행 유지, `db.close()` 정상을 모두 확인했다. 확인용 알림 행 2개는 스크립트가 삭제했다.
- **후속:** `NotificationService.notify`와 웹 푸시는 이 작업에 포함하지 않았다.

### 알림 저장 `NotificationService.notify` · 알림함 API (2026-12-18~19)

A 담당(제이) 사용자 요청이다(정책 01 §3.8·§6.5, 00 §6.5). 알림함(`notifications` 테이블)에 한 건 **저장만** 한다. 웹 푸시는 정책대로 폴리싱 단계에 연결하며(서비스에 TODO), `sendNoticePush`·푸시 구독 API는 이 작업에 포함하지 않았다. 알림함 API 3개는 같은 브랜치의 두 번째 커밋에서 만들었다(아래 "알림함 API").

- **호출 방법(알림을 보내는 쪽):** 내 모듈에 `imports: [NotificationsModule]`을 넣고(`@Global` 아님, `PrismaService`만 전역) `NotificationService`를 주입받아, **반드시 `afterCommit(tx, () => this.notificationService.notify({...}))` 안에서** 부른다. `notify`는 `afterCommit`을 직접 부르지 않는다(정책 §6.5).
- **입력:** 정책 표의 여섯 키를 모두 필수로 받는다 — `userId`, `type`(12종), `title`, `targetName`, `targetType`, `targetId`. 이동 대상에 id가 없으면(`MY_HOME`·`INVITE_CODES` 등) `targetType`·`targetId`를 `null`로 넘긴다(ERD NULL 허용). 타입·이동 대상 상수는 `notifications/notification.types.ts`의 `NOTIFICATION_TYPE`·`NOTIFICATION_TARGET_TYPE`.
- **12종 기준:** `SOS_CREATED`(13번째)는 정책에 "팀 확인 필요"로만 있어 넣지 않았다. 확정되면 타입 파일 한 줄 추가와 ERD `type` 설명 갱신이 함께 필요하다.
- **저장 실패:** `title`(100자)·`targetName`(60자)은 자르지 않는다. 초과·없는 `userId` 등으로 저장이 실패하면 오류를 그대로 던지고, `afterCommit`이 로그만 남기며 이미 커밋된 데이터는 그대로다.
- **구조:** `NotificationService`(정책·호출부 TODO와 같은 단수) → `NotificationsRepository.create`(`prisma.db.orm.public.Notification.create`). 커밋 뒤에 불리므로 `tx`를 받지 않는다. `isRead`·`createdAt`은 DB 기본값에 맡긴다. `app.module.ts`의 `USER_API_MODULES`에 `NotificationsModule`을 추가했다.
- **검증:** Vitest 10개(서비스: 입력 전달·`null` 전달·오류 전파·타입 12종·이동 대상 5종, 리포지토리: 가짜 Prisma로 여섯 컬럼·`null`·`isRead`/`createdAt` 미전달·오류 전파)와 typecheck·lint·Prettier, 서버 전체 테스트를 확인했다. **실제 DB INSERT와 `afterCommit` + `notify` 조합(커밋 뒤에만 저장, 롤백 시 저장 안 됨)은 확인하지 않았다(미검증).**
- **후속:** 호출하는 쪽(D·B 등)의 TODO를 실제 `afterCommit`+`notify`로 바꾸는 일은 각 담당이 한다. D 스텁의 임시 `type Tx = unknown` 교체도 각 담당 몫이다.

**알림함 API (2026-12-19, 정책 01 §6.5·§8.1, 06 §2):** 가드는 셋 다 `MaintenanceGuard`·`AuthGuard`·`SuspendedUserGuard`(M, A, S)다.

- **`GET /notifications?cursor&limit`:** 내 알림만 `id` 내림차순(최신순). 리포지토리가 `limit + 1`개를 읽어 서비스가 다음 페이지 여부를 판단하고, `nextCursor`는 보여 준 마지막 알림 id(없으면 `null`)다. `limit` 기본 20·최대 50(안부 탭과 같은 값). 응답 `{ items, nextCursor }`, 시각 `createdAt`은 KST ISO(`+09:00`).
- **`PATCH /notifications/:id/read`:** `id`와 `userId`를 둘 다 걸어 `isRead`만 `true`로 바꾼다. 바뀐 행이 0이면(없는 알림·남의 알림) 구분 없이 404(`알림을 찾을 수 없어요.`), 이미 읽은 알림은 200이다. `:id`가 숫자가 아니면 `ParseIntPipe`가 400이다. 응답 `{ id, isRead: true }`.
- **`GET /notifications/unread-count`:** `{ activityCount, noticeCount, totalCount }`. 공지는 정책대로 E 서비스를 쓰지 않고 `notices`·`notice_reads`를 리포지토리에서 직접 조회한다(`Notice.reads.none(...)`).
- **정책에 없어 정한 값(정책 미개정):** 응답 필드 이름(`items`·`nextCursor`·`activityCount` 등), `limit` 기본값·상한, 커서가 마지막 알림 `id`인 것, 새 오류 code 없이 메시지만 쓰는 404.
- **팀 확인 전:** 정책 01 §6.5의 "가입 이후 공지만 안 읽음으로 센다" 제안이 확정되지 않아, 삭제되지 않은 공지 중 내가 안 읽은 것을 전부 센다. 확정되면 `countUnreadNotices`에 조건 한 줄을 더한다.
- **검증:** Vitest 26개(서비스: 다음 페이지 판단·`nextCursor`·기본 `limit`·KST 변환·404·합산, 리포지토리: 가짜 Prisma로 `userId` 조건·커서 조건·`limit + 1`·`id`+`userId` 갱신), typecheck·lint·Prettier, 서버 전체 테스트를 확인했다. 컴파일된 앱(`dist`)을 가짜 DB로 띄워 실제 HTTP 12건을 확인했다(성공 응답과 `nextCursor`, `limit`·`cursor` 잘못된 값·모르는 쿼리·`:id` 문자 400, 바뀐 행 0건 404, `NODE_ENV=production`에서 401). 주소 앞부분 `/api/v1`은 이 확인에서 `setGlobalPrefix`로 흉내 냈고 실제 `RouterModule` 경로는 확인하지 않았다.
- **미검증:** 공용 개발 DB에서의 실제 조회·갱신·개수(특히 `reads.none` 쿼리가 SQL로 맞게 나가는지), `x-dev-user-id` 헤더를 쓴 curl, 실제 `RouterModule`을 거친 주소, `afterCommit`+`notify` 조합.

- **탈퇴자 알림 동시성 보강(2026-12-22, PR #125 E의 동시성 검토 반영, 브랜치 `fix/notify-withdrawn-lock`):** `afterCommit`의 `notify`와 같은 사람의 탈퇴가 겹치면(PostgreSQL 기본 격리 READ COMMITTED) 탈퇴가 알림을 지운 뒤에 알림이 저장되어 탈퇴자 알림이 남을 수 있었다(정책 01 §6.7 "알림은 탈퇴 시 삭제"와 어긋남). `NotificationsRepository.create`가 새 짧은 트랜잭션 안에서 받는 사람의 `users` 행을 `FOR SHARE`(`.forShare()`)로 잠가 `status`를 읽고, `WITHDRAWN`이면 저장하지 않고 `false`, 아니면 저장하고 `true`를 돌려준다. `notify`(`Promise<void>`)는 `false`일 때 조용히 끝나고 디버그 로그 한 줄(userId·type만, 제목·대상 이름 없음)만 남긴다. 한 곳을 고쳐 B·D·E의 `afterCommit` 호출 8곳이 함께 해결되며 호출하는 쪽은 수정이 없다. **E의 제안과 같고 E가 정하지 않은 부분만 채웠다:** 없는 사용자 id는 건너뛰지 않고 외래키 오류를 그대로 던지고(호출하는 쪽 버그를 알 수 있게), 정지(`SUSPENDED`) 사용자는 여기서 거르지 않으며(정책 01 §7.2는 호출하는 쪽 몫), 저장 함수가 저장 여부(`boolean`)를 돌려줘 이후 웹 푸시는 저장했을 때만 보낼 수 있게 했다(푸시는 아직 없음, 주석만). **이 보장은 탈퇴 트랜잭션이 정책 §6.7 순서(`users` 익명화 먼저, `notifications` 삭제는 마지막)를 지킬 때만 성립한다. 탈퇴 API(`DELETE /users/me`)를 만들 때 이 순서를 지킨다.** Vitest `notifications.repository.test.ts`·`notifications.service.test.ts` 39개(활동 중·정지 저장, 탈퇴 건너뜀, 없는 사용자 외래키 오류, `forShare`·잠금→읽기→저장 순서, 같은 `tx`로 저장, 잠금 오류 시 저장 안 함, 건너뜀 로그 수준)와 변이 시험(탈퇴 확인 제거·잠금 제거·건너뜀 처리 제거·트랜잭션 밖 저장)으로 시험이 실패함을 확인했다. **미검증:** 실제 DB에서 두 트랜잭션을 겹쳐 세 경우(탈퇴 수정 중·탈퇴 커밋됨·`notify` 잠금이 먼저)를 시험하지 않았고(가짜 Prisma 단위 시험만), `forShare`가 사용자 행의 다른 수정을 막는 정도(알림 저장 한 번 동안)도 측정하지 않았다. 잠금 대신 Cron ③에서 탈퇴자 알림을 청소하는 보조 방법은 쓰지 않았다.

### 내 정보 조회 `GET /me` (2026-12-19)

A 담당 사용자 요청이다(정책 01 §6.4·§8.3). 프론트가 로그인 여부·역할·승급 심사 상태를 확인하는 유일한 API다(토큰을 풀어 역할을 판단하지 않는다).

- **구성:** `apps/server/src/users/`의 `UsersController`(`@Controller('me')`, 가드 `MaintenanceGuard`·`AuthGuard`·`SuspendedUserGuard`)·`UsersService.getMe`·`UsersRepository`(`findById`·`findLatestApplication`)·`dto/get-me.dto.ts`·`UsersModule`(`UploadsModule` import, `UsersService` export). `app.module.ts`의 `USER_API_MODULES`에 등록했다. `DELETE /users/me`(탈퇴)는 정책 00 §6.5에 따라 `UsersModule`이 아닌 탈퇴 전용 모듈에 둔다.
- **응답:** `{ id, nickname, profileImageUrl, provider, role, status, latestApplication }`. `profileImageUrl`은 DB의 비공개 S3 키를 `ImageUrlService.sign`으로 5분 서명 URL로 바꾼 값이며 키가 없으면 `null`(프론트가 기본 이미지)이다. 서명 URL은 저장하지 않는다. `latestApplication`은 최근 승급 신청의 `{ status, createdAt }`이고 없으면 `null`이다. `createdAt`은 `toKst(...).format()`으로 `+09:00` 형식이다.
- **승급 신청 읽기:** 심사 상태는 D 테이블(`GuardianApplication`)을 repository에서 직접 `SELECT`한다. D 서비스는 주입하지 않는다(정책 00 §6.5).
- **null 처리:** 사용자가 없으면 404, DB에서 `nickname`·`provider`가 `null`(탈퇴 계정 등)이면 응답은 빈 문자열이다. 정상 가입 사용자에게는 값이 있어 쓰이지 않는 방어 처리다.
- **지금의 한계:** `AuthGuard`가 개발용 헤더(`x-dev-user-id`, 없으면 `DEV_USER`) 방식이라 `login-as`가 내려준 쿠키만으로는 `/me`가 사용자를 알아보지 못한다. 쿠키를 읽는 실제 가드가 들어오면 쿠키로 동작한다.
- **검증:** typecheck·lint·Prettier와 Vitest `users.service.test.ts` 8개(없는 사용자 404, 사진 없음 `null`·있음 서명 URL, 신청 없음 `null`·있음 `status`와 `+09:00` `createdAt`, 사용자 칸 그대로, `nickname`·`provider` `null` 처리)를 서울·UTC·LA·오클랜드에서 확인했다. 테스트는 repository·`ImageUrlService`를 가짜로 바꾼 것이라 실제 쿼리는 확인되지 않는다. 서버를 켜 `/api/v1/me`가 등록되고(404 아님) 정수가 아닌 `x-dev-user-id`가 401임을 확인했다. 2026-12-21 공용 개발 DB(SSM 터널)에 서버를 연결해 Postman으로 확인했다(사용자 실행·확인): 헤더 없음(`DEV_USER` id 1)·집사(`x-dev-user-id`)·수호집사 200과 본문(`profileImageUrl: null`·`latestApplication: null`), 정지 사용자 403, 없는 id 401, 정수가 아닌 값 401. **시드 사용자에 사진·승급 신청이 없어 실제 S3 서명 URL과 `latestApplication`에 값이 있을 때의 `createdAt`(+09:00)은 DB로 확인하지 못했다(미검증, Vitest로만 확인).** 응답 맨 위에는 `createdAt`이 없고 `latestApplication` 안에만 있다.

### 계약 함수 `UsersService` 5개 (2026-12-20)

A 담당 사용자 요청이다(정책 01 §9.1, 02 §5.6, 05 §6.8). 다른 담당이 호출하는 users 테이블 쓰기 함수이며 컨트롤러·라우트는 없다. 정책 표의 `UserService`는 실제 클래스 `UsersService`(`apps/server/src/users/`)이고 `UsersModule`이 export한다(사용자 결정, 정책 미개정).

| 함수                                | 호출   | 바꾸는 값                                                                         | 실패                                           |
| ----------------------------------- | ------ | --------------------------------------------------------------------------------- | ---------------------------------------------- |
| `promote(tx, userId, type)`         | D      | `role='GUARDIAN_BUTLER'`, `promoted_at`, `promotion_type` (`WHERE role='BUTLER'`) | 0행이면 오류 없이 `false`(승급되면 `true`)     |
| `nextCatalogNo(tx, userId)`         | B      | `next_catalog_no + 1`, 발급 번호(바뀐 값 - 1) 반환                                | 사용자 없음 404                                |
| `incrementInviteIssued(tx, userId)` | E      | `invite_code_issued_count + 1`, 올린 뒤 값 반환                                   | 사용자 없음 404, 4번째는 DB `CHECK(0..3)` 오류 |
| `suspend(tx, userId)`               | A `A3` | `status='SUSPENDED'`, `suspended_at` (`WHERE status='ACTIVE'`)                    | 0행이면 아래                                   |
| `unsuspend(tx, userId)`             | A `A3` | `status='ACTIVE'`, `suspended_at=NULL` (`WHERE status='SUSPENDED'`)               | 0행이면 아래                                   |

- **구성:** repository는 `tx`를 받아 UPDATE를 보내고 바뀐 행 수나 바뀐 행을 돌려주며, service가 0행 판단과 오류를 맡는다. Prisma 8의 `updateAll` 결과는 전용 타입이라 repository 메서드에 `async`를 붙여 일반 `Promise`로 만든다(안 붙이면 TS2883).
- **`promote` 반환값(2026-12-21 변경, 사용자 결정, 정책 미개정):** 처음에는 0행이면 409 `STATE_CHANGED`를 던졌다. 그런데 `STATE_CHANGED`는 C의 SOS 공통 code(모달 닫기·화면 갱신)이고, 승급 심사는 D의 `APPLICATION_STATE_CHANGED`("이미 처리되었거나 상태가 바뀐 신청이에요"), 초대 코드 승급은 E가 따로 정해야 하는데 화면을 모르는 `promote`가 code를 고르면 화면이 받는 code가 갈릴 수 있었다. 그래서 `promote`는 승급되면 `true`, 바뀐 행이 없으면 `false`만 돌려주고, 호출한 담당이 `if (!promoted) throw new ConflictException({ code: ... })`로 자기 화면에 맞는 code를 정한다. 호출하는 코드가 아직 없을 때(D는 주석 TODO, E는 미작성) 바꿔서 다른 담당 코드는 영향이 없다. 반환값을 확인하지 않으면 승급이 안 됐는데도 넘어가므로 호출한 쪽이 반드시 확인한다.
- **한 문장 UPDATE:** 읽고 서버에서 더하지 않고 `fns.raw`로 DB가 `+ 1`을 계산하게 해 동시 요청에도 번호·발급 수가 겹치지 않는다. 컬럼 타입이 `INTEGER`(`pg/int4@1`)·`SMALLINT`(`pg/int2@1`)라 `returns`에 맞춰 쓴다.
- **발급 한도:** 평생 3개는 DB `CHECK(0..3)`(`contract.prisma`의 `@@check`)이 지킨다. 읽고 검사하면 동시 요청에 뚫리므로 service에서 검사하지 않고, 4번째의 DB 오류를 그대로 던져 E가 `INVITE_LIMIT_REACHED`(400)로 바꾼다.
- **`suspend`·`unsuspend` 0행 처리:** UPDATE는 0행의 이유를 알려 주지 않으므로 `assertNotWithdrawn`이 같은 `tx`로 사용자를 다시 읽는다. 없으면 404, `WITHDRAWN`이면 409 `ALREADY_WITHDRAWN`(정책 01 §7.2), 이미 원하는 상태(정지를 또 정지, 해제를 또 해제)면 오류 없이 끝난다(정책에 명시가 없어 멱등으로 정했다). 정지 때 D의 SOS 마감·재오픈과 알림은 이 함수가 아니라 이후 `A3` API가 같은 트랜잭션에서 부른다.
- **검증:** typecheck·lint·Prettier와 Vitest `users.service.test.ts` 27개(기존 `getMe` 8 + 계약 함수 19: `promote` 3, `nextCatalogNo` 3, `incrementInviteIssued` 3, `suspend`·`unsuspend` 각 5)를 서울·UTC·LA·오클랜드에서 확인했다. 서버 전체 테스트도 통과했다. Vitest는 repository를 가짜로 바꾼 시험이다. 2026-12-21 공용 개발 DB(SSM 터널)에서 `pnpm build` 결과(`dist`)와 임시 스크립트(커밋하지 않고 삭제)로 5개 함수를 실제 실행해 26개 확인이 모두 통과했다(Claude 실행).
  - **시험 방식:** 시드 사용자(`테스트집사`·`테스트집사2`·`테스트집사3`·`테스트수호`·`테스트정지`)로 `db.transaction` 안에서 호출하고 마지막에 일부러 오류를 던져 되돌렸다. 시작 전과 끝난 뒤 시드 사용자의 `role`·`status`·`nextCatalogNo`·`inviteCodeIssuedCount`·`promotionType`이 같음을 비교했다.
  - **확인한 것:** `promote`(성공 시 `GUARDIAN_BUTLER`·`promotionType`·`promotedAt` 저장, 이미 승급·원래 수호집사·없는 id는 오류 없이 `false`, 2026-12-21 `boolean` 반환으로 바꾼 뒤 같은 방식으로 DB 재확인), `nextCatalogNo`(첫 호출은 시작 번호, 둘째는 +1, DB 값은 +2, 없는 id 404), `incrementInviteIssued`(3까지 1씩 증가, 없는 id 404, 4번째는 DB 오류), `suspend`·`unsuspend`(`ACTIVE`↔`SUSPENDED`와 `suspendedAt` 저장·비움, 이미 그 상태면 오류 없이 통과, 없는 id 404, 트랜잭션 안에서 잠깐 `WITHDRAWN`으로 바꾼 계정은 409 `ALREADY_WITHDRAWN`).
  - **4번째 초대 코드의 실제 오류:** `SqlQueryError`, `code: '23514'`(Postgres CHECK 위반), 제약 이름 `users_invite_code_issued_count_range_<해시>`. 해시는 계약이 바뀌면 달라질 수 있어 E는 `code`로 판별하고 제약 이름 전체 비교는 피한다.
  - **`nextCatalogNo`:** 컬럼은 "다음에 발급할 번호"(사용자마다 따로)이고 `UPDATE ... RETURNING`은 바뀐 뒤 값을 돌려주므로 `- 1`이 발급 번호다.
  - **미검증:** 동시 요청에서 번호·발급 수가 겹치지 않는지(되돌리는 시험이라 겹쳐 볼 수 없음, 한 문장 UPDATE 구조가 근거), 커밋된 뒤의 값, 호출하는 담당 코드(B·D·E)와의 연결. 로컬 Node는 26.7.0이라 팀 기준 26.15.1에서는 실행하지 않았다.
- **남은 연결:** B의 `cats.repository.ts`는 `TODO(A)` 주석의 임시 UPDATE를 `UsersService.nextCatalogNo` 호출로 바꿔야 한다(이번에 건드리지 않음). D·E도 이 함수를 호출하도록 연결한다.

### 전역 오류 필터 `AllExceptionsFilter` (2026-12-20)

- **파일:** `common/filters/http-exception.filter.ts`(`toErrorResponse` 순수 함수 + `AllExceptionsFilter` 클래스), `main.ts`의 `app.useGlobalFilters(new AllExceptionsFilter())`. 목적은 정책 01 §8.1·06의 오류 응답 `{ code, message }`를 모든 경로에서 같은 모양으로 내보내는 것이다.
- **변환 규칙:**

| 들어온 오류                                                | 응답                                                                                                             |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 응답 객체에 `code`(문자열)가 있는 `HttpException`          | 상태 그대로, `code`·`message`·추가 필드 통과, `statusCode`·`error`만 제거                                        |
| `message`가 배열(`ValidationPipe` 실패)                    | 400 `VALIDATION_FAILED`, `message: "입력값을 확인해 주세요."`, `errors: [원문 배열]`                             |
| 문자열 `HttpException`·Nest 기본 영어 문구·`code` 없는 4xx | 상태별 한국어 기본 문구 + 기본 code                                                                              |
| 5xx(`code` 없음) · `HttpException`이 아닌 오류             | 500 `INTERNAL_SERVER_ERROR`, "일시적인 오류가 발생했어요. 잠시 후 다시 시도해 주세요." (원인은 응답에 넣지 않음) |

- **기본 code:** `BAD_REQUEST`·`UNAUTHORIZED`·`FORBIDDEN`·`NOT_FOUND`·`CONFLICT`·`TOO_MANY_REQUESTS`·`SERVICE_UNAVAILABLE`. 정책은 401·404를 code 없이 상태코드만 쓴다고 했지만 프론트가 본문을 같은 모양으로 읽도록 항상 code를 채웠다(**사용자 결정, 정책 미개정**).
- **로그:** 5xx만 `Logger.error`로 `METHOD 경로 → 상태`와 스택을 남긴다. 경로의 쿼리스트링(OAuth `code` 등)은 로그에도 넣지 않는다. 4xx는 로그를 남기지 않는다. 응답이 이미 나간 경우(`headersSent`)는 다시 쓰지 않는다.
- **다른 담당이 쓰는 법:** 오류를 던질 때 `new ConflictException({ code: ERROR_CODE.STATE_CHANGED, message: '…' })`처럼 `code`를 넣으면 그대로 나간다. `code`가 없으면 위 기본값이 채워지므로, 프론트가 구분해야 하는 오류만 `ERROR_CODE`를 지정한다.
- **검증:** Vitest 21개(변환 규칙 전부, 필터 클래스의 응답·로그·`headersSent`), typecheck·lint·Prettier. 로컬 서버(DB 없음)에서 curl로 없는 경로 404, `login-as`의 잘못된 `role`·정의에 없는 필드 400 `VALIDATION_FAILED`, 잘못된 `x-dev-user-id` 401, DB 연결 실패 500(응답에 `ECONNREFUSED`·`prisma`·`postgres` 문구 없음, 서버 로그에만 기록)을 확인했다.
- **미검증:** 503 `MAINTENANCE`의 추가 필드와 403 `USER_SUSPENDED`의 실제 응답(DB 필요), 429(`Throttler` 미설정), 실제 DB가 연결된 상태의 오류 응답.

### Swagger 문서와 JSON 생성 (2026-12-20)

- **목적:** 컨트롤러·DTO(`@ApiProperty`)에서 API 설명서(OpenAPI)를 만들고, 이를 JSON 파일로 저장해 orval(다음 작업)이 프론트용 타입·훅을 만들 원본으로 쓴다(정책 06 §0, 07 §5).
- **파일:**

| 파일                                   | 역할                                                                                                                                                                         |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `common/swagger/swagger.ts`            | 사용자·어드민 문서를 따로 만들고(`include`), 개발용 화면을 연결한다.                                                                                                         |
| `common/swagger/error-response.dto.ts` | 공통 오류 `ErrorResponseDto`, 점검 503 `MaintenanceErrorResponseDto`(문서용 클래스, 필터 `ErrorBody`와 같은 모양).                                                           |
| `openapi/generate-openapi.ts`          | 서버를 켜지 않고 JSON 두 개를 저장한다.                                                                                                                                      |
| `app.module.ts`                        | `SWAGGER_MODULES`(사용자·어드민 모듈 목록)를 내보낸다. 모듈을 API 목록에 추가하면 문서에도 자동으로 들어간다.                                                                |
| `main.ts`                              | `setupSwaggerUi(app, SWAGGER_MODULES)` 한 줄만 부른다(공용 파일이라 최소로 둠). `NODE_ENV`(ConfigService)가 production이 아니면 화면을 연다는 판단은 `swagger.ts` 안에 있다. |

- **JSON 만들기:** `pnpm --filter @gilnyang/server openapi`(내부에서 `pnpm build` 후 `dist/openapi/generate-openapi.js`). 결과는 `packages/api/openapi/user.json`·`admin.json`이다. `NODE_ENV=production`과 가짜 환경변수를 쓰고 `init()`을 부르지 않아 DB 접속 없이, 같은 코드면 같은 파일이 나온다. 개발용 `login-as`는 들어가지 않는다. API를 바꾼 담당은 이 명령을 다시 실행해 JSON 변경을 PR에 포함한다. 생성 JSON은 `.prettierignore`에 넣어 포맷하지 않는다.
- **문서 규칙:** 모든 엔드포인트에 `default` 응답으로 `ErrorResponseDto`를 붙인다(엔드포인트마다 400·401·403을 적지 않아도 됨). 로그인이 필요한 엔드포인트에는 `@ApiCookieAuth(USER_COOKIE_AUTH)` 또는 `@ApiCookieAuth(ADMIN_COOKIE_AUTH)`를 단다(문서에는 운영 쿠키 이름 `__Host-gn_at`·`__Host-gn_admin_at`을 적고, 로컬에서 접두사를 끄면 이름이 다르다).
- **주의:** Swagger의 `include`에 빈 배열을 주면 필터가 없는 것으로 읽혀 모든 API가 들어간다. 그래서 목록이 비면 컨트롤러 없는 빈 모듈을 넘긴다(어드민 문서는 아직 경로 0개).
- **검증:** Vitest 5개(문서 분리·빈 목록·`default` 오류 응답·오류 스키마·쿠키 인증 방식), typecheck·lint·Prettier·서버 전체 테스트(267 통과·6 건너뜀). JSON을 두 번 만들어 같은 결과임을 확인했고, 빌드한 서버를 개발 모드로 띄워 `/docs/user`·`/docs/admin`(HTML)·`/docs/*-json` 200, `NODE_ENV=production`에서는 `/docs/*`와 `login-as`가 404임을 curl로 확인했다(DB 없이).
- **미구현·미검증:** orval 설치·`orval.config.ts`·생성물(다음 작업), CI의 API 계약 검사(08 §8.2 #7), `default` 응답을 orval이 오류 타입으로 어떻게 만드는지, 각 엔드포인트의 `@ApiOperation`·`@ApiCookieAuth` 보강, 어드민 API(모듈이 아직 없음). 정책 06 §1.3 오류 문서와 실제 필드 이름이 다르면 Swagger를 따른다.

### orval 기본형 `packages/api` (2026-12-20)

- **목적:** Swagger JSON(`packages/api/openapi/user.json`·`admin.json`)에서 web·admin이 쓸 타입·TanStack Query 훅·zod 스키마를 자동으로 만든다(정책 06 §0, 07 §3.3·§5).
- **설치(정책에 orval 버전 언급 없음 → A가 선정):** `orval 8.54.0`. 근거: 확인 시점(2026-12-20) 최신 안정판이고 2026-12-17 배포라 pnpm 공급망 규칙(`minimumReleaseAge`)을 통과했으며, Node 요구 `>=22.19`를 Node 26이 만족한다. `axios 1.22.0`·`@tanstack/react-query 5.105.1`·`zod 4.6.7`은 web·admin과 같은 버전을 devDependencies에 정확히 고정하고 `react 19.3.1`도 개발·typecheck용으로 넣었다. 생성 코드가 이 라이브러리를 import하므로 `peerDependencies`(`^` 범위)로도 선언해 앱이 같은 복사본을 쓰게 한다. 설치 중 orval의 하위 의존성 29개가 "deprecated"로 표시됐고(`@yuku-codegen/*`) 개발용 도구 안이라 앱 번들에는 들어가지 않는다. `pnpm peers check`·`--frozen-lockfile`은 통과했다.
- **파일:**

| 파일                                                                     | 역할                                                                                                                               |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `orval.config.ts`                                                        | 사용자·어드민 각각 `hooks`(타입+훅)·`zod` 두 묶음, 총 4개 설정. `tags-split`(컨트롤러 `@ApiTags` 단위로 파일 분리), `clean: true`. |
| `src/client/axios-instance.ts`                                           | 훅이 요청을 보내는 `customInstance`(`mutator`), `ErrorType`·`BodyType`. 인터셉터는 아직 없음.                                      |
| `src/index.ts` · `user.ts` · `user-zod.ts` · `admin.ts` · `admin-zod.ts` | 진입점. 사용자·어드민·훅·zod의 이름이 겹쳐 주소(`@gilnyang/api/user`·`/user/zod`·`/admin`·`/admin/zod`)로 나눴다.                  |
| `src/generated/{user,admin}/`                                            | orval 생성물(커밋, 직접 수정 금지, Prettier 제외).                                                                                 |

- **만드는 법:** API를 바꾼 담당이 ① `pnpm --filter @gilnyang/server openapi` ② `pnpm --filter @gilnyang/api generate` 후 바뀐 JSON·`generated`를 함께 커밋한다(정책 07 §5 #5).
- **이름 규칙:** 훅·함수 이름은 서버 메서드 이름이 아니라 "요청 방식+주소"다(`GET /cats/mine` → `getCatsMine`·`useGetCatsMine`). 서버 메서드 이름을 쓰면 `useCatsControllerGetMyCats`처럼 길고 컨트롤러 이름이 바뀌면 프론트가 깨진다. 요청 방식+주소는 API마다 유일하다.
- **baseURL(정책과 다름):** 정책 07 §4.1 표는 baseURL을 `/api/v1`로 적었지만 Swagger 경로가 이미 `/api/v1/cats`처럼 앞부분을 포함해 또 붙이면 중복되므로 비워 뒀다(**사용자 결정 전 제안, 정책 미개정**). web·admin은 같은 도메인 rewrites라 쿠키는 자동 전송된다.
- **오류 타입:** Swagger의 `default` 오류 응답(`ErrorResponseDto`) 덕에 모든 훅의 기본 오류 타입이 `ErrorType<ErrorResponseDto>`가 된다(`error.response?.data.code`로 분기). 이는 Swagger 작업의 미검증 항목이던 "orval이 `default`를 어떻게 다루는지"의 확인 결과다.
- **검증:** 같은 입력으로 두 번 생성해 결과가 같음, `pnpm typecheck`(10개)·`pnpm lint`·Prettier·`pnpm install --frozen-lockfile`·`pnpm peers check`. web·admin에 임시 페이지(`/orval-check`, 이후 삭제)로 `@gilnyang/api`·`/user`·`/user/zod`·`/admin`·`/admin/zod`를 import해 `next build`가 생성 코드를 번들하는 것을 확인했다.
- **발견한 것(서버 쪽 후속):** `POST /cats`의 `note`(`string | null`)가 Swagger에서 `type: object`로 나가 생성 타입이 `{ [key: string]: unknown } | null`이 된다. 서버 DTO의 `@ApiPropertyOptional`에 `type: String`을 넣어야 한다(B 담당 `post-cats.dto.ts`, 같은 패턴의 다른 `string | null` 필드도 확인 필요).
- **미구현·미검증:** 401 갱신 대기열·503 `MAINTENANCE`·403 `USER_SUSPENDED` 전역 처리(refresh 이후), 서버용 `fetch` 함수(07 §7.7), 생성 zod의 글자 수 `.max()`를 `countGraphemes`로 덮어쓰는 방법(07 §4.4, "orval 출력 세부"는 A가 전원과 공유할 미정 항목), CI의 API 계약 검사(08 §8.2 #7), 어드민 훅(어드민 API가 0개라 `generated/admin/endpoints`가 없고 `admin.ts`에 TODO), 실제 화면에서의 호출·`useInfiniteQuery` 등 사용 방식 확인, B가 직접 쓰고 있는 axios 호출 코드를 생성 훅으로 바꾸는 일(각 담당).

### 실제 가드와 개발용 헤더 제거 (2026-12-20)

> 브랜치 `feat/authguard-work`. 2026-12-21 공용 개발 DB로 확인한 뒤 팀에 알리고 PR을 올린다. 앞의 "개발용 사용자 헤더(2026-12-18)" 절의 헤더는 이 작업으로 사라진다.

- **한 요청이 지나는 길:** `쿠키 → cookie-parser → MaintenanceGuard → AuthGuard → SuspendedUserGuard → 컨트롤러`.

| 가드                     | 통과                                                                      | 실패                                                 | 담는 값                 |
| ------------------------ | ------------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------- |
| `MaintenanceGuard` (M)   | 점검 아님, 점검 설정 행 없음, `GET /api/v1/maintenance`·`/api/admin/v1/*` | 503 `MAINTENANCE` + `startAt`·`endAt`(KST)·`message` | —                       |
| `AuthGuard` (A)          | 유효한 사용자 access 쿠키 + DB에 있는 비탈퇴 사용자(정지 포함)            | 401 (쿠키 없음·위조·만료·없는 사용자·탈퇴)           | `request.user`          |
| `OptionalAuthGuard` (oA) | 비로그인·무효 토큰은 `user` 없이 통과, 정상 사용자는 담고 통과            | 정지 사용자 403 `USER_SUSPENDED`                     | `request.user`(있을 때) |
| `SuspendedUserGuard` (S) | `ACTIVE` (변경 없음)                                                      | 403 `USER_SUSPENDED`                                 | —                       |
| `GuardianGuard` (G)      | `GUARDIAN_BUTLER` (변경 없음)                                             | 403                                                  | —                       |
| `AdminAuthGuard` (Adm)   | 유효한 어드민 쿠키 + DB `admins`에 있는 운영자                            | 401                                                  | `request.admin`         |

- **파일:** `common/guards/find-request-user.ts`(쿠키 → 토큰 검증 → DB 조회, `AuthGuard`·`OptionalAuthGuard` 공용), 각 가드 파일, `common/guards/dev-only.ts`(`isDevLoginAllowed()` — `login-as`가 운영에서 막히는 안전장치). 토큰에는 id만 있고 `role`·`status`는 매 요청 DB에서 읽는다(승급·정지가 바로 반영됨).
- **`AuthModule` `@Global()`:** 가드는 "가드를 붙인 컨트롤러의 모듈" 안에서 만들어지므로, 가드가 쓰는 `TokenService`·`CookieService`가 전역이 아니면 `cats`·`uploads` 같은 모든 모듈이 `imports: [AuthModule]`을 넣어야 한다(`PrismaModule`과 같은 이유). 전역으로 두어 다른 담당 모듈은 바꾸지 않았다. HTTP 연결 시험에서 `@Global`을 빼면 서버 시작이 실패함을 확인했다.
- **제거한 것:** 개발용 헤더 `x-dev-user-id`, 임시 사용자 `DEV_USER`, `resolveDevUser`, 개발·테스트에서 검사 없이 통과시키던 분기, `AdminAuthGuard`의 `{ id: 1 }` 임시 통과. `dev-user.ts`는 삭제하고 환경 확인 함수만 `dev-only.ts`(`isDevLoginAllowed`)로 옮겼다.
- **팀에 미치는 영향(병합 전 공지 필요):** 로그인이 필요한 API를 curl·Postman·Swagger로 시험하던 방식이 `x-dev-user-id: N` 헤더에서 **`POST /api/v1/dev/login-as` 쿠키**로 바뀐다. 예: `curl -c cookies.txt -X POST localhost:4000/api/v1/dev/login-as -H 'Content-Type: application/json' -d '{}'` 뒤 `curl -b cookies.txt …`. 로컬 HTTP에서는 `.env.development`에 `AUTH_COOKIE_PREFIX_ENABLED=false`가 필요하다. Swagger 화면(`/docs/user`)에서 `login-as`를 실행하면 브라우저가 쿠키를 저장해 이후 "Try it out"에 자동으로 붙는다. 각자의 Vitest는 가드를 직접 만들어 쓰거나 `@ReqUser()` 값을 넣는 방식이라 서버 전체 테스트(병합 후 326개)는 그대로 통과했다.
- **동작이 달라진 것:** `OptionalAuthGuard`가 정지 사용자에게 403을 낸다(정책 01 §3.2에 이미 있던 내용이며 기존 틀은 통과시켰음). 기존 `OptionalAuthGuard`를 쓰는 공개 화면(예: 고양이 상세)에서 정지 사용자는 403이 된다.
- **`MaintenanceGuard` 비고:** 요청마다 DB 1행을 읽는다(단순함을 택함, 부담이 되면 짧게 캐시). `message`가 비어 있으면 공통 오류 필터가 503 기본 문구를 채운다(프론트의 "비우면 기본 문구"와 맞는지는 프론트 연결 때 확인). 점검 여부는 `is_active`만 보고 `start_at`·`end_at`은 표시용이다(정책 01 §3.2 표기 그대로).
- **검증:** Vitest 33개(실제 `TokenService`·`CookieService`로 쿠키를 만들어 가드를 시험 — 쿠키 없음·위조·만료·다른 종류의 토큰·없는 사용자·탈퇴·정지·헤더 무시, 어드민 쿠키 분리, 점검 예외 경로, HTTP까지 이어지는 연결 시험), 서버 전체 326개(`develop` 병합 후), typecheck·lint·Prettier. 빌드한 서버가 DB 없이 시작되는 것도 확인했다.
- **실제 DB 확인(2026-12-21):** 쿠키 없이 `GET /api/v1/me` 401, `login-as`(body 없음) 뒤 `/me` 200, `GUARDIAN_BUTLER` 로그인 뒤 `/me`가 수호집사, `SUSPENDED` 로그인 뒤 `/me` 403 `USER_SUSPENDED`, 쿠키 없이 헤더 `x-dev-user-id`만 붙이면 401(헤더가 더 이상 통하지 않음), 어드민 `login-as` 200과 쿠키, 어드민 쿠키로 사용자 API(`/me`) 401. 점검 설정 행이 꺼진 상태(`MaintenanceGuard`가 통과)에서의 흐름이다.
- **미검증:** 점검 중(`is_active=true`) 503의 실제 DB 응답(점검 설정 API가 없어 DB를 직접 고쳐야 함), 정지 사용자의 `OptionalAuthGuard` 403, 만료·위조·탈퇴 쿠키의 실제 DB 응답, 브라우저·Safari 쿠키 저장(Postman만 사용). `GET /api/v1/maintenance`·점검 설정 API(A5)·`/auth/refresh`·로그아웃은 아직 없다(점검 예외는 주소로만 처리해 두었다).

### 전역 axios 인터셉터 — 503 점검 · 403 정지 · 401 갱신 (2026-12-23)

브랜치 `feat/axios-interceptor`. 정책 07 §4.1·§4.9의 전역 인터셉터를 `packages/api`에 구현하고 web에 연결했다. 사용자 앱(web) 전용이다.

| 파일                                               | 역할                                                                                                                                                               |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `packages/api/src/client/refresh-interceptor.ts`   | 응답 인터셉터 본체. `installApiInterceptors(instance)`와 앱 동작 등록 함수 `setApiErrorHandlers`. Next를 몰라서 "점검이다·정지다·로그인이 풀렸다"를 알리기만 한다. |
| `packages/api/src/client/axios-instance.ts`        | 인스턴스를 만든 **직후** `installApiInterceptors`를 불러 설치한다(모듈이 불러와질 때).                                                                             |
| `packages/api/src/index.ts`                        | `setApiErrorHandlers`·`ApiErrorHandlers` 타입 export.                                                                                                              |
| `apps/web/src/providers/ApiErrorHandlerBridge.tsx` | 알림을 받아 실제 동작을 한다(라우터·QueryClient 사용). 화면은 그리지 않는다.                                                                                       |
| `apps/web/src/providers/AppProviders.tsx` (E)      | `QueryProvider` 안에 `ApiErrorHandlerBridge`를 추가했다.                                                                                                           |

| 응답                                  | 동작                                                                                                                                                                                                                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `503` + code `MAINTENANCE`            | `/maintenance`로 이동(이미 거기면 가만히 있음)                                                                                                                                                                                                                |
| `403` + code `USER_SUSPENDED`         | `/suspended`로 이동(이미 거기면 가만히 있음)                                                                                                                                                                                                                  |
| `401`                                 | `POST /auth/refresh`를 한 번 보내고 성공하면 원래 요청을 다시 보낸다. 동시에 401이 여러 개여도 refresh는 한 번(`refreshPromise` 공유).                                                                                                                        |
| refresh가 `401`로 실패                | 로그인이 풀린 것. 회원 전용 화면이면 **안내 스낵바(`로그인이 필요해요. 로그인 화면으로 이동해요.`, 제안 문구)를 띄우고 캐시를 모두 비운 뒤 `/login`으로 이동**(사용자 결정), 공개 화면(홈·`/login`·약관·고양이 상세 등)이면 이동도 캐시 비우기도 하지 않는다. |
| refresh가 `403 USER_SUSPENDED`로 실패 | 위의 정지 처리로 `/suspended`로 이동. 원래 요청에는 refresh의 403을 돌려줘서 화면이 "정지"로 읽는다(쿠키는 그대로).                                                                                                                                           |
| refresh가 네트워크 오류               | 로그인이 풀린 게 아니라서 알리지 않고 원래 오류를 돌려준다.                                                                                                                                                                                                   |
| 그 밖(404·409·400 등)                 | 건드리지 않는다. 호출한 화면이 처리한다.                                                                                                                                                                                                                      |

- **다시 갱신하지 않는 경우:** 갱신 뒤 다시 보낸 요청이 또 401(`_retried` 표시), `refresh`·`logout` 요청 자체의 401(제외하지 않으면 갱신이 자기 자신을 끝없이 부름 — 일부러 망가뜨려 확인), 어드민 API(`/api/admin/v1`, 어드민은 refresh가 없어 사용자용 refresh를 부르면 404가 원래 401을 가린다).
- **알림은 refresh 한 번에 한 번:** 동시 요청 3개가 같은 refresh 실패를 기다려도 "로그인이 풀렸다"는 한 번만 알린다(처음에는 요청마다 3번 불렸고 시험 중 발견해 고침).
- **공개 화면 목록(제 판단, 정책 미개정):** `ApiErrorHandlerBridge.tsx`의 `PUBLIC_PATHS`(`/`·`/login`·`/terms`·`/privacy`·`/maintenance`·`/suspended`)와 `/cats/숫자`(고양이 상세, 비회원도 봄). 새 공개 화면이 생기면 여기에 더해야 한다. 비로그인 방문자는 화면 안의 `GET /me`가 401이라 이 목록이 없으면 공개 화면에서 쫓겨나거나 캐시 비우기가 반복된다.
- **정책과 다른 점:** 정책은 갱신 실패 시 "캐시 비우기 → `①`"을 모든 화면에 적용하는 것처럼 쓰여 있으나, 위 이유로 공개 화면에서는 하지 않는다. 또 이동 위치는 정책의 `①`이 아니라 `/login`이고 이동 직전에 안내 스낵바를 한 번 띄운다(팀 제안 + 사용자 결정 2026-12-23, 정책 07 미개정). 스낵바는 루트 `WebSnackbarHost`가 그리므로 화면을 이동해도 유지되어 로그인 화면에서 보인다.
- **알려진 한계:** 비로그인 방문자는 `GET /me`가 401이면 `refresh`도 한 번 더 보내 401을 받는다(콘솔에 401이 두 줄, 요청이 하나 더). 탭에 돌아올 때마다 반복된다. 로그인 화면은 `/me` 응답을 기다리므로 빈 화면이 이전보다 한 번의 왕복만큼 길어질 수 있다. 어드민(`A1`)의 401 처리와 refresh가 없는 어드민 인터셉터는 어드민 로그인 구현 때 따로 한다.
- **검증:** api·web·admin typecheck, api·web lint, Prettier, web `next build`를 마쳤다. 임시 Vitest 시험 16개(가짜 서버 응답: 200 통과, 503·403 처리, 401→refresh→재요청, 동시 3개 refresh 1번, refresh 401·403·네트워크 오류, 재시도 후 또 401, refresh·logout·어드민 제외, 쿼리스트링, POST 본문 재전송)가 통과했고 규칙을 일부러 망가뜨리면 실패하는 것도 확인했다. **시험 파일은 `packages/api`에 Vitest가 없어(설치는 별도 승인 필요) 커밋하지 않았다.** **브라우저(Chrome) 확인(2026-12-23, 사용자 실행, 공용 개발 DB): 갱신 성공(`gn_at`만 삭제 → `me` 401 → `refresh` 204 → `me` 200), 갱신 실패(쿠키 둘 다 삭제 → `me` 401 → `refresh` 401 → 스낵바 + `/login` 이동), 공개 화면 무이동, 점검 중 `me` 503 → `/maintenance` 이동, 정지 계정 403 → `/suspended` 이동. **미검증:** 모바일 Safari, 운영 환경.

### 어드민 로그인 `A1` — `POST /auth/login`·`POST /auth/logout`·`GET /auth/me` (2026-12-23)

A 담당 사용자 요청·Claude 작성·테스트(브랜치 `feat/admin-login`, 정책 01 §7.1, 06 §8.2)다. `apps/server/src/admin/auth/`에 어드민 로그인 API 3개를 구현했고 `app.module.ts`의 `ADMIN_API_MODULES`에 `AdminAuthModule`을 등록했다(주소는 `/api/admin/v1/auth/...`).

| API                 | 가드      | 동작                                                                                                                                                                    | 응답            |
| ------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `POST /auth/login`  | 요청 제한 | 이메일로 `admins`를 찾아 `bcrypt.compare`로 비밀번호를 맞춰 보고, 맞으면 어드민 access 토큰(`adminId`만, 8시간)을 `__Host-gn_admin_at` 쿠키로 발급한다. refresh는 없다. | 200 `{ id }`    |
| `POST /auth/logout` | Adm       | 어드민 쿠키 삭제                                                                                                                                                        | 204 본문 없음   |
| `GET /auth/me`      | Adm       | 로그인한 운영자 이메일(사이드바 `Account`)                                                                                                                              | 200 `{ email }` |

- **로그인 실패는 한 가지로 통일:** 이메일이 없든 비밀번호가 틀리든 같은 401과 `이메일 또는 비밀번호가 맞지 않아요.`다. 이메일이 없을 때도 가짜 해시로 비밀번호 비교를 한 번 해서 응답 시간 차이로 계정 존재가 드러나지 않게 했다. 이메일 형식 검사는 하지 않는다(형식이 틀려도 같은 401).
- **요청 제한:** `@nestjs/throttler`를 `AdminAuthModule`에만 두고 로그인 API에만 `ThrottlerGuard`를 붙였다. 같은 IP가 1분에 5회를 넘으면(성공·실패 무관) 429 `TOO_MANY_REQUESTS`다. 정책의 "IP당 1분 5회"는 제안값이라 팀 확인 전이다(`ADMIN_LOGIN_RATE_LIMIT`, `common/constants/auth-constant.ts`). 횟수는 서버 메모리에 저장되어 재시작하면 초기화된다(서버 1대 전제).
- **실제 IP 읽기:** `main.ts`에서 `app.set('trust proxy', 1)`(`TRUSTED_PROXY_HOPS`)을 켰다. 길은 Cloudflare → nginx → admin(Next rewrites) → server인데, nginx가 `CF-Connecting-IP`로 바꾼 방문자 IP를 `X-Forwarded-For` 맨 오른쪽에 적고 Next는 헤더를 덧붙이지 않아서(Next 16.5.1 `proxy-request.js`에 `xfwd` 없음) 서버에서는 1개만 믿으면 방문자 IP가 나온다. 값을 키우면 왼쪽의 위조 가능한 값까지 믿게 되므로 길이 바뀔 때(Next 업그레이드 포함)만 함께 확인한다. Cloudflare 규칙은 E의 설정이라 이번 범위가 아니다.
- **정책과 다른 점(정책 미개정):** 없음. 성공 응답 `{ id }`, 로그아웃 204는 정책에 없어 사용자 결정(추천안 수락)이다.
- **검증:** server typecheck·lint·Prettier, 전체 테스트 912개 통과(새 시험 24개: 서비스 7·HTTP 연결 17). HTTP 연결 시험은 실제 `TokenService`·`CookieService`·오류 필터·검증 파이프·`cookie-parser`·`ThrottlerGuard`로 연결하고 DB만 가짜다(성공 쿠키의 경로·`Max-Age`·`HttpOnly`·`Secure`, 실패 동일 본문, 사용자 쿠키 401, 429, 다른 IP 영향 없음, `X-Forwarded-For` 왼쪽 위조로 우회 불가, 다른 API는 제한 없음). 변이 시험 4종(로그인의 `ThrottlerGuard` 제거 → 3개 실패, `trust proxy` 2 → 우회 시험 실패, 없는 이메일 비교 생략 → 실패, 이메일 `trim` 제거 → 실패)에서 시험이 실패함을 확인했고 원복했다. `openapi`·`generate`로 `packages/api`에 `usePostAuthLogin`·`usePostAuthLogout`·`useGetAuthMe`와 zod 스키마를 만들었다(같은 입력으로 다시 생성한 결과가 같음).
- **미검증:** 공용 개발 DB로 실제 시드 운영자 로그인·`me`·로그아웃, Cloudflare·nginx 뒤 운영에서의 실제 IP 인식과 `__Host-` 쿠키 저장, Safari. **미구현:** `A1` 화면, 어드민 401 처리(인터셉터는 어드민 API를 갱신 대상에서 제외하고 있음), 운영 시드 운영자 비밀번호 교체(공개 전 필요, 지금 값은 로컬 `.env.development`의 개발용).

### 어드민 로그인 화면 `A1` · 어드민 401 처리 (2026-12-23)

A 담당 사용자 요청·Claude 작성(브랜치 `feat/fe-admin-login`, Figma `A1 로그인` 644:686, 정책 01 §7.1)이다. 서버 API는 바로 위 절이다.

- **화면:** `apps/admin/src/features/auth/`(`AdminLoginPage`·`useAdminLogin`·`useRedirectIfLoggedIn`·`constants`)를 만들고 `app/login/page.tsx`에 연결했다(`(console)` 그룹 밖이라 사이드바 없음). 카드(440, 안쪽 여백 40, 모서리 20)·입력창(높이 48, 모서리 10)·`어드민` 칩·공통 `Button`(`appearance="admin"`, `size="lg"` = 높이 52·모서리 10·글자 15)을 Figma 값 그대로 `vars.*` 토큰으로 옮겼다. 색은 새로 만들지 않았고 입력 테두리 `#DCDEE3`은 `stroke.neutralWeak`(흰 바탕 위 계산값이 같음), 카드 테두리 `#EEEFF1`은 같은 값의 `bg.neutralWeakPressed`를 썼다.
- **동작:** 이메일 형식이 틀리거나 비밀번호가 비면 버튼이 비활성이다(정책 07 §4.3, 이유 문구 없음). 규칙은 `features/auth/schema.ts`의 `adminLoginSchema`로, 서버 DTO에서 생성된 `PostAuthLoginBody`(길이 상한)에 이메일 형식(`z.email()`, 앞뒤 공백 제거 뒤 검사)만 덧붙였다(2026-12-24 사용자 결정). 제출하면 `usePostAuthLogin`으로 로그인하고 성공하면 캐시를 비운 뒤 `/`로 이동한다(이동 중 버튼 로딩 유지). 401·429는 서버 문구를 비밀번호 칸 아래에 `role="alert"` 빨간 글자로 보여 주고(시안에 없는 상태, 사용자 결정), 그 밖의 오류는 기본 문구를 보여 준다. 입력칸은 포커스되면 테두리가 파란색(`stroke.focusRing`)으로 0.2초 동안 부드럽게 바뀌며 같은 색 35%의 글로우(`color-mix`, 퍼짐 8px)가 켜지고, 오류 문구가 뜰 때마다 좌우로 0.28초 동안 한 번 흔들린다(오류 상태는 빨간 테두리 유지, 움직임 줄이기 설정이면 전환·흔들림 모두 끔, 시안에 없는 상태라 사용자 결정 2026-12-24). 이미 로그인한 운영자(`GET /auth/me` 성공)는 홈으로 보낸다(확인 중에는 화면을 숨기고 최대 2초). 서버는 이메일 형식을 따지지 않고(틀려도 없는 이메일과 같은 401, 계정 존재 여부가 응답으로 구분되지 않게 함) 비밀번호 규칙(자릿수·영문·숫자)은 로그인에서 검사하지 않는다. 화면의 형식 검사는 버튼 용도라 우회해도 서버 결과는 같다. 문구 없이 버튼만 비활성이라 `noValidate`는 유지한다.
- **어드민 401 처리:** `packages/api`의 인터셉터에 `onAdminUnauthenticated`를 추가했다. 어드민 API(`/api/admin/v1`)가 401이면 갱신 없이 이 알림을 보낸다(로그인 요청 `POST /auth/login`의 401은 비밀번호 틀림이라 보내지 않는다). 받는 쪽은 `apps/admin/src/providers/AdminApiErrorHandlerBridge.tsx`(새 파일)로, `/login`이 아니면 스낵바(`로그인이 필요해요. 로그인 화면으로 이동해요.`, web과 같은 제안 문구)를 띄우고 캐시를 비운 뒤 `/login`으로 이동한다(동시에 여러 401이 와도 한 번만). `AppProviders.tsx`(E 담당)에 한 줄을 추가했다. web은 이 알림을 등록하지 않아 동작이 바뀌지 않는다.
- **사이드바 계정 상자:** E 담당 `AdminAccountContainer.tsx`에 `GET /auth/me`(이메일)와 `POST /auth/logout`을 연결하고 개발용 가짜 이메일은 지웠다. 화면 부품 `AdminAccount`(`packages/ui`)는 바꾸지 않았다. 로그아웃 성공 시 캐시를 비우고 `/login`으로 이동하며 실패하면 스낵바로 알린다. E에게 확인을 요청한다.
- **정책과 다른 점(정책 미개정):** 없음. 이메일 placeholder는 도메인에 맞춰 `admin@gilnyang.com`(시안 예시는 `.kr`)이다.
- **검증:** admin typecheck·lint·Prettier·`next build`(`/login` 정적 생성)와 api lint·typecheck, web typecheck를 마쳤고, 빌드된 CSS에서 시안 값(글자 28·13·14, 입력 높이 `x12`, 카드 폭 440·모서리 `r5`, 포커스·오류 테두리)이 들어간 것을 확인했다. 인터셉터는 임시 Vitest 21개(기존 15 + 어드민 6)가 통과했고 변이 시험 2종(로그인 요청 제외 삭제 → 실패, 어드민 알림 호출 삭제 → 실패)에서 시험이 실패함을 확인했다(`packages/api`에 Vitest가 없어 시험 파일은 커밋하지 않았다).
- **미검증:** 브라우저에서 시안과 나란히 비교, 공용 개발 DB로 실제 로그인·`me`·로그아웃·만료 후 이동, `AdminAccountContainer`의 오류·재시도 상태 화면, Safari. **미구현:** 로그인 화면의 429 `Retry-After` 안내(서버가 헤더는 내려 준다).

### 어드민 점검 설정 `A5` 서버 — `GET`·`PUT /maintenance` (2026-12-24)

A 담당 사용자 요청·Claude 작성·테스트(브랜치 `feat/admin-maintenance`, 정책 01 §7.3, 06 §8.2)다. 화면은 다음 작업이다.

- **API:** `GET /api/admin/v1/maintenance`(조회)와 `PUT`(저장)을 `admin/maintenance/`에 구현해 `ADMIN_API_MODULES`에 등록했다(가드 `AdminAuthGuard`, 점검 가드 없음). `PUT`은 설정 전체를 덮어쓰며 `isActive`·`startAt`·`endAt`·`message` 네 필드를 모두 보낸다(값이 없으면 `null`). 저장하면 즉시 적용된다(`MaintenanceGuard`가 요청마다 `is_active`를 읽음). 응답은 사용자용 `GET /maintenance`와 같은 모양(시각 `+09:00`)이다.
- **저장 방식:** `maintenance_settings`의 `id = 1` 행을 upsert로 저장한다(행이 없을 수 있음). `updated_by_admin_id`에 마지막으로 저장한 운영자 id를 남긴다. 변환은 사용자용 `MaintenanceService`를 `exports`로 열어 그대로 재사용했다.
- **검사 규칙:** 시각은 시간대(`+09:00`·`Z`)가 붙은 ISO 문자열 또는 `null`이다(시간대가 없으면 서버가 UTC로 잘못 읽을 수 있어 400). 종료가 시작보다 앞서면 400이고 한쪽만 있는 것은 허용한다(화면의 시간 상자만 숨겨짐, 사용자 결정 2026-12-24, 정책 미개정). 안내 문구는 `GraphemeLength(0, 100)`로 이모지 1자로 세며 앞뒤 공백을 지우고 비면 `null`로 저장한다. `maintenance_settings.message`는 PR #182에서 TEXT가 되어 DB가 길이를 막지 않으므로 이 검사가 유일한 방어선이다.
- **검증:** 새 HTTP 시험 14개(쿠키 없음 401, 조회 빈 상태·저장 후 조회, UTC 저장값·저장자 id 전달, 끄기, 한쪽만 있는 시각, 종료<시작·시간대 없음·잘못된 날짜 400, 문구 공백·이모지 100/101자, 필드 누락·잘못된 타입·모르는 필드 400)와 변이 시험 4종(순서 검사 제거·trim 제거·시간대 검사 제거·저장자 id 제거가 모두 실패함), server typecheck·lint·전체 시험 999개, `openapi`·`generate`로 어드민 훅(`useGetMaintenance`·`usePutMaintenance`)·zod(`PutMaintenanceBody`) 생성, api·admin·web typecheck를 확인했다.
- **미검증:** 점검을 켠 뒤 사용자 API가 503이 되는 실제 흐름, 운영 환경(공용 개발 DB의 실제 upsert는 2026-12-24 curl로 `login-as` → `PUT` → `GET`과 DB 행(UTC 저장값·`updated_by_admin_id`)을 확인했고 Swagger에서도 확인했으며, 확인용 행은 지워 0행으로 되돌렸다). 화면은 아래 절.

### 어드민 점검 설정 화면 `A5` (2026-12-24)

A 담당 사용자 요청·Claude 작성(브랜치 `feat/fe-admin-maintenance`, 정책 01 §7.3, Figma `A5` `646:811`)이다. 위 서버 API(`GET`·`PUT /maintenance`)에 연결했다.

| 파일                                                     | 역할                                                                                                            |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `apps/admin/src/app/(console)/maintenance/page.tsx`      | 경로 연결(공통 셸은 `(console)/layout.tsx`)                                                                     |
| `features/maintenance/components/MaintenancePage.tsx`    | 머리말, 불러오는 중(Skeleton)·실패(다시 시도)·성공 분기                                                         |
| `.../MaintenanceForm.tsx`                                | 왼쪽 "점검 설정" 폼(안내·스위치·시작/종료·본문·저장)                                                            |
| `.../MaintenancePreview.tsx`                             | 오른쪽 "미리보기 · 점검 화면"(사용자 `㊽-1` 축소판)                                                             |
| `.../MaintenancePage.css.ts`                             | 스타일(theme 토큰, 새 색 없음)                                                                                  |
| `hooks/useMaintenance.ts`                                | `useGetMaintenance` 조회(재시도 끔)                                                                             |
| `hooks/useMaintenanceForm.ts`                            | 폼 상태, 입력 → `PUT` 본문 변환, 순서 검사, 저장·캐시 갱신·스낵바                                               |
| `packages/shared/src/utils/maintenance-time.ts`          | `isoToKstInputValue`·`kstInputValueToIso`(입력칸 ↔ 서버 ISO, Vitest 추가)                                       |
| `packages/shared/src/constants/maintenance.constants.ts` | 점검 화면 제목·기본 문구·이모지·시간 상자 제목(사용자 화면과 미리보기가 공유, web `constants.ts`가 다시 내보냄) |

- **시각 처리:** 시작·종료는 브라우저 `datetime-local` 입력칸이며 값은 브라우저 시간대와 상관없이 항상 한국 시간이다. 저장할 때 `+09:00`을 붙이고, 불러올 때 `toKst`로 한국 시간으로 바꾼다. 한국은 서머타임이 없어 고정 오프셋이 안전하다. 없는 날짜(2월 30일)와 형식 오류는 `null`(= 시각 없음)로 본다. 좁은 폭에서 달력 아이콘이 날짜 글자를 가려서, `showPicker()`를 지원하는 브라우저에서는 아이콘을 숨기고 칸을 누르면 달력이 열리게 했다(지원하지 않으면 아이콘을 그대로 둠). 라벨(`시작`·`종료`) 글자를 눌렀을 때 브라우저가 입력칸에 전달하는 클릭으로는 달력을 열지 않는다(클릭 위치가 입력칸 안일 때만 열기). 날짜 칸 + 시·분 선택 목록(24시간)도 시험했으나 다른 입력칸과 통일성이 떨어지고 시·분이 한꺼번에 보이는 것이 과해서 되돌렸다(2026-12-24, 사용자 결정). 12시간 표기와 오전/오후 칸 순서는 브라우저가 정해 바꿀 수 없다.
- **검사:** 종료가 시작보다 앞서면(날짜 포함 비교, 밤 10시 ~ 다음 날 새벽 2시는 정상) 시간 칸 아래 오류와 함께 저장 버튼을 막는다. 한쪽만 입력하면 "점검 화면에 시간이 보이지 않아요" 경고를 띄운다(저장은 허용, 서버 규칙과 같음). 본문은 `useCharLimit`으로 100자(이모지 1자)이며 비우면 기본 문구가 나간다.
- **저장:** 확인 창 없이 즉시 적용한다(정책). 성공하면 서버가 돌려준 값으로 `GET` 캐시와 폼을 맞추고 스낵바로 알린다(켬/끔/그 밖). 400은 서버 문구를, 그 밖은 기본 문구를 보인다(401은 전역 처리).
- **시안과 다른 점(사용자 확인 필요, 정책 미개정):** ① 시작·종료는 글자 입력이 아니라 브라우저 날짜·시간 선택칸(표시 모양은 브라우저 언어를 따름) ② 노란 안내 색은 시안 `#FFF6E0`·`#6F5210`과 같은 토큰이 없어 `bg.warningWeak`·`fg.warningContrast` ③ 스위치 꺼짐 색은 시안에 없어 `fg.disabled` ④ 시안 본문 설명의 `` ` `` 문자를 굵은 글씨로 ⑤ 한쪽만 입력했을 때 경고 문구 추가 ⑥ 시안의 2단 폭(640+456)은 1280 화면에서 줄어들도록 `minmax(0, …)`.
- **검증:** shared Vitest 57개(새 변환 함수 5개, `TZ`가 서울·UTC·LA·오클랜드일 때 모두 통과), admin·web·shared typecheck·lint·Prettier, 개발 서버(3001)에서 `/maintenance` 컴파일(200)과 `login-as` → 같은 주소 `GET /api/admin/v1/maintenance` 응답을 확인했다.
- **미검증:** 브라우저에서 시안 비교(미리보기 위치·간격 포함), 저장·스낵바·오류 표시 동작, 스위치 모양, Safari의 날짜·시간 선택칸과 칸을 눌렀을 때 달력이 열리는지(`showPicker`), 점검을 켠 뒤 사용자 앱이 `㊽-1`로 바뀌는 흐름. admin에는 테스트 도구가 없어 화면 단위 테스트는 없다.

### 어드민 사용자 관리 `A3` 서버 — `GET /users`·`GET /users/:userId`·`POST /users/:userId/suspend`·`unsuspend` (2026-12-26)

A 담당 사용자 요청·Claude 작성·테스트(브랜치 `feat/admin-user-manage`, 정책 01 §7.2, 06 어드민 사용자 API 4개, Figma 목록 `645:757`·상세 `645:906`·탈퇴 상세 `653:730`)이다. 가드는 `AdminAuthGuard`만 쓰고 점검 가드는 없다(어드민은 점검 중에도 쓴다).

| 파일 (`apps/server/src/admin/users/`)              | 역할                                                                                                          |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `users.controller.ts`                              | 주소 4개, 정지·해제는 `@HttpCode(204)`                                                                        |
| `users.service.ts`                                 | 응답 모양 만들기(탈퇴자 값 비우기·KST·승급 행·재가입 가능일), 정지·해제 트랜잭션                              |
| `users.repository.ts`                              | 목록(필터·검색·20건 페이지·카드/밥자리 수)과 상세 조회. 둘 다 `RepeatableRead` 트랜잭션 한 번에 읽는다        |
| `user-id.ts`                                       | 주소의 `:userId` 검사(양의 정수·INT 범위가 아니면 404)                                                        |
| `dto/get-users.dto.ts`·`get-users-userid.dto.ts`   | 목록·상세 요청 쿼리와 응답 모양(`@ApiProperty`)                                                               |
| `dto/post-users-userid-suspend.dto.ts`·`unsuspend` | 본문이 없어 스텁 주석만 둔다(폴더 구조 보존)                                                                  |
| `users.module.ts`                                  | `UsersModule`(A 계약 함수)·`FeedingSosModule`(D 계약 함수) import, `app.module.ts` `ADMIN_API_MODULES`에 등록 |

- **정지·해제:** 정지는 한 트랜잭션에서 `UsersService.suspend` → `SosService.closeActiveByRequester(tx, id, 'ADMIN_ACTION')` → `reopenByAcceptor(tx, id)` 순서다. 이미 탈퇴면 409 `ALREADY_WITHDRAWN`이 먼저 나서 SOS를 건드리지 않는다. 해제는 `unsuspend`만 부른다. 이미 정지·정상이어도 조용히 204(멱등)다.
- **사용자 결정 5개(2026-12-26, ①②③④는 2026-12-28 화면 PR에서 정책 01 §7.2·06 §8.2에 반영, ⑤는 정책 미개정):** ① 냥이 카드·밥자리 수는 삭제(`deleted_at`)한 것을 빼고 운영자 숨김·정지로 인한 숨김은 센다 ② 정지·해제 응답은 204 ③ 닉네임 검색은 부분 일치·대소문자 무시이고 `%`·`_`·`\`는 글자 그대로 찾는다 ④ 상태=탈퇴를 고르고 검색어를 넣으면 0건 ⑤ `provider`는 DB 코드값 그대로(`naver`·`kakao`·시드 `dev`).
- **보고할 불일치:** ERD의 `provider` 값은 대문자로 적혀 있으나 실제 코드는 소문자다(코드를 따름, ERD 미수정).
- **정책 반영(2026-12-28):** 역할 필터와 검색어는 탈퇴한 사용자를 뺀다(ERD상 `role`은 NOT NULL이라 탈퇴해도 값이 남지만 화면은 `-`로 보여 주므로, 필터는 `status <> 'WITHDRAWN'` 조건으로 뺀다. 공백만 넣은 검색어는 검색어 없음으로 본다), 재가입 가능일은 탈퇴일 + 14일 계산(재가입 차단 테이블이 해시 기반이라 사용자와 연결할 수 없음). 탈퇴 계정의 정지 요청 409는 정책에 이미 있다.
- **제 판단(확인 필요, 정책 미개정):** 목록은 최근 가입순(id 내림차순), 상세는 초대 코드를 쓴 사람 id를 내려보내지 않는다, 탈퇴한 사용자의 상세는 승급·동네·초대 코드를 읽지 않는다.
- **검증:** 가짜 DB를 쓴 HTTP 시험 37개(`users.integration.test.ts`, 서울·UTC·LA·오클랜드 모두 통과)와 변이 시험 5종(재오픈을 마감보다 먼저·탈퇴 닉네임 노출·재가입일 +13일·204 제거·역할 검사 제거). 진짜 PostgreSQL(로컬 임시 클러스터 + `_itest` DB)에서 repository 시험 17개(`test/a-admin-users.itest.test.ts`, `RUN_A_DB_ITEST=1`·`ITEST_DATABASE_URL`, 로컬·`_itest`가 아니면 쓰기 전에 중단, 만든 행만 정리)가 통과했고 변이 4종(이스케이프 제거·역할 필터의 탈퇴 제외 제거·정렬 반전·삭제 제외 제거)이 실패로 잡혔다. server 전체 1065개·typecheck·lint·Prettier, `openapi`·`generate`(어드민 `useGetUsers`·`useGetUsersUserId`·`usePostUsersUserIdSuspend`·`usePostUsersUserIdUnsuspend`와 zod)와 api·admin typecheck를 확인했다.
- **공용 개발 DB 확인(2026-12-28, 사용자 실행·확인):** Swagger에서 `login-as` 후 목록(필터·검색), 수호집사·집사 상세, 정지·해제 뒤 상세 상태, 없는 id·잘못된 id 404, 쿠키 없음 401을 확인했다.
- **미검증:** 정지 때 진행 중인 SOS가 실제로 닫히고 수락자의 SOS가 다시 열리는 흐름(단위·가짜 DB로만 확인), 동시 정지 요청, 운영 환경. 화면은 아래 절이다.

### 어드민 사용자 관리 화면 `A3` (2026-12-28)

A 담당 사용자 요청·Claude 작성(브랜치 `feat/fe-admin-user`, Figma 목록 `645:757`·상세 `645:906`·정지 모달 `645:971`·정지된 계정 `650:755`·해제 모달 `650:826`·탈퇴 상세 `653:730`)이다. 서버는 위 절을 따른다.

| 파일 (`apps/admin/src/features/users/`)                 | 역할                                                                                      |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `components/UsersPage.tsx`·`.css.ts`                    | 목록: 머리말, 역할·상태 필터 칩, 닉네임 검색(300ms 디바운스), `AdminListTable`, 하단 안내 |
| `components/UserDetailPage.tsx`                         | 상세 경계: 로딩 Skeleton, 401 `/login`, 404 `UserNotFound`, 그 밖 `ErrorState` 재시도     |
| `components/UserDetail.tsx`·`.css.ts`                   | 머리말·브레드크럼, 기본 정보(정상·정지·탈퇴 별 표시), 오른쪽 계정 카드·초대 코드          |
| `components/UserAccountCard.tsx`                        | 정지·해제 카드와 확인 모달(`key={status}`로 상태가 바뀌면 카드를 다시 만든다), 탈퇴 안내  |
| `components/UserInviteCodes.tsx`                        | 수호집사 초대 코드 목록(`발급 n/3`, 상태 배지, 사용한 사람은 표시하지 않음)               |
| `components/UserBadge.tsx`·`.css.ts`                    | 상태·역할·초대 코드 상태 배지(`vars.color.*`만 사용)                                      |
| `components/UserNotFound.tsx`                           | 없는 사용자 안내(공통 `NotFoundPage` 문구, 목록 조건 복원)                                |
| `hooks/useUsers.ts`·`useUserSuspension.ts`              | 목록 조회·주소 쿼리 갱신, 정지·해제 요청 후 스낵바와 상세·목록 갱신                       |
| `utils/user-params.ts`·`user-labels.ts`·`user-error.ts` | 주소 쿼리 해석·만들기, 표시 문구(로그인 수단·날짜·승급), 정지·해제 오류 문구              |

- **동작:** 필터·검색어·페이지는 주소 쿼리에 담는다(필터 변경은 `push`, 검색·범위 보정은 `replace`, 바뀌면 1쪽). 잘못된 쿼리 값은 기본값으로 돌린다. 이전 목록을 유지하며 다음 쪽을 불러온다(`keepPreviousData`).
- **정책 변경(사용자 결정, 같은 PR):** 정책 01 §7.2에 닉네임 검색, 역할 필터의 탈퇴자 제외, 탈퇴+검색어 0건, 재가입 가능일(탈퇴일 + 14일), 냥이 카드·밥자리 수 기준 행을 추가하고, 06 §8.2 정지·해제에 204를 적었다.
- **시안과 다르거나 시안에 없어 제가 정한 것(확인 필요, 정책 미개정):** 빈 목록 문구, 정지·해제 성공·실패 스낵바 문구, 초대 코드 `회수됨` 배지, 링크 색(`fg.informativeContrast`로 가정), `콘텐츠에서 보기 ›`의 `?userId=`(C `A6` 미구현이라 규칙 미확정).
- **검증:** admin typecheck·ESLint·Prettier, admin `next build`(`/users`·`/users/[userId]` 동적 라우트)를 확인했다.
- **미검증:** 브라우저에서 시안 비교, 공용 개발 DB로 화면의 정지·해제·필터·검색·페이지 이동, 빈 목록(`A3-6`), 열린 모달 중 상태 변경, Safari. admin에는 테스트 도구가 없어 단위 테스트는 없다.

### 프로필 수정 `PATCH /me/profile` (2026-12-29)

A 담당 사용자 요청·Claude 작성·테스트(브랜치 `feat/me-profile`, 정책 01 §3.5·§3.6·§6.4, 06 #6)이다. 가드는 점검·로그인·정지(M·A·S)다.

| 파일                                                 | 역할                                                                                                 |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `apps/server/src/users/profile.service.ts`           | 입력 판단(금칙어·사진 키 소유), 트랜잭션(행 잠금 → UPDATE), 커밋 뒤 예전 사진 삭제, UNIQUE 위반 변환 |
| `apps/server/src/users/dto/patch-me-profile.dto.ts`  | 요청 검증: 닉네임(`GraphemeLength` 2~10 + 허용 글자), 사진 키(문자열 또는 `null`), 둘 다 선택        |
| `apps/server/src/users/users.repository.ts`          | `lockProfile`(`FOR NO KEY UPDATE`로 읽기), `updateProfile`(값이 있는 칸만 UPDATE)                    |
| `apps/server/src/users/users.controller.ts`·`module` | `PATCH /me/profile` 연결, `ProfileService` 등록                                                      |
| `packages/shared/src/utils/forbidden-nicknames.ts`   | `NICKNAME_PATTERN`, 금칙어 초안, `isForbiddenNickname`(프론트·서버 공용)                             |
| `apps/server/src/users/profile.integration.test.ts`  | HTTP 시험 35개(가짜 DB·S3). 쿠키 → 가드 → 검증 → 서비스 → 오류 필터                                  |

- **왜 `UsersService`와 분리했나:** 승급·초대 코드 등 다른 담당 코드가 `UsersService`를 만들어 쓰는 시험이 많아 생성자에 의존성을 더하면 그 시험이 깨진다. 프로필 수정만 `ProfileService`가 맡는다.
- **요청·응답:** `{ nickname?, profileImageKey? }`(안 보낸 것은 그대로, `profileImageKey: null`은 사진 제거 → 기본 이미지). 둘 다 없으면 400. 응답은 `GET /me`와 같다. 정책 예시는 둘 다 보내는 모양이라 부분 수정은 사용자 결정(정책 미개정)이다.
- **닉네임:** 2~10자, 한글(자모 포함)·영문·숫자·밑줄. 형식 오류는 400 `VALIDATION_FAILED`, 금칙어·중복은 400 `NICKNAME_UNAVAILABLE`. 중복은 미리 조회하지 않고 DB UNIQUE 위반을 받아 변환한다(동시 저장도 한 명만 성공). 자모 허용은 제 판단(확인 필요)이다.
- **사진 키:** `private/profile/{내 userId}/{uuid}.webp`만 받는다(남의 사진·다른 폴더·`..` 거절). 탈퇴 때 `private/profile/{userId}/` 폴더째 지우는 팀 계획이 빠짐없이 통하게 하는 전제이기도 하다.
- **예전 사진 파일:** 사진을 바꾸거나 지우면 **커밋 뒤에**(`afterCommit`) 직전 사진 1개를 S3에서 지운다. 같은 키 재전송·예전 사진 없음·내 폴더가 아닌 옛 키는 지우지 않는다. 지우기 실패는 경고 로그만 남기고 저장은 유지한다. 저장하지 않고 나간 업로드 등 나머지는 탈퇴 때의 폴더 삭제가 정리한다(탈퇴 API에서 `deleteByPrefix`를 만들 예정, 서버 IAM의 `s3:ListBucket` 권한은 E 확인 필요).
- **금칙어 초안(팀 리뷰 필요):** 운영진 사칭(`운영자`·`관리자`·`어드민`·`공식` 등)과 욕설은 닉네임에 들어 있으면 막고, `길냥`은 정확히 같을 때만 막는다(부분 일치면 `길냥이` 같은 흔한 닉네임이 막힘). 숫자·밑줄·대소문자는 무시해서 `관리자_1`도 막는다. `한남`·`새끼`처럼 일반 단어와 겹치는 말은 오탐이 커서 뺐다. 자동 닉네임의 모든 조합이 이 검사를 통과하는지는 `auto-nickname.test.ts`가 확인한다.
- **검증:** HTTP 시험 35개(401·403, 형식 오류 8종, 사진 키 7종, 금칙어·UNIQUE·롤백, 사진 교체·제거·재전송·S3 실패, 탈퇴 404, 잠금 순서)와 변이 6종(키 검사 제거·금칙어 제거·커밋 전 삭제·같은 키 삭제·UNIQUE 변환 제거·잠금 순서)이 모두 실패로 잡혔다. shared 시험 28개, server 전체 1180개·shared 85개, typecheck·lint·Prettier, `openapi`·`generate`(재생성 동일, `usePatchMeProfile`·zod)를 확인했다.
- **미검증:** 공용 개발 DB의 실제 UNIQUE 위반 변환·행 잠금, 실제 S3 삭제(로컬 `S3_PRIVATE_BUCKET` 설정 필요), 사진 키가 S3에 실제로 있는지(키 모양만 검사), 저장은 됐는데 응답 서명이 실패해 500이 나가는 경우(`GET /me`와 같은 한계). 프로필 화면(`MY5`·`MY6`)은 아직 없다.

### 토큰 갱신 `POST /auth/refresh`·로그아웃 `POST /auth/logout` (2026-12-21)

A 담당 사용자가 코드를 작성하고 Claude가 TODO 뼈대·검토·Vitest·문서를 맡았다(정책 01 §6.3·§6.7, 06 §8.1 #2·#3).

- **파일:** `auth/auth.controller.ts`(주소·가드·204·Swagger), `auth/auth.service.ts`(`refresh`·`logout`·실패 도우미 `unauthorizedAndClear`), `auth/auth.repository.ts`(`findUserById`), `auth/auth.module.ts`(컨트롤러·서비스·리포지토리 등록), `auth/auth.integration.test.ts`. 토큰·쿠키 도구는 기존 `TokenService`·`CookieService`를 쓴다.

| 요청                 | 가드                                                 | 결과                                                                                                 |
| -------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `POST /auth/refresh` | `MaintenanceGuard`만 (access가 만료된 상태라 A 없음) | 성공 204 + 새 access·refresh 쿠키 / 실패 401 + 쿠키 2개 삭제 / 정지 403 `USER_SUSPENDED` + 쿠키 유지 |
| `POST /auth/logout`  | `MaintenanceGuard`, `AuthGuard` (S 없음)             | 204 + access·refresh 쿠키 2개 삭제                                                                   |

- **`refresh` 순서:** ① refresh 쿠키 읽기 → ② `verifyUserRefreshToken`(서명·만료·처음 로그인부터 90일 상한, 실패는 `null`) → ③ `users` 조회(없거나 `WITHDRAWN`이면 실패) → ④ `SUSPENDED`면 403, 쿠키 유지 → ⑤ `ACTIVE`면 새 access·refresh를 쿠키로 내려준다. ①②③ 실패는 `unauthorizedAndClear`가 쿠키 삭제 헤더를 `res`에 먼저 담고 401을 던진다(오류 응답에도 `Set-Cookie`가 실려 나간다). 이유(위조·만료·탈퇴 등)는 응답에 구분해 알려 주지 않는다.
- **`fia`:** 새 refresh는 `generateUserRefreshToken(user.id, payload.fia)`로 처음 로그인 시각을 그대로 옮겨 적는다. 넘기지 않으면 갱신할 때마다 90일이 다시 시작되어 상한이 사라진다(Vitest가 이를 잡는다).
- **정지 계정:** 서명이 맞은 토큰에서만 `users.status`를 확인하므로 위조 토큰으로 계정 상태를 알아낼 수 없다. 403 때 쿠키를 지우지 않아 정지가 풀리면 다시 로그인하지 않아도 돌아온다. `㊽-2`의 `로그아웃` 버튼이 동작하도록 `logout`에는 `SuspendedUserGuard`를 붙이지 않는다.
- **응답 204(정책 미개정):** 정책에 성공 응답 형태가 없어 두 API 모두 본문 없이 204로 정했다(사용자 결정). 프론트는 쿠키만 믿고 응답 값을 쓰지 않는다. orval 훅은 `usePostAuthRefresh`·`usePostAuthLogout`(반환 `void`)이고 `packages/api/openapi/user.json`·`src/generated/user/`가 갱신되었다.
- **검증:** Vitest `auth.integration.test.ts` 13개와 서버 전체 344개, typecheck(10개)·lint·Prettier. 시험은 실제 `AuthModule`·오류 필터·`cookie-parser`를 연결하고 DB만 가짜로 두었으며, 쿠키 이름은 운영과 같게 접두사를 켰다. `fia` 누락과 쿠키 삭제 누락을 일부러 넣으면 시험이 실패함도 확인했다. 공용 개발 DB(SSM 터널)에서 Postman으로 `login-as` 뒤 `logout`의 쿠키 삭제와 `refresh`의 `gn_at` 변경을 확인했고, 정지 계정은 `logout`이 되고 `refresh`가 403으로 나오며 403 뒤에도 쿠키가 남아 있는 것도 확인했다(사용자 확인).
- **미검증:** `gn_rt` 변경과 `fia` 유지, 90일 초과 등 실패 경로 응답, 브라우저·Safari 쿠키 저장.
- **미구현:** `logout`의 "이 브라우저 웹 푸시 구독 삭제"(구독 저장·삭제 코드가 없어 6주차에 이어붙인다), 프론트의 401 갱신 인터셉터(동시 401 대기열·갱신 실패 시 `①`·정지 시 `㊽-2`). 어드민 `POST /auth/logout`(A1)은 별도 작업이다.

### 네이버 소셜 로그인 `GET /auth/oauth/:provider/login`·`/callback` (2026-12-22)

A 담당 사용자가 코드를 작성하고(TODO 틀 방식) Claude가 검토·Vitest·문서를 맡았다. 6단계의 `CookieService` 임시 쿠키 함수 중 일부와 `OAuthService`·`OAuthController`·모듈 등록은 사용자 요청으로 Claude가 작성했다(정책 01 §6.2·§5.4·§6.4, 06 #1). 서버가 콜백을 처리하는 방식이며 중프의 구글 로그인(`social-auth.controller.js`)과 같은 흐름이다.

```
① GET /auth/oauth/naver/login?returnTo=…
     createState → state·codeVerifier·codeChallenge·transactionNonce
     codeVerifier·nonce → HttpOnly 임시 쿠키 2개 (네이버로는 보내지 않음)
     state·codeChallenge → 네이버 로그인 주소에 붙여 302
② 네이버에서 로그인 → 등록한 Callback URL로 사용자를 되돌려 보냄 (?code=&state=)
③ GET /auth/oauth/naver/callback
     쿠키 읽기 → 곧바로 삭제 → state 검증(서명·10분·nonce·challenge 짝) → 네이버에 code로 소셜 아이디 조회
     → OAuthLoginService: 재가입 차단 확인 → 신규면 가입(자동 닉네임) → access·refresh 쿠키 발급 → 이동 주소
```

- **파일(`apps/server/src/auth/`):** `oauth/naver.client.ts`(네이버 주소 만들기·토큰·프로필 조회, 실패는 `UnauthorizedException`으로 통일), `oauth/oauth-state.service.ts`(state·PKCE 만들기와 검증, `returnTo` 정리), `oauth/oauth-login.service.ts`(재가입 차단·가입·쿠키 발급·이동 주소), `oauth/oauth.service.ts`(시작·콜백 연결), `oauth/oauth.controller.ts`(302 이동만), `auto-nickname.ts`, `rejoin-block-hash.ts`, `auth.repository.ts`(`findUserBySocial`·`findActiveRejoinBlock`·`isNicknameTaken`·`createUser`), `cookie.service.ts`(임시 쿠키 `setOAuthCookies`·`getOAuthCookies`·`clearOAuthCookies`), `common/constants/auth-constant.ts`(임시 쿠키 상수), `auth.module.ts`(등록). 지금은 `naver`만 열려 있고 그 밖의 `:provider`는 404이다.
- **콜백 주소:** 네이버 콘솔의 Callback URL과 `NAVER_REDIRECT_URI`는 같은 값이다. 개발 `http://localhost:3000/api/v1/auth/oauth/naver/callback`(web `rewrites`가 `/api/v1/*`을 서버 4000으로 전달), 운영 `https://gilnyang.com/api/v1/auth/oauth/naver/callback`이며 두 곳을 콘솔에 등록한다. 로그인 뒤 이동은 상대 경로라 `FRONTEND_URL`이 필요 없다.
- **환경변수(키 이름만, 값은 커밋하지 않음):** `NAVER_CLIENT_ID`·`NAVER_CLIENT_SECRET`·`NAVER_REDIRECT_URI`, `OAUTH_STATE_SECRET`(32자 이상, JWT 서명 키 3개와 서로 달라야 함), `WITHDRAWAL_HASH_SALT`(16자 이상). 모두 필수이며 없으면 서버가 시작하지 않는다. 카카오 3개는 주석 상태다.
- **이동 주소:** 취소 `/login`(안내 없음) · state 위조·만료·쿠키 없음·네이버 실패·DB 오류 `/login?error=LOGIN_FAILED`(`⓪-1` 스낵바) · 14일 재가입 차단 `/login?error=REJOIN_BLOCKED`(`⓪-2`, 화면 연결은 프론트와 확인 필요) · 정지 계정 `/suspended`(쿠키 발급, `㊽-2`의 `로그아웃` 버튼이 로그인 쿠키를 요구하므로) · 성공 `returnTo`(`/`로 시작하고 `//`·역슬래시·제어문자가 없는 앱 내부 경로만, 아니면 `/`). 오류는 던지지 않고 주소로 돌려준다.
- **임시 쿠키(정책에 없는 값, 사용자 결정):** `__Secure-gn_oauth_v`(code_verifier)·`__Secure-gn_oauth_n`(nonce), 로컬(`AUTH_COOKIE_PREFIX_ENABLED=false`)은 접두사 없이 `gn_oauth_v`·`gn_oauth_n`. 경로 `/api/v1/auth/oauth`, `Max-Age` 10분(state 유효 시간과 같음), `HttpOnly`·`SameSite=Lax`(네이버에서 돌아오는 이동에도 실림), 접두사를 켜면 `Secure`. `__Host-`는 경로가 `/`로 고정이라 쓸 수 없다. 콜백이 읽는 즉시 지우므로 한 번 쓴 쿠키·state는 다시 쓸 수 없다.
- **신규 가입:** 소셜 닉네임·사진은 가져오지 않고 자동 닉네임(수식어 12 × 고양이 단어 13, 겹치면 숫자 2자리 → 4자리, 최대 10자, 금칙어 목록은 정책 01 §6.4 제안만 있어 미포함)을 쓴다. 가입은 시도마다 새 트랜잭션이며, 오류는 `SqlQueryError`의 `sqlState === '23505'`와 `constraint` 접두사(`uq_users_nickname`·`uq_users_social`)로 구분한다(실제 DB에서 오류 모양 확인). 닉네임 충돌은 최대 3회 재시도, 소셜 계정 충돌은 재시도 없이 기존 사용자로 로그인시킨다.
- **재가입 차단:** `SHA-256(provider + ':' + social_id + salt)` 64자 hex, 만료 14일, 만료 행은 Cron ③(매일 03:00 KST)이 지운다. 이 형식과 salt는 한 번 정하면 바꾸지 않는다(바뀌면 기존 차단이 풀린다). 차단 행을 저장하는 쪽(`DELETE /users/me`)은 아직 없다.
- **정책과 달라진 점(모두 사용자 결정, 정책 미개정):** ① 정책 06 #1·01의 `POST /auth/oauth/:provider`를 GET 시작·콜백 2개로 바꿨다(API 개수 표기도 달라짐). ② 두 주소에 점검 가드(M)를 붙이지 않았다(점검 중 503 JSON이 이동 중인 화면에 그대로 뜨고, 로그인 뒤 다른 API의 503이 `㊽-1`을 띄운다). ③ 임시 쿠키 이름·경로·기간을 정했다. ④ 실패를 JSON이 아니라 `/login?error=` 이동으로 처리한다. ⑤ 로그인 시작·콜백은 `@ApiExcludeEndpoint`로 Swagger·orval에서 뺐다(주소 이동이라 훅이 필요 없음, `openapi`·`generate` 결과 변경 없음). ⑥ 컨트롤러는 쿼리를 DTO로 받지 않는다(네이버가 붙이는 `error_description` 등을 전역 검증 파이프가 400으로 막기 때문, 값 검사는 서비스).
- **검증:** Vitest 이 단계분 `naver.client` 24·`oauth-state` 60·`auto-nickname` 16·`rejoin-block-hash` 6·`env.validation` 증가분·`oauth-login.service` 29·`cookie.service` 19·`oauth.service` 28·`oauth.controller` 15(실제 Nest 라우팅·`cookie-parser`·전역 검증 파이프·오류 필터를 연결하고 네이버·DB만 가짜, 302·`Location`·`Set-Cookie` 확인), 서버 전체 703개·typecheck·lint. 변이 시험으로 서명·nonce·만료·returnTo·쿠키 경로·접두사 검사를 빼면 시험이 실패함을 확인했다. 공용 개발 DB(SSM 터널)에서 임시 스크립트(삭제함)로 서비스를 트랜잭션 롤백 안에서 21개 확인했다(신규 가입·기존 로그인·정지·재가입 차단·닉네임 충돌 재시도·소셜 중복·맨 바깥 트랜잭션 UNIQUE 오류 모양·`.env.development` 환경변수 검사·롤백 후 DB에 남지 않음). 사용자가 실제 브라우저에서 `localhost:3000`으로 네이버 로그인해 `users`에 `provider='naver'` 행(자동 닉네임·`BUTLER`·`ACTIVE`)이 생기고 홈으로 돌아옴, `gn_at` 발급, `GET /me` 200, 재로그인 시 새 행 없음, 콘솔의 `POST /auth/refresh` 204(`gn_rt`가 저장돼 경로 제한대로 전송됨)를 확인했다. 이 확인으로 web `rewrites`의 302·`Set-Cookie` 전달과 네이버 토큰·프로필 응답(`response.id`)도 실제로 맞음이 확인됐다. 개발 서버에서 curl로 로그인 시작 302(실제 네이버 주소·S256)·쿠키 없는 콜백(`LOGIN_FAILED`)·취소(`/login`)·`kakao` 404도 확인했다.
- **미검증:** 네이버 화면에서 취소하는 경로의 실제 시험, 정지 계정·재가입 차단의 실제 소셜 로그인(서비스 DB 확인·Vitest로만 확인), 운영 환경(도메인·쿠키 접두사 `__Secure-`·`__Host-`·네이버 운영 Callback URL), Safari 쿠키 저장. `gn_rt`는 `HttpOnly`·경로 제한(`/api/v1/auth/refresh`)이라 브라우저 쿠키 목록에서 바로 보이지 않을 수 있다(저장은 콘솔의 refresh 204로 확인). 위 `refresh`·`logout` 절의 "`gn_rt` 변경 미검증"은 이 로그인 뒤 브라우저에서 `gn_rt`가 저장되고 refresh가 204로 성공함을 확인해 일부 해소됐다(`fia` 유지·90일 초과는 여전히 Vitest로만 확인).
- **미구현:** 로그인 화면 `⓪`과 `?error=` 스낵바(프론트), 프론트의 401 갱신 인터셉터(access 30분 만료 뒤 자동 `refresh`가 없어 지금은 만료되면 401), 카카오 로그인(`KakaoClient`·환경변수 주석 해제), 점검 중 로그인 시작을 `/maintenance`로 보내는 개선, 로그아웃 화면, 탈퇴 시 재가입 차단 행 저장.
- **`main` 병합 전:** SSM Parameter Store에 운영용 JWT 서명 키 3개, `NAVER_CLIENT_ID`·`NAVER_CLIENT_SECRET`·`NAVER_REDIRECT_URI`(운영 주소), `OAUTH_STATE_SECRET`, `WITHDRAWAL_HASH_SALT`를 개발용과 다른 값으로 등록하고 네이버 콘솔에 운영 Callback URL을 추가한다. `DEPLOY_ENABLED=true`라 값이 없으면 병합 뒤 서버가 환경변수 검사에서 시작하지 못한다.

### 카카오 소셜 로그인 `GET /auth/oauth/kakao/login`·`/callback` (2026-12-22)

네이버 로그인(위 절)과 같은 구조에 카카오를 더했다(브랜치 `feat/kakao-login`). 주소·쿠키·실패 이동·가입·재가입 차단·자동 닉네임은 모두 네이버와 같고 `provider`만 `kakao`다(`users.provider='kakao'`, 소문자로 저장).

- **새 파일:** `auth/oauth/kakao.client.ts`(`KakaoClient` — 로그인 주소 만들기 `buildAuthorizeUrl`, 돌아온 code로 회원번호 알아내기 `fetchSocialId`), `auth/oauth/social-request.ts`(네이버·카카오가 같이 쓰는 요청 보내기 `requestSocialJson`(10초 제한·JSON 읽기·실패는 401 하나로 통일)과 오류 `socialLoginFailedError`). `naver.client.ts`는 이 공통 도구를 쓰도록 바꿨다(동작 변화 없음, 기존 시험 24개 그대로 통과).
- **연결한 곳:** `oauth.service.ts`의 `#resolveProvider`에 `kakao` 한 줄, `SocialClient`를 명시 타입으로(state는 선택 값), `auth.module.ts`에 `KakaoClient` 등록, `env.validation.ts`에 `KAKAO_CLIENT_ID`·`KAKAO_CLIENT_SECRET`(필수 문자열)·`KAKAO_REDIRECT_URI`(필수 URL)를 열었고 `generate-openapi.ts`의 가짜 환경변수에 3개를 더했다.
- **카카오 문서와 네이버의 차이(2026-12-22 카카오 개발자 문서 "카카오 로그인 REST API"로 확인):** ① 토큰 요청에 `redirect_uri`가 필수다(로그인 시작 때 쓴 값과 같아야 함). ② 토큰 요청에 `state`를 보내지 않는다(검증은 우리 서버가 콜백에서 끝냄). ③ 회원 정보 `GET https://kapi.kakao.com/v2/user/me`의 응답은 `{ id: 숫자(Long) }`이며 동의 항목 설정 없이 항상 내려온다 → 문자열로 바꿔 `users.social_id`에 저장하고, 안전한 정수 범위를 넘는 값은 거절한다(zod `.int()`). ④ 카카오 앱은 클라이언트 시크릿이 켜진 상태가 기본이라 토큰 요청에 `client_secret`을 보낸다. ⑤ 취소하면 `?error=access_denied`로 돌아와 네이버와 같이 `/login`으로 보낸다.
- **PKCE는 카카오 문서에 없지만 실제로는 통과한다:** 로그인 요청·토큰 요청 표에 `code_challenge`·`code_verifier`가 나오지 않는다. 네이버와 같은 방식으로 보냈고, 실제 카카오 로그인이 끝까지 성공해(2026-12-22 사용자 확인) 카카오가 이 값 때문에 거절하지 않음을 확인했다. 다만 카카오가 이 값을 실제로 검사하는지(무시하는지)는 알 수 없다. CSRF는 우리 `state`(서명·nonce 쿠키)가 막는다. 나중에 카카오가 거절하기 시작하면 `code_challenge`·`code_challenge_method`와 `code_verifier`를 카카오 쪽에서만 뺀다.
- **카카오 콘솔 설정(사용자 몫):** ① 카카오 로그인 활성화 ② Redirect URI에 `http://localhost:3000/api/v1/auth/oauth/kakao/callback`과 운영 `https://gilnyang.com/api/v1/auth/oauth/kakao/callback` 등록 ③ 동의 항목은 닉네임·프로필을 켜지 않는다(우리는 받지 않고 회원번호만 쓴다) ④ `KAKAO_CLIENT_ID` = REST API 키, `KAKAO_CLIENT_SECRET` = 같은 키의 클라이언트 시크릿(앱 > 플랫폼 키 > REST API 키). `KAKAO_REST_API_KEY`(C의 지도 검색용)와 같은 앱의 같은 키일 수 있어 A·C가 확인해야 한다(`.env.example` 주석의 기존 확인 사항).
- **검증:** Vitest `kakao.client` 29(문서의 파라미터 이름·body 6개·Bearer 헤더·시간 제한·실패 통일·회원번호 모양 거절)·`oauth.service`·`oauth.controller`(카카오 시작·콜백·취소·네이버 state 혼용 거절·그 외 provider 404)·`env.validation` 증가분, 서버 전체 781개, typecheck·lint·Prettier. 변이 시험(redirect_uri 제거·state 전송·id를 숫자로 반환·`.int()` 제거)으로 시험이 실패함을 확인했다.
- **실제 확인(2026-12-22, 사용자가 브라우저·개발자도구·DBeaver로 확인, 공용 개발 DB):** 로그인 주소 → 카카오 로그인 화면 이동, 로그인 뒤 홈 복귀, `gn_at` 발급(임시 쿠키 `gn_oauth_*`는 콜백 뒤 없음), 콘솔의 `POST /auth/refresh` 204, `GET /me`의 `provider: 'kakao'`·자동 닉네임, `users`에 `provider='kakao'` 행(`social_id`는 회원번호 문자열·`BUTLER`·`ACTIVE`), 길냥 쿠키만 지우고 재로그인하면 새 행 없이 같은 사용자(카카오 쪽 로그인 세션이 남아 있어 로그인·동의 화면 없이 바로 들어옴, 정상), 시크릿 창에서도 동의 화면이 없음(동의 항목을 켜지 않아 정상), 취소 주소 `callback?error=access_denied` → `/login`, 잘못된 `callback?code=abc&state=xyz` → `/login?error=LOGIN_FAILED`, 카카오 화면에서 뒤로가기 뒤 로그인 주소를 새로 열어 끝까지 로그인하면 성공. **이전에 시작한 오래된 카카오 화면으로 로그인하면 `/login?error=LOGIN_FAILED`가 나오는 것은 임시 쿠키(nonce)가 가장 최근 시작한 로그인만 인정하기 때문이라고 판단했다(깨끗한 순서가 성공해 간접 확인, 서버 로그로 원인을 구분하지는 않았다).** 지금은 state·쿠키 검증 실패 때 로그를 남기지 않아 원인 구분이 어렵다(개선 후보, 미적용).
- **미검증:** 카카오 화면에서 직접 취소하는 경로(동의 화면이 없어 `access_denied` 주소로만 시험함), 정지 계정·재가입 차단의 실제 카카오 로그인, 운영 환경(도메인·쿠키 접두사 `__Secure-`·`__Host-`), Safari. 새 환경변수 3개가 필수라 **각자 `.env.development`에 값을 넣어야 서버가 시작된다**(팀 공지 필요, 값은 비공개 공유). **`main` 병합 전에 SSM에 `KAKAO_CLIENT_ID`·`KAKAO_CLIENT_SECRET`·`KAKAO_REDIRECT_URI` 운영 값을 등록해야 한다**(`DEPLOY_ENABLED=true`라 값이 없으면 병합 뒤 서버가 시작하지 못한다).

### 신규 가입 막기 `SIGNUP_ENABLED` · `SIGNUP_CLOSED` (2026-12-28)

시행일(2027-01-27) 전 운영에서 팀 밖 사람이 소셜 로그인으로 가입하지 못하게 막는다(브랜치 `feat/signup-gate`, 2026-12-28 사용자 결정, A 동의, D 작업). 약관 · 처리방침이 공개 전(#197)이라 가입이 열려 있으면 안 된다.

- **동작:** 소셜 로그인 콜백(`oauth-login.service.ts`)에서 처음 보는 계정이고 가입이 닫혀 있으면 사용자를 만들지 않고 쿠키 없이 `/login?error=SIGNUP_CLOSED`로 보낸다. 웹 `features/auth/constants.ts`의 문구 `2027년 1월 27일부터 가입할 수 있어요.`를 기존 `useLoginErrorNotice`가 스낵바로 띄운다. 기존 회원 · 정지 계정 · 개발용 `login-as`는 그대로이며, 재가입 차단(`REJOIN_BLOCKED`)을 먼저 검사한다.
- **`SIGNUP_ENABLED`(선택):** `'true'` 열림 · `'false'` 닫힘. 비우거나 없으면 운영(`NODE_ENV=production`)만 닫고 개발 · 테스트는 연다. 그래서 지금 배포에는 SSM에 등록할 값이 없다. `AUTH_COOKIE_PREFIX_ENABLED`처럼 `'true'`·`'false'`만 받고 빈 문자열은 없는 것으로 본다(`.env.example`을 그대로 복사해도 서버가 켜지게).
- **시행일에 열기:** 운영 SSM에 `SIGNUP_ENABLED=true`를 넣고 재배포한다(E). 시행일이 미뤄지면 웹 문구의 날짜도 함께 바꾼다.
- **검증:** Vitest `oauth-login.service` 7개 추가(닫힘 + 새 계정은 가입 · 쿠키 없음, 기존 회원 · 정지 계정 그대로, 재가입 차단 우선, `'true'`면 운영도 열림, 값이 없으면 운영 닫힘 · 개발 · 테스트 열림)와 `env.validation` 1개, 분기 삭제 · 기본값 반전 변이 시험 2종, server · web typecheck · lint, server 전체 테스트. **미검증:** 실제 소셜 로그인에서의 이동과 스낵바, 운영 환경.

### 점검 여부 조회 `GET /maintenance` (2026-12-22)

앱을 다시 열 때 프론트가 "점검이 끝났나?"를 확인하는 API다(정책 01 §8 #13, §6.8 `㊽-1`). 브랜치 `feat/maintenance`.

- **파일(`apps/server/src/maintenance/`):** `dto/get-maintenance.dto.ts`(응답 모양, Swagger `@ApiProperty`), `maintenance.repository.ts`(`findSetting()` — `maintenance_settings`의 `id = 1` 행 하나를 읽음, 없으면 `null`), `maintenance.service.ts`(`getMaintenance()` — DB 행을 응답으로 바꿈), `maintenance.controller.ts`(`@Get()` 하나, 가드 없음), `maintenance.module.ts`. `app.module.ts`의 `USER_API_MODULES`에 `MaintenanceModule`을 등록했다.
- **응답:** `{ isActive, startAt, endAt, message }`. 시각은 `toKst(...).format()`으로 KST `+09:00` 문자열이며 비어 있으면 `null`(`null`에 `toKst`를 부르면 `"Invalid Date"` 문자열이 나와서 값이 있을 때만 변환한다). `message`는 비어 있으면 `null` 그대로 내리고 기본 문구는 프론트가 채운다. 행이 아직 없으면 `{ isActive: false, startAt: null, endAt: null, message: null }`이다(마이그레이션·시드가 행을 만들지 않아 가드와 같이 "행 없음"을 점검 아님으로 본다).
- **가드를 붙이지 않는 이유:** 점검 중에 이 질문이 막히면 점검이 끝났는지 알 수 없다. `MaintenanceGuard`에도 이 주소는 예외로 통과시키는 코드가 이미 있어(`GET /api/v1/maintenance`) 전역으로 걸려도 막히지 않는다. 가드와 서비스가 KST 변환을 따로 갖는 중복은 남겼다(가드를 건드리지 않기 위해, `A5` 구현 때 합치는 것을 권장).
- **하지 않은 것:** 점검 설정 저장 `PUT /maintenance`와 어드민 `GET /maintenance`(`A5`, 5주차), 프론트 `MaintenancePage`(`㊽-1`)와 앱 재진입 시 호출.
- **검증:** Vitest 14개 — 서비스 8(행 없음·점검 중 KST 변환·시각 `null`·시작/종료 중 하나만·점검 꺼짐·문구 `null`·응답 필드 4개만·1회 조회)과 컨트롤러 6(실제 Nest 라우팅·오류 필터에 점검 가드를 전역으로 걸고 가짜 DB 연결: 로그인 없이 200·행 없음 응답·**점검 중에도 200**·같은 점검 중 다른 API는 503·주소 겹침 404·`id = 1` 조회). 서울·UTC·LA·오클랜드 4개 시간대에서 통과하고, 변이 시험(시각 `null` 변환·행 없음 처리 제거·`@Get` 경로 겹침·`id` 변경)에서 시험이 실패함을 확인했다. 서버 전체 802개·typecheck(server·api)·lint·Prettier 통과. `openapi`·`generate`로 `packages/api`에 `useGetMaintenance`·`GetMaintenanceResponseDto`·zod 스키마를 만들었고(경로 29개), 생성물에 다른 담당이 고친 `truncated` 설명 문구 갱신이 함께 반영됐다.
- **실제 DB 확인(사용자가 DBeaver·브라우저로 확인, 공용 개발 DB):** 행이 없는 상태에서 `GET /api/v1/maintenance`가 `isActive: false`와 나머지 `null`을 내리는 것을 확인했고, `maintenance_settings`에 `id = 1` 행을 넣고 `GET /api/v1/maintenance`가 `isActive: true`·시각 `+09:00`·문구를 내리는 것, 같은 점검 중에 `GET /api/v1/me`가 503 `MAINTENANCE`인 것을 확인한 뒤 행을 지워 원상복구했다(점검 중에는 팀원의 사용자 API도 503이 되므로 짧게만 확인한다). 처음에는 `start_at`·`end_at`·`message`가 비어 있어 `null`로 나왔고(값이 없을 때의 정상 동작), `UPDATE`로 값을 채운 뒤 시각이 `+09:00`으로 나왔다.
- **미검증:** 앱 화면 `㊽-1`과의 연결(프론트 없음), 운영 환경.

### web 정지 화면 `㊽-2` (2026-12-23)

브랜치 `feat/fe-suspended-page`. Figma `㊽-2` `623:674`를 구현했다. 이 화면으로 **보내는 일**(403 `USER_SUSPENDED` → `/suspended`)은 axios 전역 인터셉터 몫이라 아직 연결하지 않았다(소셜 로그인 콜백이 정지 계정을 `/suspended`로 보내는 것은 서버에 이미 있다).

| 파일                                                        | 역할                                                                                                                                    |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/src/app/(app)/suspended/page.tsx`                 | `/suspended` 라우트(title `이용 정지`). `SuspendedPage`만 렌더링한다.                                                                   |
| `features/suspended/components/SuspendedPage.tsx`·`.css.ts` | 이모지 원 → 제목 → 안내 → `로그아웃` 버튼. 버튼은 공통 `Button`(`neutral`·`lg`·`fullWidth`)이라 Figma(`#2A3038`·52px·모서리 12)와 같다. |
| `features/suspended/hooks/useSuspended.ts`                  | `useGetMe()`로 정지 여부 판단, `usePostAuthLogout()`으로 로그아웃. 반환값 `isChecking`·`isLoggingOut`·`logout`.                         |
| `features/suspended/constants.ts`                           | 문구, 홈·로그인 주소, 로그아웃 실패 스낵바 문구.                                                                                        |

- **정지 여부 확인(정책에 없는 제 판단, 정책 미개정):** 정지 전용 조회 API가 없어 `GET /me` 결과로 판단한다. `403`(정지)이면 화면을 보여 주고, `200`(정지 아님)이면 홈으로, `401`(비로그인)이면 `/login`으로 보낸다. 그 밖의 오류(네트워크 등)는 판단할 수 없어 화면을 그대로 보여 준다(할 수 있는 일이 로그아웃뿐이라 해가 없음). 확인하는 동안과 이동하는 동안은 화면을 `visibility: hidden`으로 숨긴다. `retry`는 이 화면에서만 껐다.
- **로그아웃:** `POST /auth/logout`(쿠키 2개 삭제, 정지 계정도 호출 가능)에 성공하면 TanStack Query 캐시를 모두 비우고(이전 사용자 데이터가 남지 않게) 홈 `①`으로 이동한다. 요청 중과 성공 뒤 이동하는 동안은 버튼이 `loading`이라 다시 눌러도 요청하지 않는다. 실패하면 스낵바 `로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.`(문구는 정책에 없어 제안값)만 띄운다. 웹 푸시 구독 삭제는 구독 코드가 없어 하지 않았다(`logout` 서버도 같음).
- **정지 사유:** 표시하지 않는다(정책).
- **버튼 눌림 효과(사용자 요청, Figma에 없는 추가 스타일, 정책 미개정):** `로그아웃` 버튼을 누르면 2px 내려간다(`SuspendedPage.css.ts`의 `logoutButton`). 로그인 화면 소셜 버튼(`SocialLoginButton.css.ts`)과 같은 값이되 색이 어두워지는 효과는 뺐고, 색 변화는 공통 `Button`의 기본 눌림 색을 그대로 쓴다. 공통 `Button`의 `transition`(색만 있음)보다 우선하도록 `&&`로 선택자를 올렸고, 로딩 중(비활성)에는 움직이지 않으며 움직임 줄이기 설정이면 내려가지 않는다. 빌드된 CSS에 규칙이 들어간 것까지 확인했고, 실제 눌림 동작은 사용자 확인 필요.
- **검증:** web typecheck·lint·Prettier·`next build`(`/suspended` 정적 생성)를 마쳤다. **미검증:** 화면과 Figma 비교, 정지 계정(`SUSPENDED`)으로 `login-as` 뒤 `/suspended`를 열었을 때의 실제 표시, 정상 계정·비로그인으로 열었을 때의 이동, 로그아웃 성공(쿠키 삭제·홈 이동)·실패 스낵바, 모바일 Safari. web에는 테스트 도구가 없어 단위 테스트는 없다.

### web 로그인 화면 `⓪` (2026-12-22)

브랜치 `feat/fe-login-page`. Figma `⓪` `73:2` · `⓪-1` `222:322` · `⓪-2` `384:607`(같은 화면 + 스낵바)을 구현했다.

| 파일                                                                                                  | 역할                                                                                                                                                                                                                         |
| ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/src/app/(app)/login/page.tsx`                                                               | `/login` 라우트. `useSearchParams`가 들어 있는 `AuthPage`를 `Suspense`로 감싸고 title `로그인`을 둔다.                                                                                                                       |
| `features/auth/components/AuthPage.tsx`·`.css.ts`                                                     | 화면 조합과 스타일(Figma 절대 좌표를 flex·margin으로 옮김, 간격 옆 주석에 Figma 위치 계산). 글자 크기·굵기는 토큰이 없어 숫자로 적었다.                                                                                      |
| `features/auth/components/SocialLoginButton.tsx`·`.css.ts`                                            | 카카오(`vars.color.external.kakao`)·네이버(`external.naver`) 버튼. 일반 `<a>`로 서버 로그인 시작 주소에 이동한다(`Link`는 미리 호출해 임시 쿠키가 생길 수 있어 쓰지 않음). 이동 중에는 `aria-disabled`로 중복 클릭을 막는다. |
| `features/auth/constants.ts`                                                                          | 홈·로그인 주소, 수호집사 위저드 시작 주소(임시 `/guardian/verify`), `getSocialLoginPath`, `?error=` 문구(`LOGIN_FAILED`·`REJOIN_BLOCKED`).                                                                                   |
| `features/auth/hooks/useLoginErrorNotice.ts`                                                          | `?error=` 값을 읽어 스낵바를 한 번만 띄우고 `router.replace('/login')`로 주소를 정리(StrictMode 중복 방지). 모르는 값은 스낵바 없이 주소만 정리.                                                                             |
| `features/auth/hooks/useRedirectIfLoggedIn.ts`                                                        | `useGetMe()`가 성공하면 홈으로 이동. 비로그인 401은 콘솔에 보이지만 정상이다.                                                                                                                                                |
| `features/auth/hooks/useSocialLoginStart.ts`                                                          | 이동 중 상태. 뒤로 가기로 돌아올 때(`pageshow` `persisted`) 다시 풀어 준다. 두 번 누르면 임시 쿠키가 덮어써져 `LOGIN_FAILED`가 날 수 있어 필요하다.                                                                          |
| `packages/theme/src/tokens/typography.ts`                                                             | `brandFont` 추가(`vars.typography.brandFont`).                                                                                                                                                                               |
| `packages/theme/src/fonts/Jalnan2.otf`, `apps/web/src/styles/fonts.ts`, `apps/web/src/app/layout.tsx` | 브랜드 글꼴 파일, `next/font/local` 설정(`--font-jalnan2`, `preload: false`), `<html>`에 변수 클래스 연결.                                                                                                                   |
| `apps/web/public/images/login-logo.png`                                                               | Figma `405:1135` 로고(1024px → 492px 축소).                                                                                                                                                                                  |
| `apps/web/src/providers/WebSnackbarHost.tsx`·`.css.ts` (E)                                            | `/login`일 때만 스낵바를 화면 아래 58px에 둔다(Figma 기준). E 확인 필요.                                                                                                                                                     |

- **글꼴:** Jalnan 2는 `길냥` 워드마크에만 쓴다(본문 금지). OTF 2.7MB 그대로이며 서브셋·woff2 변환 도구가 없어 하지 않았다(후속 최적화 후보). `preload: false`라 첫 화면에서 글꼴이 늦게 바뀔 수 있다. **글꼴 라이선스(웹 임베딩·상업 사용)는 확인하지 않았다 — 사용자 확인 필요.**
- **동작 결정(사용자, 2026-12-22):** 성공 후 항상 홈(`returnTo` 미사용), 이미 로그인한 사용자는 `/login`에서 홈으로 이동(정책 01 §6.2 표 반영), `수호집사 인증 시작하기` 주소는 임시(D 확인), 약관 안내 문구는 Figma 그대로의 임시 문구(법률 검토 전, 초안은 `docs/legal/`).
- **뒤로 가기 `<`(2026-12-22 수정):** 처음에는 `history.length > 1`로 판단했더니 주소를 바로 연 탭에서 누르면 사이트 밖(이전 브라우저 화면)으로 나갔다(사용자 확인). 브라우저 Navigation API의 `navigation.canGoBack`(같은 사이트 기록만 셈)으로 바꿨고, 지원하지 않는 브라우저는 `history.length`로 대신한다. 이 사이트 안에 이전 화면이 없으면 홈으로 간다.
- **로그인 화면 깜빡임 방지(2026-12-22 수정):** 이미 로그인한 사용자에게 로그인 화면이 잠깐 보였다 홈으로 가는 문제(사용자 확인)를 막으려고, `GET /me` 응답을 기다리는 동안과 홈으로 이동하는 동안 화면을 `visibility: hidden`으로 숨긴다. 비로그인 사용자는 `/me`의 401 응답까지(보통 짧음) 빈 화면이 보이며, 서버 응답이 2초 넘게 없으면 숨김을 풀어 로그인을 막지 않는다.
- **버튼·로고 효과(2026-12-22 사용자 요청, Figma에 없는 추가 스타일, 정책 미개정):** 모바일 전용 웹이라 소셜 버튼은 hover 효과 없이 **누르면** 색이 어두워지고(`brightness(0.85)`) 2px 내려간다. `수호집사 인증 시작하기`는 **누른 지점**에서 브랜드 색(`bg.brandSolid`)이 `clip-path` 원으로 번지고 글자가 흰색으로 바뀐다(누른 위치는 `AuthPage.tsx`가 CSS 변수로 전달, 손가락을 떼거나 벗어나면 효과 없이 바로 원래대로). 로고 이미지는 누르면(터치·클릭) 위아래로 두 번 통통 튄다(1초, 두 번째는 낮게). 뒤로 가기 `<` 버튼도 hover 없이 누르면 2px 내려간다(색 변경 없음). 움직임 줄이기 설정이면 움직임(내려감·번짐·튐·커짐)이 없다. 소셜 버튼 hover 확대와 수호집사 버튼 hover 번짐은 사용자 확인 뒤 모바일에서 효과가 약해 누름 방식으로 바꿨다. **미검증:** 누름 방식으로 바꾼 뒤의 모양·움직임(사용자 확인 필요), 흰 글자와 `#FF6600` 배경의 대비(낮을 수 있음).
- **알려진 한계:** `<` 뒤로 가기는 `router.back()`이라, 소셜 취소·실패로 `/login`에 돌아온 뒤 누르면 소셜 페이지 기록으로 갈 수 있다.
- **검증:** web typecheck·lint·Prettier·`next build`(`/login` 정적 생성, 폰트 `Jalnan2-s.*.otf`·`--typography-brand-font` 변수 확인)를 마쳤다. 사용자가 Figma 비교·카카오·네이버 로그인·`?error=` 스낵바·스낵바 위치·Safari 글꼴과 로그인을 확인했다(위 두 가지 수정 전). 수정 뒤 바로 연 탭에서 `<`가 홈으로 가는 것도 사용자가 확인했다. 로그인한 사용자의 홈 이동에서 로그인 화면 깜빡임이 사라지고 빈 화면 뒤 바로 홈으로 가는 것도 사용자가 확인했다. 앱 안에서 온 뒤 `<`가 직전 화면으로 돌아가는 것도 사용자가 확인했다. **미검증:** iPhone 실기기(배포 전이라 소셜 로그인 왕복은 확인할 수 없음, Mac Safari는 확인). web에는 테스트 도구가 없다.

### web 점검 화면 `㊽-1` (2026-12-23)

브랜치 `feat/fe-maintenance-page`. Figma `㊽-1` `620:674`를 구현했다. 이 화면으로 **보내는 일**(503 → `/maintenance`)은 axios 전역 인터셉터 몫이라 아직 연결하지 않았다(주소를 직접 열어서만 볼 수 있다).

| 파일                                                            | 역할                                                                                                                                                                 |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/src/app/(app)/maintenance/page.tsx`                   | `/maintenance` 라우트(title `점검 중`). `MaintenancePage`만 렌더링한다.                                                                                              |
| `features/maintenance/components/MaintenancePage.tsx`·`.css.ts` | 이모지 원 → 제목(고정) → 안내 문구 → 점검 시간 상자. 버튼 없음. Figma 절대 좌표를 flex로 옮겼고 세로는 가운데(Figma top 300에 가깝게).                               |
| `features/maintenance/hooks/useMaintenance.ts`                  | `useGetMaintenance()`(`GET /maintenance`)를 불러 화면에 필요한 값(`isChecking`·`message`·`period`)을 만든다. 점검이 아니면 홈으로 이동한다.                          |
| `features/maintenance/constants.ts`                             | 제목·기본 안내 문구·라벨·홈 주소.                                                                                                                                    |
| `packages/shared/src/utils/maintenance-time.ts`·`.test.ts`      | `formatMaintenancePeriod(startAt, endAt)` — `12월 3일 (목) 02:00 ~ 05:00`. 시작·종료가 둘 다 없으면 `null`. 어드민 `A5` 미리보기가 같은 규칙을 쓰려고 shared에 뒀다. |

- **동작:** `isActive: true`면 화면을 보여 주고, `false`(점검 끝·직접 접속)면 홈으로 보낸다. 응답을 기다리는 동안과 홈으로 이동하는 동안은 화면을 `visibility: hidden`으로 숨겨 점검 중이 아닌 사용자에게 화면이 번쩍이지 않게 했다. 응답을 못 받으면(네트워크 오류) 기본 문구만 보여 준다(시간 상자 없음). 앱을 다시 열면 다시 확인하는 동작은 `QueryProvider`의 `refetchOnWindowFocus`로 처리한다. `retry`는 이 화면에서만 껐다(서버가 응답하지 않을 때 화면이 몇 초 숨겨져 있지 않도록).
- **안내 문구:** 어드민이 비우거나 공백만 보내면 기본 문구(`더 안정적인 서비스를 위해 점검하고 있어요.` / `잠시 후 다시 이용해 주세요.`). 줄바꿈은 그대로 보여 준다(`white-space: pre-line`).
- **Figma에 없는 경우(제가 정함, 미확인):** 점검이 날짜를 넘길 때는 `12월 3일 (목) 22:00 ~ 12월 4일 (금) 02:00`처럼 종료에도 날짜를 붙인다.
- **검증:** shared 테스트 6개(서울·UTC·LA·오클랜드 시간대 모두 통과), shared·web typecheck·lint·Prettier, web `next build`(`/maintenance` 정적 생성)를 마쳤다. **미검증:** 실제 화면과 Figma 비교, 점검 중 상태(DB `maintenance_settings`에 `is_active=true` 행이 있을 때)의 실제 표시·홈 이동, 모바일 Safari. web에는 테스트 도구가 없어 훅·화면 단위 테스트는 없다.

### 어드민 콘텐츠 관리 `A6` 서버 (2026-12-29)

`admin/contents/`(C)에 목록·상세·숨김·해제 4개를 구현하고 `ADMIN_API_MODULES`에 등록했다. 숨김 칸은 B `CatsService.setHidden`·C `SpotService.setHidden`으로 바꾸고, 밥자리를 숨기면 D `closeActiveBySpot(..., 'ADMIN_ACTION')`를 같은 트랜잭션에서 부른다. 작성자 알림은 커밋 뒤에 보낸다.

**정한 규칙 (정책 미개정):**

- 상태는 `VISIBLE`·`HIDDEN`·`SUSPENDED_HIDDEN`·`DELETED`(밥자리만)이고, 겹치면 삭제됨 → 정지로 숨김 → 숨김 순서다. 냥이 목록에서 삭제한 카드는 뺀다.
- 목록 쿼리: `status`·`q`(이름·별칭, 작성자 닉네임, 동네 / 40자)·`userId`(`A3`의 `콘텐츠에서 보기`)·`page`(20건, 최근 등록순). `status`·`q`는 Figma에서 `[제안·확인 전]`이다.
- 작성자가 삭제한 콘텐츠의 숨김·해제는 409 `CONTENT_DELETED`(`이미 삭제된 콘텐츠예요.`, code는 C가 정함). 상세는 냥이·밥자리 모두 삭제한 것도 `DELETED`로 돌려준다.
- 작성자 정지 중이거나 이미 원하는 상태면 409 `STATE_CHANGED`(알림이 두 번 가지 않게 대상 행을 잠그고 확인).

**확인:** server 단위·HTTP 시험(`contents.integration.test.ts`, 가짜 DB)과 전체 테스트, shared 테스트, 전체 typecheck·lint, `openapi`·`generate`(어드민 경로 18개, 사용자 생성물 변화 없음).

**DB 확인(2026-12-29):** 공용 개발 DB(SSM 터널)에서 `RUN_DB_ITEST=1 pnpm exec vitest run test/c-admin-contents.itest.test.ts`가 통과했다(롤백 방식). 냥이·밥자리의 상태 필터·검색·상세·행 잠금과 밥자리 `setHidden`을 확인했다. 냥이 숨김 값은 시험에서 직접 넣었고 진행 중 SOS가 있는 밥자리는 넣지 않았다.

**미검증:** 동시 처리. 화면 연결과 실제 HTTP 호출, SOS가 있는 밥자리는 아래 `A6` 화면과 `SOS가 있는 밥자리 확인` 항목에서 확인했다.

### 회원 탈퇴 `DELETE /users/me` + Cron ③ (2026-12-29)

A 담당 사용자 요청, Claude 작성·테스트, 브랜치 `feat/withdrawal`. 정책 01 §6.7·§10, 06 #4를 따른다.

| 파일                                  | 역할                                                                                                                                                                                          |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `withdrawal/withdrawal.module.ts`     | 탈퇴 전용 module. B·C·D·E의 module이 내보낸 서비스를 가져다 쓰고, 다른 module은 이 module을 import하지 않는다(순환 방지, 정책 00 §6.5). `app.module.ts`의 `USER_API_MODULES` A 목록 끝에 등록 |
| `withdrawal/withdrawal.controller.ts` | `DELETE /users/me`(가드 M·A·S), 성공하면 **204 본문 없음 + 쿠키 2개 삭제**(삭제는 서비스가 끝난 뒤에만)                                                                                       |
| `withdrawal/withdrawal.service.ts`    | 한 트랜잭션에서 정책 순서대로 처리, 커밋 뒤 프로필 사진 삭제 등록(`afterCommit`)                                                                                                              |
| `withdrawal/withdrawal.repository.ts` | A 소유 테이블만 변경: users 잠금·익명화, 차단 해시 upsert, 알림·웹 푸시 구독 삭제                                                                                                             |
| `uploads/s3-storage.service.ts`       | **B 파일에 함수 하나 추가**: `deleteByPrefix(visibility, prefix)`(목록 조회 → `deleteObjects`, `/`로 끝나는 접두사만 허용)                                                                    |
| `users/users.scheduler.ts`            | Cron ③: 매일 03:00 KST에 만료된 `withdrawn_rejoin_blocks` 삭제(스텁 구현), `users.repository.ts`에 `removeExpiredRejoinBlocks`                                                                |

처리 순서(트랜잭션 안): 내 행 잠금(`FOR NO KEY UPDATE`)과 상태 확인 → **users 익명화** → 재가입 차단 해시 → B `CareService.removeAllByUser` → C `SpotService.softDeleteAllByAuthor`(C가 2026-12-28 구현, AGENTS.md의 "스텁" 표기는 지난 기록) → D `SosService.reopenByAcceptor` → E `NoticeService.removeReadsByUser` → C `NeighborhoodService.removeAllByUser` → D `GuardianApplicationService.removeAllByUser` → **알림·웹 푸시 구독 삭제(마지막)**. 익명화를 먼저, 알림 삭제를 마지막에 하는 이유는 `NotificationsRepository.create`가 받는 사람 행을 `FOR SHARE`로 잠그고 `WITHDRAWN`이면 저장하지 않는 보호(2026-12-22)가 이 순서에서만 성립하기 때문이다.

- **재가입 차단 해시:** `SHA-256(provider:socialId + WITHDRAWAL_HASH_SALT)`(로그인 쪽 `createRejoinBlockHash`와 같은 함수), 만료는 14일 뒤(`PERIOD_DAYS.rejoinBlockAfterWithdrawal`). 같은 해시가 이미 있으면(Cron ③이 아직 안 지운 경우) 오류 없이 만료일만 새로 잡는다(upsert). 소셜 정보가 비어 있으면 차단 기록을 만들지 않는다.
- **프로필 사진:** 커밋 뒤에 지금 쓰던 사진 1개를 먼저 지우고, `private/profile/{내 id}/` 폴더도 한 번 더 정리한다(올리고 저장하지 않은 남은 파일용). 폴더 정리는 서버 역할에 **`s3:ListBucket` 권한**이 있어야 하며(E 확인 필요), 없으면 정리만 실패하고 **탈퇴는 성공**하고 로그만 남긴다. 롤백·커밋 실패면 S3를 건드리지 않는다.
- **오류:** 가드를 지난 뒤 이미 탈퇴했으면 409 `ALREADY_WITHDRAWN`, 그새 정지됐으면 403 `USER_SUSPENDED`, 사용자 행이 없으면 404. 정지 사용자는 정책대로(가드 S) 탈퇴할 수 없다.
- **사용자 결정(2026-12-29, 정책 미개정):** 성공 응답은 204 본문 없음 + 쿠키 삭제(정책에 응답 형태가 없어 로그아웃과 같게), 프로필 사진은 "현재 사진 + 폴더 정리"(폴더 정리 실패는 탈퇴를 막지 않음), 차단 해시 upsert.
- **검증:** HTTP 시험 18개(가짜 DB·S3·다른 담당 함수: 가드 401·403, 호출 순서, 같은 tx·내 id, 해시·14일, 쿠키 삭제, 롤백·커밋 실패 시 S3·쿠키 그대로, 폴더 정리 실패해도 204, 이미 탈퇴·익명화 0행·정지 경합·없는 사용자), Cron ③ 시험 3개(등록 `0 3 * * *`·`Asia/Seoul`·오류를 삼킴), S3 `deleteByPrefix` 시험 8개(여러 쪽 목록·실패한 키·위험한 접두사 거절), 변이 시험 5종(알림 삭제 앞당김·S3 커밋 전 삭제·익명화 순서·쿠키 삭제 누락·salt 누락)이 모두 실패로 잡힘, **로컬 임시 PostgreSQL에서 실제 DB 시험 6개**(`test/a-withdrawal.itest.test.ts`, 익명화·해시 14일·알림 푸시 삭제는 그 사람 것만·동시 탈퇴 한 번만 성공·탈퇴와 겹친 알림 12개 저장 뒤에도 0개·롤백 시 그대로·upsert·Cron ③, 5번 반복해 모두 통과, 잠금을 빼고 익명화를 마지막으로 옮기는 변이는 6번 모두 실패), server 전체 1225개·typecheck·lint·Prettier, `openapi`·`generate`(`useDeleteUsersMe`, 기존 경로 내용 변화 없음)를 확인했다. 실행 방법은 `RUN_A_DB_ITEST=1 ITEST_DATABASE_URL=<로컬 _itest URL> ./node_modules/.bin/vitest run test/a-withdrawal.itest.test.ts`이며 이번에는 `withdrawal_itest`라는 임시 DB를 만들어 마이그레이션 후 실행하고 지웠다.
- **미검증:** B·C·D·E의 **진짜 함수를 함께 부른 전체 흐름**(시험에서는 가짜), 공용 개발 DB(SSM 터널)·실제 S3 삭제, 서버 IAM 역할의 `s3:ListBucket` 권한, 탈퇴 화면(`MY12·13`)과 A3 탈퇴 상세 표시.

### 어드민 콘텐츠 관리 `A6` 화면 (2026-12-29)

브랜치 `feat/fe-admin-contents`. `apps/admin/src/features/contents`(C)에 Figma `A6`~`A6-7`(`654:688`·`654:849`·`655:688`·`655:801`·`655:882`·`655:972`·`666:728`·`773:1088`)을 구현했다. 서버와 `packages`는 바꾸지 않았고 새 색과 새 의존성이 없다.

- **주소:** 목록은 `?status=&q=&userId=&page=`를 유지하고, 상세도 같은 조건을 달아 이동 경로 링크로 같은 목록에 돌아온다.
- **작성자 필터(2026-12-29 사용자 결정, Figma에 없음):** `userId`가 있으면 `{닉네임} 님의 냥이 카드(밥자리)만 보는 중 · 해제`를 보여 준다. 닉네임은 `GET /users/:userId`로 가져오며 탈퇴 계정은 `탈퇴한 사용자의`, 조회 실패는 `특정 사용자의`다.
- **Figma와 다르게 한 점·C가 정한 문구(정책 미개정):** `A6-4` 배경의 `상세 위치 보기` 잠금은 옛 안이라 `A6-3`대로 주소를 바로 보여 준다. 냥이 숨기기 모달(`이 냥이 카드를 숨길까요?`), 삭제됨 안내, 숨김·정지 상태의 밥자리 상세, `수락됨` SOS 칩, 숨김·풀기 성공·실패 스낵바는 시안에 없어 정했다. 카드 미리보기는 공용 `CatCard`를 0.8배로 줄였다.
- **확인:** admin typecheck·lint·`next build`, 로컬 서버와 공용 개발 DB(SSM 터널)에 `login-as`로 들어가 브라우저(1440×900)에서 냥이·밥자리 목록, 검색, 작성자 필터, 냥이 상세, 삭제됨·숨김 밥자리 상세(지도 표시), 숨기기 모달 열고 닫기를 확인했다.
- **숨기기·숨김 풀기 확인(2026-12-29, 공용 개발 DB):** 냥이 1장과 밥자리 1곳을 숨기면 어드민에 `숨김`, 작성자에게 회색 배너, 남에게 404, 지도에서 빠짐(밥자리는 작성자에게만 남음), 작성자 알림 1건을 확인하고 `노출`로 되돌렸다. 알림은 API 응답으로 확인했고, 이미 숨긴 것을 다시 숨기면 거절되는 것은 냥이만 확인했다.
- **미검증:** 정지로 숨김 상세, 좁은 화면, Safari. admin 화면 단위 테스트는 추가하지 않았다.

### web MY 홈 `MY1`~`MY4` · 로그아웃 `MY12` · 탈퇴 확인 `MY13` (2026-12-29)

A 담당 사용자 요청으로 Claude가 작성했다(브랜치 `feat/fe-my-home`). 서버 API는 모두 있어서 새 API 없이 화면만 만든다.

| 파일                                          | 역할                                                                                    |
| --------------------------------------------- | --------------------------------------------------------------------------------------- |
| `features/users/constants.ts`                 | 이동 주소, 승급 콜아웃 3종 문구, 로그아웃·탈퇴 모달 문구, 시안에 없는 실패 문구(제안값) |
| `features/users/my-home.ts`                   | 표시 규칙(순수 함수): `pickCallout`(역할·최근 신청 상태 → 콜아웃), `providerLine`       |
| `features/users/hooks/useUsers.ts`            | `useMyHome`: `GET /me`, `GET /notifications/unread-count`, 로그아웃·탈퇴 요청           |
| `features/users/components/MyHomeView.tsx`    | 화면 모양(API 없이 받은 값만 그림). 실제 화면과 미리보기가 함께 씀                      |
| `features/users/components/AccountModals.tsx` | `MY12`·`MY13` 확인 모달(공통 `Modal`에 문구·버튼 색만 정함)                             |
| `features/users/components/UsersPage.tsx`     | API 연결 + 화면 + 모달 조합                                                             |
| `features/users/components/UsersPage.css.ts`  | 스타일(Figma 값, 새 색 없음)                                                            |
| `app/(app)/(tabs)/me/page.tsx`                | 라우트 연결                                                                             |
| `app/ui-preview/my-home/*`                    | 개발 전용 미리보기(`/ui-preview/my-home`, development에서만)                            |

- **콜아웃 규칙(정책 01 §6.4):** 수호집사는 없음. 집사는 최근 신청이 `PENDING`이면 `MY2`(노랑, 이동 `/guardian/apply`), `REJECTED`면 `MY3`(회색, `/care-logs`), 그 밖에는 `MY1`(초록, `/care-logs`). `/guardian/apply`는 D의 `PromotionBFlow`가 `GET /guardian/applications/me`로 심사 중인 신청을 찾으면 서약 단계를 건너뛰고 접수 완료 화면을 보여 준다(코드로 확인, 브라우저 미확인).
- **로딩·오류:** 프로필·콜아웃 자리만 스켈레톤 또는 `내 정보를 불러오지 못했어요` + `다시 시도`. 고정 메뉴는 항상 보인다. 이미 받은 값이 있으면 다시 불러오다 실패해도 그대로 보여 준다.
- **로그아웃·탈퇴 성공 처리:** 순서가 중요하다. ① `enabled: false`로 `GET /me`·`unread-count`를 더 부르지 않게 하고 ② `queryClient.clear()` ③ 홈으로 `replace`. 캐시를 비우자마자 이 화면이 다시 그려지면 `GET /me`가 401로 실패해 `ApiErrorHandlerBridge`가 로그인 안내와 `/login` 이동을 잘못 띄울 수 있어서다. 요청이 실패하면 오류를 그대로 던지고 공통 `Modal`이 `onError`로 알리며, 모달은 열린 채 남는다(다시 누를 수 있음).
- **시안과 다른 점(사용자 확인 필요, 정책 미개정):** ① 노랑 콜아웃은 시안(`#FFF6E0`·`#6F5210`) 대신 `bg.warningWeak`·`fg.warningContrast`(새 색 추가 금지, 정책 00 §4.1), ② 메뉴 줄 높이 59px로 통일(시안의 `활동 동네`→`초대 코드`만 56px), ③ 탈퇴 모달 본문은 문단 4개(공통 `Modal`의 `description`은 줄바꿈이 안 되어서)이고 제목과의 간격 8px을 맞추려고 위로 8px 당김, ④ 벨 터치 영역 40px(아이콘은 24px, 시안 위치), ⑤ 소셜 제공사를 모르면 `로그인 중` 줄을 숨김(`dev` 시드 계정은 `개발용 계정으로 로그인 중`), ⑥ 실패 스낵바 문구 2개는 제안값.
- **검증:** web typecheck·lint·Prettier 통과. 사용자가 실행 중인 개발 서버에서 `/ui-preview/my-home`(문구 10개 렌더링)·`/me`가 HTTP 200임을 확인했다(`next build`는 같은 폴더에서 개발 서버가 돌고 있어 실행하지 않음).
- **미검증:** 브라우저에서 시안 비교(간격·색), 실제 로그인 상태의 집사·수호집사 화면과 심사 중·반려 화면(시드에 신청 기록이 없어 미리보기로 대체), 로그아웃·탈퇴의 실제 동작, 모바일 Safari, production build. 벨(`/notifications`)과 프로필 줄(`/me/profile`)이 가는 화면은 아직 없다(`MY9`·`MY5` 다음 작업).

### web 프로필 수정 `MY5`~`MY6` (2026-12-29)

A 담당 사용자 요청으로 Claude가 작성했다(브랜치 `feat/fe-profile-edit`). 서버 API(`GET /me`·`PATCH /me/profile`)는 이미 있어 화면만 만든다. 하단 탭바 없는 화면이다(`app/(app)/me/profile`, 탭 그룹 밖).

| 파일                                                | 역할                                                                                                                   |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `features/users/profile-edit.ts`                    | 순수 판단 함수: `checkNickname`(2자 이상·허용 문자), `toPhotoChange`, `buildProfilePatch`(바뀐 것만), `canSaveProfile` |
| `features/users/hooks/useProfileEdit.ts`            | `GET /me` + `PATCH /me/profile`. 성공하면 응답을 `GET /me` 캐시에 넣고 나머지 캐시는 오래됨 표시 후 이전 화면으로 이동 |
| `features/users/components/ProfileEditForm.tsx`     | 폼 화면(API를 모름). B `ProfilePhotoUploader` + E `useCharLimit` + 공통 `Button`                                       |
| `features/users/components/ProfileEditPage.tsx`     | 머리말 + 폼, 불러오는 중(스켈레톤)·오류(`ErrorState`)                                                                  |
| `features/users/components/ProfileEditPage.css.ts`  | 스타일(Figma 절대 위치를 간격으로 옮김, 새 색 없음)                                                                    |
| `features/users/constants.ts`                       | `PROFILE_EDIT` 문구(시안 그대로), `MY_HREF.me` 추가                                                                    |
| `app/(app)/me/profile/page.tsx`                     | 라우트 연결(스텁 교체)                                                                                                 |
| `components/PhotoUploader/ProfilePhotoUploader.tsx` | **B 파일 수정**: `initialPhoto`의 `key`를 선택값으로 받고 없으면 서명 주소를 키 이름표로 씀(아래)                      |

- **저장 버튼 활성 조건(사용자 결정):** 처음 값과 비교해서 바뀌었을 때만 켠다. 닉네임은 열 때의 값과 문자열이 다르면, 사진은 새로 올렸거나 있던 사진을 지웠으면 바뀐 것이다. **처음부터 기본 이미지였는데 사진을 올렸다가 다시 `기본 이미지로 바꾸기`로 돌린 경우는 바뀌지 않은 것**(`toPhotoChange`)으로 본다. 닉네임이 2자 미만이거나 허용 문자가 아니면, 사진 업로드 중이면, 저장 중이면 꺼 둔다.
- **요청 본문:** 바뀐 필드만 보낸다(`buildProfilePatch`). 사진을 건드리지 않으면 `profileImageKey`를 아예 보내지 않고(서버가 그대로 둠), 기본 이미지로 바꾸면 `null`을 보낸다.
- **B 파일 수정(사용자 승인, B에게 알려야 함):** `GET /me`는 S3 키 없이 서명 주소만 주는데 업로더는 `{ key, url }`을 받는다. 키를 빈 문자열로 넘기면 업로더가 "완료된 키 목록 문자열이 바뀔 때만" `onChange`를 불러서 `기본 이미지로 바꾸기`(빈 목록 → `''`)가 처음 값(`''`)과 같아 삭제가 전달되지 않는다. 그래서 `ProfilePhotoUploader.tsx`에서 `key`가 없으면 `url`을 이름표로 쓴다(처음 값은 `onChange`로 나가지 않으므로 서버로 새지 않고, 새도 서버가 `private/profile/{내 id}/` 모양이 아니면 400). **처음에는 공용 `ExistingPhoto.key`를 선택값으로 바꾸려 했으나 C의 `SpotForm`이 `key`를 `string`으로 읽어 web typecheck가 깨져서 되돌리고, 프로필 업로더 한 파일 안에서만 처리하도록 바꿨다.** 공용 훅·`PhotoUploader`·`SpotForm`은 그대로다.
- **입력 검사(정책 01 §6.4):** 상한 10자는 `useCharLimit`(이모지 1자, 한글 조합 중 안 자름), 카운터는 `N/10`. 허용하지 않는 글자(공백·특수문자·이모지)를 넣으면 입력창과 안내 문구를 빨갛게 하고 저장을 막는다(**시안에 없는 상태라 제 판단, 확인 필요**: 안내 문구는 그대로 두고 색만 `MY6`과 같게 했다). 글자 수가 모자란 것은 입력 중이라 빨갛게 하지 않고 저장만 막는다.
- **저장 결과:** 성공 → 이전 화면으로 이동(기록이 없으면 `/me`). 400 `NICKNAME_UNAVAILABLE`(중복·금칙어) → `MY6`(입력창 빨강 + `이미 사용 중이거나 쓸 수 없는 닉네임이에요.`, 다시 입력하면 원래대로). 그 밖의 실패(네트워크 오류 등) → `MY5-3`(입력 유지 + 스낵바 `저장하지 못했어요. 다시 시도해 주세요.`). 문구는 모두 시안 그대로다. 저장 중에는 입력·사진·버튼을 막고, 성공하면 화면을 떠날 때까지 버튼을 다시 켜지 않는다.
- **캐시 갱신(정책 "새 값이 모든 곳에 바로 반영"):** 응답이 `GET /me`와 같은 모양이라 `setQueryData`로 MY 홈을 바로 새 값으로 바꾸고, 다른 모든 쿼리(카드 `Found by` 등)는 `invalidateQueries`로 오래됨 표시해 다음에 열 때 다시 불러온다.
- **폼 처음 값 고정:** 창 포커스 등으로 `GET /me`가 다시 불러와져도 입력 중인 값이 덮이지 않도록 열 때의 값으로 고정한다. 사진 업로더가 처음 값만 읽으므로 내 정보를 불러온 뒤에 폼을 그린다(불러오는 중 스켈레톤, 실패 시 `다시 시도`).
- **시안과 다른 점·제 판단(확인 필요, 정책 미개정):** 허용하지 않는 글자의 빨간 표시(위), 저장 후 이동을 `router.back()`(기록이 없으면 `/me`)로 해 MY 홈 기록이 겹치지 않게 함, 저장하지 않고 나갈 때의 확인 창은 정책·시안에 없어 만들지 않음.
- **닉네임 오류 흔들림(사용자 요청):** 어드민 로그인(`AdminLoginPage.css.ts`)의 `shake`와 같은 값(0.28초, 좌우 8·7·5·4·2·1px)을 닉네임 입력칸에 쓴다. 입력창과 `N/10` 카운터가 함께 움직이도록 둘을 감싼 칸(`inputWrap`)에 주며, 빨간 표시가 켜지는 순간마다 한 번 흔들리고 움직임 줄이기 설정이면 끈다. 같은 닉네임으로 다시 저장해 또 거절돼도 흔들리도록 저장을 시작할 때 오류 표시를 껐다가 결과로 다시 켠다. 허용하지 않는 글자를 넣었을 때의 빨간 표시도 같은 상태라 함께 흔들린다(시안에 없는 동작이라 제 판단).
- **검증:** web typecheck·lint·Prettier 통과(흔들림 추가 뒤 다시 확인). 순수 판단 함수 임시 Vitest 24개(허용 문자·글자 수, 사진을 올렸다가 되돌린 경우, 바뀐 필드만 담기, 저장 버튼 조건)를 통과했고 시험 파일은 web에 테스트 도구가 없어 커밋하지 않았다. 사용자가 브라우저(개발 서버)에서 확인했다(2026-12-29): 화면 스타일과 닉네임 오류 흔들림이 적용됨, 금칙어 닉네임이 막힘(`MY6`), 사진 시트에 `기본 이미지로 바꾸기`가 있음, 사진을 바꿔 저장하면 MY 홈으로 이동하고 MY 홈의 프로필 사진·닉네임이 새 값으로 바뀜. 이어서 네트워크 단절 때의 `MY5-3` 스낵바, 있던 사진을 기본 이미지로 바꿔 저장(`null` 전달), 사진을 올렸다 되돌릴 때 저장 버튼 상태, 다른 화면의 새 닉네임 반영도 확인했다.
- **미검증:** 시안과의 간격·색 눈 비교, 모바일 Safari, production build(배포 뒤 확인 예정, 개발 서버가 같은 폴더에서 실행 중이라 돌리지 않음). 저장하지 않은 업로드가 S3에 남는 문제는 기존 팀 논의 항목 그대로다.

### web 알림함 `MY9`·`MY9-2`·`MY10` + 탭바 알림 점 (2026-12-29)

| 항목      | 내용                                                                                                                                                                               |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 화면      | `features/notifications`: `NotificationsPage`(머리말·탭) → 활동 탭 `ActivityNotificationList`(스켈레톤·오류·빈 화면·무한 스크롤) / 공지 탭 E의 `NoticeList`                        |
| 탭 주소   | 활동 `/notifications`, 공지 `/notifications?tab=notice`(`router.replace`). 공지 상세에서 뒤로 오면 공지 탭 유지                                                                    |
| 읽음      | 항목을 눌렀을 때만. 화면 캐시(목록·`unread-count`)를 먼저 바꾸고 `PATCH /notifications/:id/read`는 뒤에서 보낸다(낙관적 처리). 끝나면 `unread-count`를 다시 불러온다               |
| SOS 알림  | 이동 전 `GET /feeding-sos/:id`로 확인. 정책 01 §6.5 표대로 마감·만료면 이동하지 않고 스낵바 `이미 마감된 요청이에요.`, 조회 실패·삭제·운영자 조치 마감은 이동                      |
| 탭바 점   | `TabBarNavigation`(E 파일)이 `useHasUnreadNotification(enabled)`로 `GET /me` 성공 뒤 `unread-count`의 `totalCount > 0`을 `TabBar`에 전달                                           |
| 서버 변경 | `countUnreadNotices`: 사용자 가입 시각 이후 공지만 센다(사용자 결정, 정책 01 §6.5 제안 확정·정책 미개정). DTO `targetId`·`nextCursor`에 `type: Number` 추가 → `openapi`·`generate` |
| 제 판단   | 7일 넘은 알림 시간 `YYYY.MM.DD`, 아이콘 원 색은 기존 `bg.*Weak` 토큰, 제목 앞 이모지 분리                                                                                          |
| E 전달    | `TabBarNavigation.tsx` 수정, 공지 `isRead` 기준 맞춤 요청, 공지 푸시 처리(`/notices/:id`, 아이콘 `/icons/icon-192.png`)는 알림 설정 `MY11` 작업 때 반영                            |
| 확인      | 서버 시험 42개·변이 시험, 순수 함수 임시 Vitest 17개(4개 시간대)                                                                                                                   |
| 미검증    | web typecheck·lint, 브라우저, 실제 DB SQL, 신규 가입자 점, 모바일 Safari                                                                                                           |

### 웹 푸시 서버 API `POST`·`DELETE /me/push-subscriptions`·`PATCH /me/push-setting` + 로그아웃 구독 삭제 (2026-12-30)

| 파일                                                                                       | 역할                                                                                                             |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `web-push/dto/*.dto.ts`                                                                    | 요청 body 3개(`PostMePushRequest`·`DeleteMePushRequest`·`PatchMePushRequest`). `endpoint`는 `https`만, 길이 2048 |
| `web-push/web-push.repository.ts`                                                          | 구독 UPSERT(`endpoint` 겹침 기준), 구독 1개 삭제(`userId`+`endpoint`), `users.push_enabled` 변경                 |
| `web-push/web-push.service.ts`                                                             | 구독 저장+켜기를 한 트랜잭션으로, 삭제는 0행도 성공, 켜기·끄기는 0행이면 404                                     |
| `web-push/web-push.controller.ts`·`web-push.module.ts`                                     | 주소·가드·204. `WebPushService`를 export                                                                         |
| `auth/dto/post-auth-logout.dto.ts`·`auth.controller.ts`·`auth.service.ts`·`auth.module.ts` | 로그아웃이 선택 `{ endpoint? }`를 받아 이 브라우저 구독을 지움. `AuthModule`이 `WebPushModule`을 import          |
| `config/env.validation.ts`·`.env.example`                                                  | `VAPID_PUBLIC_KEY`·`VAPID_PRIVATE_KEY`·`VAPID_SUBJECT` 필수                                                      |

| 구분          | 내용                                                                                                                                                                                                                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 응답          | 세 API 모두 204 본문 없음(사용자 결정, 정책 미개정)                                                                                                                                                                                                                                                          |
| 가드          | POST·PATCH `M, A, S`, DELETE `M, A`(정지 사용자도 삭제 가능), 정책 06 #10~12                                                                                                                                                                                                                                 |
| 구독 저장     | `endpoint` UPSERT. 겹치면 `userId`·`p256dh`·`auth`만 덮어씀(한 브라우저에서 계정을 바꿔 구독하면 마지막 사람에게만 감, 정책 01 §6.6). `push_enabled=TRUE`를 같은 트랜잭션에서 켠다                                                                                                                           |
| 끄기          | `PATCH`는 `push_enabled`만 바꾸고 구독 행은 유지(끄면 푸시만 멈추고 알림함은 계속 쌓임). 이 브라우저 구독까지 지울지는 프론트가 `DELETE`를 따로 부름                                                                                                                                                         |
| 로그아웃      | 선택 `{ endpoint? }`. 있으면 `userId`+`endpoint`로 구독 1개 삭제(다른 기기 구독은 유지), 쿠키 2개는 항상 삭제. 구독 삭제 실패는 로그만 남기고 204(사용자 결정, 정책 미개정). 남은 구독은 발송 때 410이면 지워짐                                                                                              |
| VAPID 키      | 개발용 1쌍을 팀이 같이 쓰고(구독이 키에 묶임) 한 번 만들면 바꾸지 않음. `pnpm exec web-push generate-vapid-keys`(apps/server). 비밀키는 커밋·공유 문서에 쓰지 않음. **운영용은 다른 1쌍을 만들어 `main` 병합 전에 E가 SSM에 등록**                                                                           |
| 프론트 공개키 | 구독 때 공개키가 필요한데 전달 API가 정책에 없음 → `NEXT_PUBLIC_VAPID_PUBLIC_KEY`(GitHub Variable, 바꾸면 이미지 재빌드)로 주는 안을 MY11 작업 때 확정(제 제안, 정책 미개정)                                                                                                                                 |
| 생성물        | `packages/api`에 `usePostMePushSubscriptions`·`useDeleteMePushSubscriptions`·`usePatchMePushSetting` 추가, 재생성 결과 동일. 로그아웃 훅 변수가 `{ data? }`가 되어 web 호출 2곳을 `{}`로 수정                                                                                                                |
| 시험          | 웹 푸시 76개(DTO 29·repository 9·service 11·HTTP 27), 로그아웃+구독 삭제 HTTP 11개, auth 포함 353개. 변이 시험 7종(가드 추가·제거, `enabled` 고정, 실패 재던지기, `userId` 고정, `endpoint` 없이 삭제 호출 등)이 시험 실패로 잡힘. 기존 `auth.integration.test.ts`에 전역 검증 파이프(`main.ts`와 같게)를 켬 |
| 미검증        | 실제 DB의 UPSERT·행 삭제·롤백(시험은 DB 가짜), 브라우저의 실제 구독·권한 흐름, 운영 SSM의 VAPID 값                                                                                                                                                                                                           |
| 미구현        | 푸시 발송(`notify`·`sendNoticePush`·410 구독 정리·E의 `notice-push.sender.ts` 연결), `sw.js`, `MY11` 화면, 로그아웃 때 프론트의 `endpoint` 전달                                                                                                                                                              |

### 웹 푸시 알림 설정 `MY11` + `sw.js` + `GET /me`의 `pushEnabled` (2026-12-30)

A 담당 사용자 요청, Claude 작성·시험. 서버는 브랜치 `feat/me-push-enabled`(PR #232), web은 `feat/fe-notification-setting`이다. 위 "웹 푸시 서버 API" 절의 미구현 항목(`sw.js`·`MY11`·로그아웃 `endpoint` 전달)을 이 작업으로 구현했다.

| 파일                                                                          | 역할                                                                                                                                         |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `users/dto/get-me.dto.ts`·`users.service.ts`                                  | `GET /me`·`PATCH /me/profile` 응답에 `pushEnabled`(`users.push_enabled`) 추가. 정책 01 §8.3에 없는 필드(사용자 결정, 정책 미개정)            |
| `apps/web/public/sw.js`                                                       | 서비스 워커. `push`에서 알림 표시, `notificationclick`에서 열린 탭 이동 또는 새 탭. 같은 사이트 경로만 허용(아니면 홈)                       |
| `apps/web/src/lib/web-push.ts`                                                | 브라우저 기능 모음: 지원·iOS 홈 화면 확인, VAPID 키 변환, `/sw.js` 등록, 구독 만들기·읽기, 구독 → 서버 body 변환, 로그아웃용 현재 `endpoint` |
| `features/web-push/hooks/useWebPush.ts`                                       | `GET /me`+브라우저 상태로 스위치 값을 정하고, 켜기(권한 → 구독 → `POST`)·끄기(`PATCH`)를 처리. 탭이 다시 보이면 브라우저 상태를 다시 읽음    |
| `features/web-push/components/WebPushPage.tsx`·`.css.ts`·`constants.ts`       | 머리말·스위치·안내·거부 안내 시트(E `BottomSheet`)·불러오는 중·오류. 문구는 Figma `MY11` 그대로, 시안에 없는 문구는 제안값                   |
| `app/(app)/me/notification-settings/page.tsx`                                 | 라우팅. MY 홈 메뉴는 이미 이 주소로 연결돼 있음                                                                                              |
| `features/users/hooks/useUsers.ts`·`features/suspended/hooks/useSuspended.ts` | 로그아웃 때 이 브라우저의 구독 `endpoint`를 함께 전달(없거나 읽지 못하면 `{}`로 로그아웃만)                                                  |

| 구분             | 내용                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 스위치 값        | 서버 `pushEnabled` **그리고** 이 브라우저의 권한(허용)·구독이 모두 있을 때만 켜짐(사용자 결정 A안). 다른 기기에서 껐거나 브라우저 설정에서 권한을 꺼도 화면이 실제와 같음                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 켜기             | 지원 안 함 → 스낵바 / `denied` → 안내 시트 / `default` → 브라우저 팝업(거부면 시트, 닫기만 하면 무시) / 허용 → `/sw.js` 등록·`subscribe`·`POST`. 이미 구독이 있으면 재사용                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 끄기             | `PATCH { enabled: false }`만 호출(구독은 유지, 다시 켜면 바로 사용)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 푸시 내용 계약   | `{ title, body?, url?, tag? }`. 서버 발송 PR이 지킴. url은 이 사이트 경로(공지 `/notices/:id`), 다른 사이트 주소는 홈. title이 없으면 `길냥`                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 환경변수         | `NEXT_PUBLIC_VAPID_PUBLIC_KEY`(서버 `VAPID_PUBLIC_KEY`와 같은 값). 로컬은 `apps/web/.env.local`. **배포 전 E가 GitHub Variable·`cd.yml` `--build-arg`·`apps/web/Dockerfile` ARG/ENV 연결**(카카오 지도 키와 같은 방식, 바꾸면 이미지 재빌드)                                                                                                                                                                                                                                                                                                                                                  |
| 시안에 없는 문구 | 거부 안내 시트(제목 `알림 권한이 꺼져 있어요` 등, 위치 권한 시트 `㊿`와 같은 구조), iOS 홈 화면 추가 안내, 켜기·끄기 실패 스낵바. 정책 미개정                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 확인한 것        | server 전체 1418개(users 66개에 `pushEnabled` 시험 추가, 변이 시험으로 고정값이면 실패 확인), web·api·admin typecheck, web lint, Prettier, `openapi`·`generate` 재생성, 순수 함수 시험, `sw.js` 가짜 환경 시험 8경우(변이 시험 포함). **2026-12-30 사용자가 맥 Chrome으로 확인:** 켜기(권한 팝업 → `/sw.js` 활성화 → 구독 → `POST` 저장 → 스위치 반영), 새로고침 뒤 켜진 상태 유지(`GET /me`의 `pushEnabled` 포함), 끄기 `PATCH` 204, 브라우저에서 알림 차단 시 거부 안내 시트, 개발자도구 `Push` 버튼의 시스템 알림 표시와 알림 클릭 시 앱 내부 경로 이동, 로그아웃 때 구독 행 삭제(DBeaver) |
| 미검증           | 시안 눈 비교, iOS·모바일 Safari·윈도우 알림 표시, production build, 서버가 실제로 보낸 푸시의 수신, `push_enabled=false`일 때 발송 제외(발송 기능이 아직 없어 시험 불가)                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 미구현           | 푸시 발송(`notify`·`sendNoticePush`·410 구독 정리·E `notice-push.sender.ts` 연결)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

### SOS가 있는 밥자리 확인 · 거리 계산 테스트 (2026-12-30, C)

**SOS 확인:** 코드는 바꾸지 않았다. 로컬 서버·웹·어드민과 공용 개발 DB(SSM 터널)에서 시험 계정 2개(작성자·수락자)와 시험 밥자리 2곳을 만들어 확인했고, 고칠 문제는 찾지 못했다.

- **확인:** 상세의 SOS 없음·열림·수락·완료 상태 버튼, 완료와 완료 취소, 열린 상태의 위치 잠금(화면과 400 `SPOT_LOCATION_LOCKED`), 근처 수호집사의 `SOS_CREATED` 알림, `nearby`의 `hasOpenSos`(열림이면 `true`, 수락하면 `false`), 수락된 SOS가 있는 밥자리의 숨김(`ADMIN_ACTION`, `㊱-1`)·숨김 풀기와 삭제(`SPOT_DELETED`, `㊱`, `㉞`), 각 알림.
- **미검증:** `NEIGHBOR_OTHER` 화면, 수락자 없이 열린 SOS의 숨김·삭제, 삭제 스낵바, 시안 눈 비교, 모바일 Safari.
- **공용 DB에 남긴 것:** 시험 밥자리 2곳은 삭제 처리했다. 마감된 SOS 2건, 시험 계정의 알림, 시험 사진 2장은 남아 있다.

**거리 계산 테스트:** `packages/map`에 `vitest 5.1.2`·`vite 8.4.2`를 설치하고 `test` script를 추가했다(`packages/shared`와 같은 버전). `LocationPicker/distance.test.ts` 10개가 통과한다. 서버(PostGIS) 거리 계산과의 경계 차이는 다루지 않는다.

### 홈 지도 로딩·오류 처리 (2026-12-30, C)

브랜치 `fix/home-map-error-state`. `apps/web/src/features/map`만 바꿨고 서버·새 의존성·새 색은 없다. 다시 검색 실패는 마지막 성공 조건(범위·♡)으로 되돌리고 스낵바를, 첫 조회 실패는 스낵바 모양의 검은 막대에 `다시 시도`를 붙여 보인다(지도를 덜 가리도록 정책 05의 공통 `😿` 오류 화면 대신 씀, 2026-12-30 C 결정, 정책 미개정). 조회 3개에만 `networkMode: 'always'`를 줬다(기본값은 오프라인이면 조회를 멈춰 실패가 뜨지 않음). 내 위치는 `timeout` 10초를 넣고 권한 거부가 아닌 실패를 안내한다.

- **확인:** web typecheck·lint·Prettier, 로컬 브라우저(375px)에서 XHR 실패를 흉내 내 다시 검색 실패(핀·목록·버튼 유지, 스낵바)와 재검색 성공, 첫 조회 중 표시, 첫 조회 실패 막대와 `다시 시도` 성공, 위치 실패 스낵바(`geolocation` 흉내).
- **미검증:** 실제 오프라인, ♡ 필터 실패, 밥자리 조회만 실패, 실제 위치 시간 초과, 모바일 Safari. web에는 테스트 도구가 없어 단위 테스트는 없다.

### 웹 푸시 발송 (2026-12-30)

A 담당 사용자 요청, Claude 작성·시험, 브랜치 `feat/web-push-send`. 위 "웹 푸시 서버 API"·"알림 설정 MY11" 절의 미구현 항목(푸시 발송)을 구현했다.

| 파일                                                    | 역할                                                                                                                                                                             |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `web-push/web-push.sender.ts`                           | `web-push` 라이브러리를 직접 부르는 유일한 곳. 구독 1개에 보내고 `sent`·`gone`(410·404)·`failed`로 알림. 던지지 않음. VAPID는 처음 보낼 때 한 번 설정. TTL 1시간, 제한 시간 10초 |
| `web-push/web-push.repository.ts`                       | 발송용 조회(`findTargetsByUser`, 공지용 `findNoticeTargetsBatch`)와 만료 구독 삭제(`deleteByEndpoint`). 푸시를 끈 사용자는 여기서 빠짐                                           |
| `web-push/web-push.service.ts`                          | `sendToUser`·`sendToAll`. 50개씩 동시에 보내고, 한 건이 실패해도 나머지는 계속. `gone`이면 그 구독 행 삭제                                                                       |
| `web-push/web-push.types.ts`                            | 푸시 내용 계약 `PushPayload` (`public/sw.js`가 읽는 모양)                                                                                                                        |
| `notifications/notification-push-payload.ts`            | 알림 → 푸시 내용 변환 순수 함수. 이동 경로는 웹 `TARGET_HREF`와 같은 값                                                                                                          |
| `notifications/notifications.service.ts`                | `notify`: 저장 성공 때만 푸시, 푸시 오류는 로그만. `sendNoticePush`: 공지 푸시만(알림함 저장 없음)                                                                               |
| `admin/notices/notice-push.sender.ts`(E 파일)·`.module` | `TODO(A 연동)`대로 `sendNoticePush`에 위임, `NotificationsModule` import                                                                                                         |

| 구분           | 내용                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 푸시 내용      | 활동 알림: 알림 제목 · 대상 이름 · 이동 경로(`/feeding-sos/:id`·`/feeding-spots/:id`·`/cats/:id`·`/me`·`/me/invite-codes`) · tag `종류-대상id`. 공지: `📢 새 공지가 올라왔어요` · 공지 제목 · `/notices/:id` · tag `notice-:id`                                                                                                                                                                                                                                   |
| 보내는 대상    | 활동 알림은 받는 사람 1명의 모든 구독(`push_enabled=TRUE`이고 `ACTIVE`일 때만, 정지·탈퇴는 푸시 제외·알림함 저장은 그대로). 공지는 `push_enabled=TRUE`이고 `ACTIVE`인 모든 사용자(정지·탈퇴 제외, 500명씩 묶음)                                                                                                                                                                                                                                                   |
| 만료 구독      | 푸시 서버가 `410`·`404`를 주면 그 구독 행 삭제. 그 밖의 실패는 지우지 않고 상태 코드만 로그(endpoint는 남기지 않음)                                                                                                                                                                                                                                                                                                                                               |
| 사용자 결정    | 410과 함께 404도 삭제, TTL 1시간(기본 4주 대신), 공지 푸시 문구, 정지 사용자는 활동 알림·공지 푸시 모두 제외. 정책 미개정                                                                                                                                                                                                                                                                                                                                         |
| 호출 방식 주의 | `notify`·`sendNoticePush`는 호출하는 쪽이 `afterCommit` 안에서 부른다(기존과 같음). `NotificationService` 생성자에 `WebPushService`가 늘어 다른 담당 시험에서 직접 만들 때는 가짜 푸시 서비스를 함께 넘겨야 한다                                                                                                                                                                                                                                                  |
| 확인한 것      | 새 시험 48개와 변이 시험 10종(저장 실패해도 푸시·끈 사용자 포함·404/500 처리·실패한 구독 삭제·공지 경로·SOS 경로·정지 사용자 포함·TTL·notify가 푸시 오류를 던짐) 모두 시험 실패로 잡힘. server 전체 1466개, typecheck, lint, Prettier, `openapi`·`generate` 변화 없음. **2026-12-30 사용자가 맥 Chrome에서 어드민 공지를 작성해 공지 푸시가 실제로 도착하고 눌렀을 때 공지 상세로 이동하는 것을 확인**(서버 → 푸시 서버 → 브라우저 → `sw.js` 알림 표시·클릭 이동) |
| 미검증         | 활동 알림(`notify`) 푸시의 실제 수신, 푸시를 끈 사용자 제외의 실제 DB 조회, 만료 구독의 실제 `410` 삭제, 대량 공지 발송 성능, 운영 VAPID 값                                                                                                                                                                                                                                                                                                                       |

### 내 정보·알림 GET 캐시 금지 (2026-12-30)

A 담당, Claude 작성·시험, 브랜치 `feat/web-push-send`. 푸시를 눌러 이동한 뒤 뒤로 가기로 알림 설정에 돌아오면 스위치가 꺼져 보이던 문제를 고쳤다(새로고침하면 켜짐).

| 구분         | 내용                                                                                                                                                                                                                                                                                                                                                                       |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 원인(추정)   | 뒤로 가기에서 브라우저가 예전 `GET /me` 응답(`pushEnabled: false`)을 다시 사용. 새로고침으로 해소됨은 확인했고, 개발자도구에서 응답 출처(`disk cache`)는 확인하지 못함                                                                                                                                                                                                     |
| 변경         | `GET /me`, `GET /notifications`, `GET /notifications/unread-count`에 `Cache-Control: private, no-store` (`users.controller.ts`, `notifications.controller.ts`). 공지·초대 코드·어드민 목록과 같은 방식                                                                                                                                                                     |
| 확인한 것    | 실제 HTTP 시험(`GET /me` 응답 헤더) 1개, 컨트롤러 시험 3개, 변이 시험 4종(헤더 제거·값 변경)이 시험 실패로 잡힘, server 전체 1470개·typecheck·lint·Prettier, `openapi` 변화 없음 **2026-12-30 사용자가 같은 순서(스위치 켬 → 푸시 클릭 → 뒤로 가기)로 다시 시험해 스위치가 켜져 있는 것과, 개발 서버 프록시를 거친 응답의 `Cache-Control: private, no-store` 헤더를 확인** |
| 미검증       | `GET /notifications`·`/unread-count` 응답 헤더의 실제 확인(시험으로만 확인), 모바일 Safari의 뒤로 가기 동작                                                                                                                                                                                                                                                                |
| 하지 않은 것 | 푸시로 들어온 공지 상세의 `<` 버튼을 알림함 공지 탭으로 보내는 변경은 하지 않기로 했다(사용자 결정)                                                                                                                                                                                                                                                                        |

### 어드민 접속기록 D21 서버 (2026-12-31)

A 담당 사용자 요청, Claude 작성·시험, 브랜치 `feat/admin-log-storage`. 어드민 API 요청마다 한 줄을 남겨 별도 CloudWatch 로그 그룹(`/gilnyang/prod/admin-access`, 2년)으로 보낸다. 근거는 `docs/legal/decisions.md` D21(정책 01·08에는 아직 없음, 사용자 결정, 정책 미개정).

| 파일 (`apps/server/src/admin/admin-access-log/`) | 역할                                                                                                                                                                                    |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `admin-access-log.format.ts`                     | 기록 한 줄을 만드는 순수 함수. 쿼리스트링 제거, 주소 속 숫자 id 추출, 로그인 요청 판별(대소문자·끝 슬래시·`%` 인코딩 변형 포함), 시각은 KST(`+09:00`)                                   |
| `admin-access-log.middleware.ts`                 | Express 미들웨어. 응답이 끝날 때(`close`) 기록을 만들어 서비스에 넘김. 인터셉터가 아니라 미들웨어인 이유는 가드가 거절한 401·429·404도 남기기 위함. 기록 오류는 요청에 영향을 주지 않음 |
| `admin-access-log.service.ts`                    | 버퍼(50건 또는 5초, 최대 1,000건). 전송 실패 시 `ADMIN_ACCESS_LOG ` 접두사 일반 로그로 대체. 종료 때(`onApplicationShutdown`) 남은 줄 전송. 환경변수가 없으면 콘솔에만 출력             |
| `admin-access-log.sender.ts`                     | CloudWatch 전송. 스트림 `server-YYYY-MM-DD`(KST)가 없으면 만들고 `PutLogEvents`. 인증은 EC2 역할·기본 자격 증명, 리전은 `AWS_REGION` 또는 `ap-northeast-2`                              |
| `admin-access-log.locals.ts`                     | 로그인 성공 때 운영자 id를 `res.locals`로 전달(로그인에는 가드가 없어 `request.admin`이 없음). AWS 코드를 가져오지 않도록 파일을 분리                                                   |
| `admin-access-log.module.ts`                     | `/api/admin/v1{/*path}` 전체(404 경로 포함)에 미들웨어 적용. 사용자 API(`/api/v1/*`)는 기록하지 않음                                                                                    |
| `admin/auth/auth.service.ts` (A)                 | 로그인 성공 직후 `setAccessLogAdminId(res, admin.id)` 한 줄                                                                                                                             |
| `config/env.validation.ts` (A)                   | `ADMIN_ACCESS_LOG_GROUP`: 개발·테스트 선택, **운영 필수**(없으면 서버가 시작하지 않고 변수 이름을 알림). 빈 문자열은 없음으로 처리                                                      |
| `openapi/generate-openapi.ts` (A)                | `openapi` 스크립트가 `NODE_ENV=production`으로 `AppModule`을 띄우므로 자리표시 값 `ADMIN_ACCESS_LOG_GROUP` 추가                                                                         |

| 구분           | 내용                                                                                                                                                                                                                                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 기록 항목      | `time`(KST) · `event` · `adminId`(없으면 `null`) · `ip` · `method` · `path`(쿼리 제외) · `status` · `targetIds`. IP는 `trust proxy` 1단계(`X-Forwarded-For`의 오른쪽 끝 값)로 읽음                                                                                                                                                   |
| `event`        | 로그인(`POST /api/admin/v1/auth/login`): 200 `LOGIN_SUCCESS`, 401 `LOGIN_FAILED`, 429 `LOGIN_BLOCKED`. 그 밖의 상태와 다른 주소는 `REQUEST`                                                                                                                                                                                          |
| 남기지 않는 것 | 입력한 이메일·비밀번호, 요청·응답 본문, 쿠키, 쿼리스트링                                                                                                                                                                                                                                                                             |
| 사용자 결정    | 로그인 실패도 기록(2026-12-31, D21과 같음), 환경변수는 운영 필수·개발 선택, 환경변수 방식 유지(그룹 이름을 코드에 고정하지 않음). 정책 미개정                                                                                                                                                                                        |
| 의존성         | `@aws-sdk/client-cloudwatch-logs 3.1189.0`(정확한 버전, 사용자 승인)                                                                                                                                                                                                                                                                 |
| 운영 값        | SSM `/gilnyang/prod/server/ADMIN_ACCESS_LOG_GROUP` = `/gilnyang/prod/admin-access`. `deploy.sh`가 경로 단위로 읽으므로 이름 목록 수정은 필요 없음. **`main` 병합 전에 E가 등록**(`DEPLOY_ENABLED=true`라 없으면 병합 뒤 서버가 시작하지 못함)                                                                                        |
| 인프라 순서    | 로그 그룹(2년·731일)은 2026-12-31 콘솔로 생성. Pulumi 코드 반영(`gilnyang-infra`, 브랜치 `feat/infra-log-storage`: 새 그룹 `protect`, `/gilnyang/prod` 보관 30일, `pulumi import` 뒤 `pulumi preview` 확인)은 2027-01-06 이후. 그 전에는 콘솔에서 만든 그룹을 지우거나 바꾸지 않는다                                                 |
| 확인한 것      | 새 시험 4개 시간대 통과(형식 29·전송 13·버퍼 24·id 보관 6·HTTP 연결 18, 환경변수 7, 로그인 서비스 2), server 전체 1589개(DB 시험 96개 건너뜀), typecheck·lint·Prettier, `openapi`·`generate` 변화 없음(두 번 실행), 변이 시험이 모두 시험 실패로 잡힘, 환경변수 검증의 실제 시작 경로(운영 값 없음 → 실패, 있음 → 시작, 개발 → 시작) |
| 실제 전송 확인 | 2026-12-31 사용자가 로컬 서버로 시험용 로그 그룹(보관 1일)에서 스트림 자동 생성, 401·404 줄 도착, `secretword`(쿼리스트링) 미기록, `x-forwarded-for` 값이 `ip`로 기록됨, 종료(`Ctrl+C`) 때 5초를 기다리지 않고 남은 줄이 전송됨을 확인                                                                                               |
| 미검증         | 운영 EC2 역할(`CloudWatchAgentServerPolicy` 가정)의 로그 쓰기 권한, 운영 Cloudflare·nginx 뒤 실제 방문자 IP, 실제 DB로 한 로그인 성공·실패 줄(`LOGIN_SUCCESS`·`LOGIN_FAILED`), 처리방침 문장과의 일치(E)                                                                                                                             |
| 미구현         | SSM 세션 기록 2년 보관(D21 ③, E), 월 1회 점검 방법 정리(보호책임자, CloudWatch Logs Insights 등), 처리방침·약관 초안의 접속기록 문장 확인                                                                                                                                                                                            |

## 명령 및 Turborepo

루트 스크립트는 `dev`, `build`, `lint`, `lint:root`, `typecheck`, `test`, `format`, `format:check`, `prepare`(husky 훅 등록)를 제공한다. `lint:root`는 루트 `eslint.config.mjs`를 검사한다. `format`은 `prettier --write .`이므로 파일을 수정한다. 대량 포맷 전에 범위를 확인한다.

`turbo.json`은 strict env 모드, 공통 설정 파일 hash 의존성, `dev` persistent/no-cache, `build`의 `^build`, `lint`·`typecheck` 캐시, `test` 무캐시 및 `DATABASE_URL` 전달, web/admin 빌드의 `.next` outputs와 `NEXT_PUBLIC_*` env hash를 정의한다. `dev`와 테스트의 지정 변수는 `passThroughEnv`로 전달한다. 비밀값을 Turbo 설정에 넣지 않는다. 원격 캐시는 구성하지 않았다.

web·admin·server에는 `dev`·`build`·`typecheck` 등 scripts가 생겼고 server는 `start:prod`·`prisma:contract:emit`·`prisma:db:migrate`도 제공한다(server `build`는 `prisma contract emit && nest build`). 2026-12-15부터 7개 workspace 모두 `lint`(`eslint .`) script가 있어 루트 `pnpm lint`가 앱·패키지 코드를 검사하고, `test`는 `packages/shared`와 2026-12-16부터 server(Vitest)에 있다. task graph와 로컬 캐시 hit/miss는 아래 "Turbo 로컬 캐시 검증"에 기록했다.

## TypeScript

루트 `tsconfig.base.json`은 `strict`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `forceConsistentCasingInFileNames`, `skipLibCheck`, `esModuleInterop`, `resolveJsonModule`을 공통 적용한다. 루트 `tsconfig.json`은 두지 않는다. 각 앱·패키지의 tsconfig에서 이를 상속하며 `target`, `module`, `moduleResolution`, `isolatedModules`, `jsx`, decorator, `noEmit`, `paths`는 프로젝트별로 정한다. server tsconfig는 설치된 `@nestjs/schematics 12.0.17`의 `nest new` 템플릿을 기준으로 작성했다. `tsconfig.json`은 base를 상속하고(`strict` 등 중복 제거) `module`/`moduleResolution: nodenext`, `target: ES2023`, decorator 옵션, `types: ["node"]`, `rootDir: "."`로 서버 폴더 전체를 타입 검사한다. Jest 미설치로 `types`의 `"jest"`는 제외했다. `tsconfig.build.json`은 `src`만 빌드해 결과를 `dist/main.js`(Dockerfile `CMD` 경로)에 두며, Nest CLI는 이 파일이 있으면 우선 사용한다. 빌드 정보 파일이 `dist` 밖에 남아 빈 빌드가 되는 것을 막으려고 build 설정은 `incremental: false`로 둔다. 2026-12-11 `typecheck`와 `build`(`dist/main.js` 생성)를 확인했다.

**모듈 방식(2026-12-14 사용자 결정):** web·admin·server는 모두 ESM을 쓴다. 세 앱 `package.json`에 `"type": "module"`을 두며, server의 `nodenext`는 이 값을 보고 ESM으로 출력한다.

- server의 상대 경로 import에는 `.js` 확장자를 붙인다(예: `import { AppModule } from './app.module.js'`). web·admin은 번들러가 처리하므로 붙이지 않는다.
- `__dirname`·`require`·`module.exports` 대신 `import.meta.dirname`·`import`·`export`를 쓴다.
- `apps/server/migrations`는 타입 검사에서 제외한다. Prisma가 생성하는 `migration.ts`의 import에 확장자가 없어 `nodenext` 검사를 통과하지 못한다.
- `packages/*` 4개도 `"type": "module"`이다. shared의 상대 경로 import에도 `.js` 확장자를 붙인다(`nodenext` 빌드).

web·admin tsconfig는 설치된 Next.js 16.5.1이 요구·권장하는 값(`writeConfigurationDefaults`)과 `create-next-app` 기본값을 기준으로 두 앱 같은 내용으로 작성했다. base를 상속하고 `target: ES2017`, `lib: dom·dom.iterable·esnext`, `module: esnext`, `moduleResolution: bundler`, `jsx: react-jsx`, `isolatedModules`, `noEmit`, `allowJs`, `incremental`, `plugins: next`, 앱 내부 별칭 `@/*` → `./src/*`(개발 가이드의 "경로 별칭은 앱 내부에만")를 둔다. TypeScript 6은 `types` 기본값이 비어 있어 `types: ["node"]`를 명시한다. `include`에 `next-env.d.ts`, `.next/types`, `.next/dev/types`를 넣어 Next가 tsconfig를 자동 수정하지 않게 했다. 타입 패키지는 앱별 devDependencies에 `@types/node 26.6.11`(server와 동일), `@types/react 19.3.3`, `@types/react-dom 19.3.0`(둘 다 npm `ts6.0`·`latest` 태그, react-dom 타입 peer `@types/react ^19.3.0`)을 정확한 버전으로 선언했다. 2026-12-11 web·admin `typecheck` 통과와, `next build`가 tsconfig를 변경하지 않음을 확인했다. `next build`는 2026-12-14 빈 틀을 배포 확인용 임시 최소 코드로 채운 뒤 두 앱 모두 통과했다. 실제 화면 구현 후 다시 검증한다. Jest 도입 시 `types`에 jest 타입을 추가해야 한다.

### 공용 패키지 구성 (2026-12-15)

| 패키지               | 내보내는 것                                                | 쓰는 앱              | tsconfig                                                                                |
| -------------------- | ---------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------- |
| `@gilnyang/shared`   | `tsc`로 빌드한 `dist/index.js`·`dist/index.d.ts`           | web·admin·**server** | `nodenext`, `target ES2022`, `lib ES2023`, `types: []`(DOM·Node 전역 없음), `dist` 출력 |
| `@gilnyang/theme`    | TypeScript 소스 `src/index.ts`                             | web·admin            | web과 같은 `bundler`·`noEmit`                                                           |
| `@gilnyang/ui`       | TypeScript 소스 `src/index.ts`                             | web·admin            | 위와 같고 `jsx: react-jsx`                                                              |
| `@gilnyang/api`      | TypeScript 소스 `src/index.ts`(틀만, orval 설정은 A)       | web·admin            | web과 같은 `bundler`·`noEmit`, `orval.config.ts` 포함                                   |
| `@gilnyang/map`      | TypeScript 소스 `src/index.ts`(지도, 내용 C · 뼈대 E)      | web·admin            | ui와 같음 (2026-12-18 추가, 정책 00 §6.5 · X6)                                          |
| `@gilnyang/cat-card` | TypeScript 소스 `src/index.ts`(냥이 카드, 내용 B · 뼈대 E) | web·admin            | ui와 같음 (2026-12-18 추가, 정책 00 §6.5 · X6)                                          |

- **shared만 빌드하는 이유:** server는 `tsc` 결과를 `node dist/main.js`로 실행하는데, Node는 `node_modules`(workspace 연결 포함) 안의 `.ts`를 실행하지 않는다. Next만 쓰는 theme·ui·api·map·cat-card는 `transpilePackages`가 소스를 직접 변환하므로 빌드 단계를 두지 않는다. shared도 브라우저 대상 변환을 위해 `transpilePackages`에 둔다.
- **shared는 순수 함수·상수만**(정책 05 §3.4) 둔다. `lib`에 DOM이 없고 `types`가 비어 있어 브라우저·Node 전용 API를 쓰면 타입 검사에서 걸린다.
- **의존성:** 지금 코드가 쓰는 것만 선언한다. theme·ui는 `@vanilla-extract/css 1.21.3`(앱과 같은 버전), ui는 `react`·`react-dom`을, map은 `react`·`react-kakao-maps-sdk 1.2.2`를 peerDependencies로 두고 타입 검사용으로 devDependencies에도 둔다(2026-12-18 지도 컴포넌트를 ui에서 map으로 옮기며 지도 SDK도 map으로 이동). map은 `@gilnyang/theme`·`@gilnyang/ui`·`@vanilla-extract/css`를 dependencies로 둔다(`LocationPicker`가 공용 `Button`을 씀). `dayjs`·Radix·vaul·orval 등은 구현 단계에서 추가한다.
- **Turbo:** `dev`·`typecheck`·앱별 `build`(`@gilnyang/web#build`·`admin#build`)가 `^build`로 shared를 먼저 빌드한다. 패키지 이름이 붙은 task 설정은 공통 `build` 설정을 이어받지 않고 대체하므로 `dependsOn`을 따로 적어야 한다(처음 이를 빠뜨려 web·admin Docker 빌드가 shared를 찾지 못했다). `@gilnyang/shared#build`는 `dist/**`를 캐시한다. 개발 중 shared 변경을 반영하도록 shared에 `dev`(`tsc --watch`) script를 두었다. `pnpm dev`로 함께 뜨는지는 아직 확인하지 않았다.
- **Docker:** server 실행 이미지는 `packages/shared/dist`를 복사한다. web·admin은 Next standalone 결과물에 패키지 코드가 함께 들어간다. `dist`는 `.gitignore`·`.dockerignore`로 제외되고 이미지 안에서 빌드된다.
- **검증:** `pnpm install --frozen-lockfile`, `pnpm peers check`, 전체 typecheck(8개 작업), shared·server·web·admin build를 통과했다. 임시 export·import로 server 실행 출력, web·admin 렌더링 결과, 세 Docker 이미지 안의 import를 확인한 뒤 임시 코드를 되돌렸다. 패키지 내용(토큰·컴포넌트·`countGraphemes` 등)은 아직 스텁이다.
- **vanilla-extract 플러그인(2026-12-15):** web·admin `next.config.ts`에 이미 설치된 `@vanilla-extract/next-plugin 2.5.2`를 `createVanillaExtractPlugin({ unstable_turbopack: { mode: 'on' } })`로 등록했다. 이 플러그인은 Turbopack 지원 기본값이 `'off'`(webpack만 설정)인데 Next 16은 기본으로 Turbopack을 쓰므로 Turbopack 처리를 켜야 한다. `'auto'`는 실행 폴더에서 Next 버전을 찾지 못하면 경고 없이 꺼져 스타일이 빠진 채 빌드가 성공할 수 있으므로, Next 16 고정을 전제로 항상 켜는 `'on'`을 쓴다(버전 확인 실패 시 경고만 출력). Next 15 이하로 내리면 이 값을 다시 검토한다. 옵션 이름에 `unstable_`가 붙어 있어 플러그인을 올릴 때 변경 여부를 확인한다. 임시 `.css.ts`로 ui 패키지와 web 앱 내부 스타일이 `next build`·`next dev`·web Docker 이미지에서 모두 실제 CSS로 만들어지고 클래스가 붙는 것을 확인했다(admin은 `next build`까지 확인). 임시 파일은 지웠다.
- **색상 전역 변수(2026-12-15 사용자 요청):** Figma 로컬 변수 `Color` 컬렉션(모드 1개) 58개를 `packages/theme/src/tokens/colors.ts`에 옮기고, `theme.css.ts`에서 `createGlobalThemeContract`·`createGlobalTheme(':root', …)`로 이름이 고정된 CSS 변수 `--color-<Figma 이름>`(예: `fg/neutral-muted` → `--color-fg-neutral-muted`)을 만든다. 스타일에서는 `import { vars } from '@gilnyang/theme'` 후 `vars.color.fg.neutral`로 쓰고, 원본 값 `colors`는 CSS 변수를 못 쓰는 곳에만 쓴다. web·admin `layout.tsx`가 `@gilnyang/theme`를 import해 모든 페이지에 변수가 들어간다. web·admin `next build` 결과 CSS의 `:root`에 58개가 들어간 것을 확인했다(`next dev`·Docker 이미지는 미확인). 이어서 같은 방식으로 Spacing 25개(`dimension` 19·`spacingX` 2·`spacingY` 4, 별칭은 같은 px 값), Radius 11개, Typography 1개를 `tokens/spacing.ts`·`radius.ts`·`typography.ts`로 옮겼다. CSS 변수 이름은 Figma 이름을 따른다(예: `spacing-x/global-gutter` → `--spacing-x-global-gutter`, `radius/r0_5` → `--radius-r0_5`). Figma의 숫자 값은 px로 적었고, 글꼴은 Figma 값 `Noto Sans KR` 뒤에 `sans-serif`를 붙였다. 두 앱 `next build` 결과 CSS에 모두 들어간 것을 확인했다. Figma `Layout` 컬렉션(`viewport-width` 430, `global-gutter`)은 옮기지 않았다.
- **카드 그림 색(2026-12-18, B):** 냥이 카드의 속성 그라데이션(4속성 × `from`·`to`·`bodyTop`·`bodyMid`·`bodyBottom`·`line`)과 금속 띠(`silver`·`gold` × `stop1`~`stop4`·`line`), 레어 홀로그램(`holo` `stop1`~`stop5`) 39개를 `colors.card`에 추가했다(`vars.color.card.*`, 예: `--color-card-sun-from`). 값은 Figma 카드 시안(`191:325`~`191:489`)에서 가져왔고 **Figma 로컬 변수에는 아직 없다.** 정책 00 §4.1의 "새 색 추가 금지"에 카드에서만 쓰는 예외로 2026-12-18 정책 00·05·07에 반영했다. web `next build` 결과 CSS에 39개가 들어간 것을 확인했다. 레어 판 · 빛줄기 · 리본 글자 등 나머지 카드 전용 색은 아직 `packages/cat-card` 스타일에 값으로 있다.
  - **글꼴 불러오기(2026-12-15 사용자 요청):** 정책 05·07대로 web·admin `src/styles/fonts.ts`에서 `next/font/google`의 `Noto_Sans_KR`(가변 글꼴, `subsets: ['latin']`, `display: 'swap'`, `variable: '--font-noto-sans-kr'`)을 불러오고, `layout.tsx`의 `html`에 변수 클래스, `body`에 글꼴 클래스를 붙인다. theme의 `--typography-font-family`는 `var(--font-noto-sans-kr, "Noto Sans KR"), sans-serif`다. next/font는 **빌드할 때** Google Fonts에서 파일을 받아 앱과 함께 내보내므로(사용자 브라우저는 Google에 요청하지 않음) 로컬·CI·Docker 빌드에 인터넷 연결이 필요하다. 두 앱 `next build`에서 글꼴 파일 생성, `--font-noto-sans-kr` 값, `html`·`body` 클래스를 확인했다(`next dev`·Docker 이미지·실제 브라우저 렌더링은 미확인).
  - **전역 기본 스타일(2026-12-15 사용자 요청):** `packages/theme/src/reset.css.ts`에 `globalStyle`로 web·admin 공통 기본값을 두고 `index.ts`가 import한다. 모든 요소 `box-sizing: border-box`·margin 0, `body`에 theme 글꼴·본문 색(`fg/neutral`)·배경(`bg/layer-default`)·`word-break: keep-all`(정책 07 전역 규칙)·`overflow-wrap: break-word`, 미디어 `display: block`·`max-width: 100%`, 입력 요소 글꼴 상속, 버튼 기본 모양 제거, placeholder 색(`fg/placeholder`), 제목 태그 크기·굵기 상속, 링크·목록 기본 모양 제거, 키보드 초점 테두리(`stroke/focus-ring`)를 정했다. 사용자 앱 430px 가운데 정렬은 web `AppLayout` 몫이라 넣지 않았다. 두 앱 `next build` CSS에 들어간 것을 확인했다(브라우저 화면은 미확인).
- **정책 상수(2026-12-15 사용자 요청):** `packages/shared/src/constants/policy.constants.ts`에 프론트·서버가 같은 값을 알아야 하는 정책 확정 값을 두고 `index.ts`가 내보낸다. `TEXT_LENGTH`(00 §5.4 글자 수 12종), `DISTANCE`(3km·3000m), `PERIOD_DAYS`(동네 변경 14일·재가입 차단 14일), `SERVICE_TIME_ZONE`(`Asia/Seoul`), `SOS_TIME_SLOT_HOURS`(06~12·12~18·18~24), `COUNT_LIMIT`(동네 1~2·초대 코드 3·인기냥 5·핀 300), `PHOTO_COUNT`(프로필 0~1·도감 1·밥자리 1~3·승급 증빙 1~5), `IMAGE_UPLOAD`(형식 4종·원본 20MB·긴 변 2048px), `INVITE_CODE`(형식 정규식). 서버 전용 값(토큰 만료·Cron 일정·서명 URL 등), enum, 화면 수치, 정책 00 §9 확인 전 제안 값은 넣지 않았다. MIME 문자열과 20MB의 바이트 계산(1024×1024)은 정책에 없어 E가 정했다. lint·전체 typecheck·shared/web/admin/server build와 server에서의 import 값을 확인했다. 각 값의 주인(A~D) 확인이 필요하다.
- **오류 코드(2026-12-15 사용자 요청):** `packages/shared/src/errors/error-codes.ts`에 정책 01~06 요청·응답 예시에 이미 있는 오류 `code` 14개를 `ERROR_CODE`(값 목록)·`ERROR_DEFINITIONS`(HTTP 상태·정책 문구·담당·프론트 처리)로 두고, 응답 본문 타입 `ApiErrorBody`와 `isErrorCode()`를 함께 내보낸다. `satisfies`로 code마다 정의가 빠지지 않게 했다. 공통 목록 운영 방식(정책 00 §12 X2·05 §14-4의 제안)은 사용자 결정으로 확정해 2026-12-15 정책 00·01·05·06에 반영했다. Figma '예외 케이스 체크리스트'의 서버 거절 중 정책에 `code` 이름이 없는 것(완료 취소 시 새 SOS, 이미 마감된 요청, 이미 수호집사 승급 요청, 위치 잠금·3km 밖 좌표, 재가입 차단)은 이름을 정하지 않고 파일 주석에 담당과 문구만 남겼다. lint·전체 typecheck·shared/web/admin/server build와 server에서의 import 값을 확인했다.
- **countGraphemes·dayjs KST(2026-12-15 사용자 요청):** `packages/shared/src/utils/count-graphemes.ts`는 정책 07 §4.4대로 `Intl.Segmenter('ko', { granularity: 'grapheme' })`로 글자 수를 센다(이모지 1자, 앞뒤 공백 제거는 호출하는 쪽). `utils/date.ts`는 shared에만 설치한 `dayjs 1.11.23`(최신 안정판, 정확한 버전)에 `utc`·`timezone`·`isoWeek` 플러그인과 `ko` 언어, 기본 시간대 `SERVICE_TIME_ZONE`(`Asia/Seoul`)을 설정하고 `dayjs`·`nowKst()`·`todayKst()`(`YYYY-MM-DD`)·`toKst()`와 `Dayjs`·`ConfigType` 타입을 내보낸다. 모든 workspace는 dayjs를 `'dayjs'`가 아니라 `@gilnyang/shared`에서 가져온다(플러그인 등록이 이 파일에만 있음). `dayjs.tz.setDefault`는 `dayjs.tz()`에만 적용되므로 "오늘"·"지금"은 `nowKst()`·`todayKst()`로 계산한다. 빌드된 타입 파일에 플러그인 타입 확장이 빠져 앱에서 `startOf('isoWeek')`가 타입 오류가 나는 문제가 있어 `/// <reference types="dayjs/plugin/…" resolution-mode="require" preserve="true" />`로 남겼다. 검증: lint·전체 typecheck·shared/web/admin/server build, `pnpm peers check`, `--frozen-lockfile`, 공급망 예외 없음. Node 스크립트로 글자 수 8건(`🐱🐱`=2, 가족·국기·피부색 이모지=1, NFC·NFD 한글 동일, 빈 문자열=0)과 날짜 8건(UTC 15:30→KST 다음 날, 월요일 시작, `ko` 요일, 기본 시간대, `todayKst`)을 TZ `UTC`·`America/Los_Angeles`·`Asia/Seoul`과 server Docker 이미지(`linux/amd64`, ICU 78.3)에서 모두 통과했다. web·admin `next build` 결과 화면과 server 타입 검사에서도 임시 코드로 확인했다(임시 코드는 되돌림). 같은 내용의 Vitest 테스트 파일은 아래 "테스트 도구(Vitest)" 기록을 따른다.
- **테스트 도구(Vitest)·개발용 compose 삭제(2026-12-15 사용자 결정):** Jest를 쓰지 않고 Vitest를 `packages/shared`에만 설치했다(정책 00 §9·05·07·08 반영, 2026.12.03 Vitest → Jest 변경을 되돌림). 앱 테스트는 여유가 생기면 Vitest로 추가한다.
  - 버전: `vitest 5.1.2`(최신 안정판), `vite 8.4.2`(정확한 버전, devDependencies). 확인 시점 최신 `vite 8.4.3`은 2026-12-14 배포라 pnpm `minimumReleaseAge`(공급망 규칙)에 걸렸고, pnpm이 자동으로 넣는 예외를 쓰지 않으려고 바로 전 안정판을 골랐다.
  - shared `test` 스크립트는 `vitest run`이다. 빌드는 테스트 파일을 뺀 `tsconfig.build.json`을 쓰고(`dist`에 테스트 없음), `typecheck`는 테스트 파일까지 검사한다. `count-graphemes.test.ts`(글자 수)·`date.test.ts`(`vi.setSystemTime`으로 KST 자정 경계, `toKst`, 월요일 시작, `ko` 요일, 기본 시간대) 21개가 있다.
  - Turbo `test` 작업과 CI 단계는 그대로이며, `test` 스크립트가 있는 shared만 실행된다(2026-12-16 server 추가, 아래 "공통 설정 누락분"). 앱·server의 `jest.config.ts`·`jest.setup.ts`와 server의 빈 `*.spec.ts` 24개는 지웠고, 다른 파일 머리말 주석의 해당 파일 이름도 지웠다.
  - `docker-compose.dev.yml`은 지웠다. 로컬 개발은 로컬 DB 없이 SSM 포트포워딩으로 공용 개발 DB에 접속하고 `pnpm dev`로 실행한다(정책 08 §3 반영). `docker-compose.prod.yml`은 공용 DB에 `migrate`를 실행하고 ECR 이미지·인증서·`env/server.env`가 필요하므로 로컬에서 쓰지 않는다.
- **공통 설정 누락분(2026-12-16, D 담당 사용자 요청·승인, 브랜치 `chore/common-setup`):** 각자 기능 개발 전에 빠져 있던 공통 설정 4가지를 채웠다. Prisma 연결·트랜잭션·`notify`·전역 검증 파이프·Swagger/orval·axios 인스턴스·가드는 넣지 않았다(A 확인 후 진행).
  - **server Vitest:** shared와 같은 `vitest 5.1.2`·`vite 8.4.2`(및 2026-12-17 커버리지 측정용 `@vitest/coverage-v8 5.1.2`)를 server devDependencies에 정확한 버전으로 설치했다(`minimumReleaseAge` 예외·peer 문제 없음). `test` 스크립트는 `vitest run`, 설정은 `apps/server/vitest.config.ts`(Node 환경, `src/**/*.test.ts`·`test/**/*.test.ts`)다. `tsconfig.build.json` exclude에 `**/*.test.ts`를 넣어 `dist`에 테스트 파일이 들어가지 않는다. 2026-12-17 B의 기존 `node:test` 3개(`uploads.service.test.ts`, `cat-analyses/ai-pipeline.adapters.test.ts`, `cutout-normalizer.service.test.ts`)도 모두 Vitest로 전환되어 `vitest.config.ts` 제외 목록을 제거했다(현재 `cat-analyses`·`uploads`·`care-logs` 총 6개 테스트 파일). DB가 필요한 통합 테스트 설정은 후속이다. 참고: server `nest build`는 `dist`를 먼저 비우지 않아 로컬에 예전 빌드 파일이 남을 수 있다(Docker 빌드는 매번 새로 만들어 해당 없음).
  - **ScheduleModule:** `app.module.ts`에 `ScheduleModule.forRoot()`를 등록했다(정책 00 §7 Cron ①~④). 각 담당자는 `@Cron`(`timeZone: 'Asia/Seoul'`)을 쓰는 서비스만 만든다. 같은 파일에서 두 주석이 한 줄로 붙어 가려졌던 `ThrottlerModule` TODO(A)를 분리했다.
  - **TanStack Query Provider:** web·admin의 기존 스텁 `src/providers/QueryProvider.tsx`(A)·`AppProviders.tsx`(E)를 채우고 `app/layout.tsx`에서 `<AppProviders>`로 감쌌다. 기본값은 정책 07 표대로 `refetchOnWindowFocus: true`, 4xx(axios 오류의 응답 상태)는 재시도 안 함(그 밖은 기본 3회), mutation 재시도 안 함이다. `QueryClient`는 `useState`로 한 번만 만든다(서버 렌더링 때 사용자 간 캐시 공유 방지). 세부 조정은 A가 한다.
  - **lint `_` 매개변수:** `@typescript-eslint/no-unused-vars`에 `argsIgnorePattern: '^_'`를 넣어 이름이 `_`로 시작하는 **매개변수만** 미사용을 허용한다(스텁용). D 스텁의 `eslint-disable-next-line` 7줄을 지웠다. `_`로 시작하는 지역 변수와 `_`가 없는 미사용 매개변수는 계속 오류임을 확인했다.
  - 검증: `pnpm lint`(8)·`typecheck`(8)·`test`(shared 21, server 1)·`build`(4) 통과, Prettier 검사 통과, server `dist`를 지우고 다시 빌드해 테스트 파일 없음, 가짜 `DATABASE_URL`로 server 실행 시 `ScheduleModule` 초기화·`/health` 200·SIGTERM 정상 종료, `pnpm-workspace.yaml`에 공급망 예외 없음. web·admin 화면에서 Query 훅의 실제 동작은 API가 없어 미검증이다.
  - **정책 00 §4.1과의 차이(사용자 결정):** Figma 변수를 기준으로 했다. §4.1의 placeholder `#868B94`는 Figma에서 `fg/neutral-subtle`이고 `fg/placeholder`는 `#B0B3BA`다. 비활성 글자 `#B0B3BA`는 Figma `fg/disabled` `#D1D3D8`과 다르다. 호박색 칩 글자 `#6F5210`과 선 `#DCDEE3`은 Figma 변수에 없다(선은 Figma에서 투명도가 있는 `stroke/*`). §4.1은 "새 색 추가 금지(위 토큰만)"인데 Figma 변수에는 §4.1 표에 없는 색이 더 많다. Figma 체크리스트상 §4.1 값은 시안 접근성 점검(2026.11.30) 결과이므로, 2026-12-15 정책 00 §4.1·05에는 색 표를 그대로 두고 구현 메모와 이 차이만 덧붙였다. 어느 값을 기준으로 할지는 팀 확인이 필요하다.

## ESLint

`eslint.config.mjs`는 Flat Config를 사용한다. 공통 TypeScript/JavaScript 규칙에 strict 검사, 명시적 `any`, 미사용 변수, 중복 import 검사를 적용한다. Node, Browser, Service Worker globals는 파일별로 분리한다. React 및 Hooks 검사는 `apps/web`, `apps/admin`, `packages/ui`; Next 전용 검사는 web/admin에만 적용하고 NestJS 서버에는 적용하지 않는다. `@eslint-react/eslint-plugin`은 ESLint 10 환경에서 React 규칙을 제공하고 `eslint-plugin-react-hooks`의 공식 Hooks 검사와 Next Core Web Vitals 규칙을 유지한다. `eslint-config-prettier/flat`은 마지막에 둔다.

확인 상태: 일반 터미널에서 ESLint 10.16.0 설정 로드, 대표 lint/print-config 범위, Next/React 분리와 Prettier 충돌 검사를 수행했다.

**workspace lint 연결(2026-12-15 사용자 요청):** 7개 workspace에 `"lint": "eslint ."`를 넣었다. 각 workspace에서 실행해도 ESLint 10이 위 폴더의 루트 `eslint.config.mjs`를 찾는다. 설정은 타입 정보를 쓰지 않아 Turbo `lint`에 `^build`를 두지 않는다. Prisma 생성물(`src/prisma/contract.d.ts`·`contract.json`, `migrations/snapshots/**`)은 검사에서 뺐고, 손으로 고칠 수 있는 `migration.ts`는 검사한다. Next 규칙 `no-html-link-for-pages`의 `settings.next.rootDir`는 실행 위치 기준이라 workspace 실행용 `./`를 추가했다(없으면 "Pages directory cannot be found" 경고). workspace 밖 JS/TS 파일은 `eslint.config.mjs`뿐이며 `lint:root`가 검사한다. 검증: `pnpm lint` 8개 작업 통과·두 번째 실행 8개 캐시 hit, 검사 파일 수 루트 실행과 workspace 합계 모두 424개(생성물 4개 제외), web·server·ui에 일부러 넣은 오류(`<a>` 내부 링크, `any`, 미사용 변수)를 각각 잡음(되돌림), `--print-config`로 web에 Next·React·Hooks 규칙, server에 Node 전역만 적용됨을 확인했다. Hooks 패키지 출력 metadata의 버전 표기와 manifest 버전 차이는 기존 검증 기록에 남아 있으므로 업그레이드 때 재확인한다.

**커밋 전 검사 husky·lint-staged(2026-12-15 사용자 요청):** 정책 07 §3의 "`husky` + `lint-staged`"를 루트 devDependencies에 정확한 버전으로 설치했다. `husky 9.1.7`(최신 안정판, 2024-11, Node 18+), `lint-staged 17.7.0`(최신 안정판, 2026-12-06, Node 22.22.1+ 요구를 당시 Node 26.14.0이 충족). 둘 다 배포 하루가 지나 `minimumReleaseAge`에 걸리지 않았고 예외를 추가하지 않았다.

- 루트 `prepare`는 `husky || true`다. `pnpm install` 때 `core.hooksPath`를 `.husky/_`로 등록한다(`.husky/_`는 husky가 Git에서 제외). `.git`이 없는 Docker 빌드에서는 husky가 ".git can't be found"를 출력하고 등록을 건너뛴다(web·admin·server builder 단계 확인). server의 `--prod` 설치 단계는 pnpm 12가 루트 `prepare`를 실행하지 않아 husky가 없어도 문제없음을 확인했다. `|| true`는 husky가 설치되지 않은 환경에서 `prepare`가 실행될 때를 대비한 안전장치다.
- `.husky/pre-commit`은 `pnpm exec lint-staged`만 실행한다. 설정은 루트 `package.json`의 `lint-staged`이며, 스테이징한 JS/TS 파일은 `eslint --fix --no-warn-ignored` 후 `prettier --write --ignore-unknown`, 나머지 파일은 Prettier만 실행한다. `.prettierignore`와 ESLint 검사 제외 목록을 그대로 따르므로 Prisma 생성물은 건드리지 않는다. typecheck·test는 느려서 넣지 않고 CI가 검사한다.
- 커밋 메시지·브랜치 이름 검사는 아래 "브랜치·커밋 규칙" 기록을 따른다.

**브랜치·커밋 규칙(2026-12-16 팀 결정, 정책 00 §12·08 §11 반영):** 루트에 `@commitlint/cli`·`@commitlint/config-conventional` `21.3.0`(최신 안정판, 2026-11-28, Node 22.12+)을 정확한 버전으로 설치했다. `minimumReleaseAge` 예외 없음, peer 문제 없음.

- `commitlint.config.mjs`: config-conventional을 바탕으로 접두사 6개(`feat`·`fix`·`docs`·`refactor`·`test`·`chore`)만 허용(`type-enum`), 접두사 소문자(`type-case`), 범위 표기 금지(`scope-empty`, 사용자 결정 "지금부터 불허"). 작업 내용은 한국어 문장이라 "소문자 케밥케이스"는 접두사에만 적용하고 `subject-case`는 껐다(`docs: Dockerfile …`처럼 영어 대문자로 시작해도 통과). 머리글 100자 등 나머지는 config-conventional 기본값이며 Merge·Revert 커밋은 기본으로 건너뛴다.
- 브랜치 이름: `.github/scripts/check-branch-name.sh`가 `^(feat|fix|docs|refactor|test|chore)/[a-z0-9]+(-[a-z0-9]+)*$`로 검사하고 `main`·`develop`은 건너뛴다. 팀 예시 `fix/버그 수정`은 공백이 있어 Git 브랜치 이름이 될 수 없어, 사용자 결정으로 영문 소문자·숫자·하이픈만 허용한다. 스크립트는 배포 묶음으로 EC2에 올라가는 `infra/scripts/`가 아니라 `.github/scripts/`에 둔다.
- husky: `.husky/commit-msg`가 `commitlint --edit`, `.husky/pre-push`가 푸시하는 브랜치(`refs/heads/*`)마다 이름 검사를 실행한다(태그·브랜치 삭제는 건너뜀).
- CI(`ci-check`, PR에서만): 설치 전에 PR 브랜치 이름(`github.head_ref`를 환경변수로 전달), 설치 후 PR에 새로 들어온 커밋(`base.sha`~`head.sha`)을 commitlint로 검사한다. develop → main PR(`head_ref`가 `develop`)은 commitlint를 건너뛴다(2026-12-16 사용자 결정): 그 커밋들은 develop에 들어올 때 이미 검사했고, 첫 main 병합에는 규칙 이전 커밋(`ci:`·`feat(shared):` 등 10개)이 들어 있어 검사하면 실패하며 그 뒤 lint·빌드·Docker 검사까지 멈추기 때문이다. main에는 develop에서만 병합한다. 예전 커밋(`ci:`·`feat(shared):` 등)은 검사하지 않는다. PR 제목은 검사하지 않는다(사용자 결정). Squash 병합 시 PR 제목이 커밋 메시지가 되므로 제목도 규칙대로 쓰는 것을 권장한다.
- 검증: 메시지 10개(통과: `feat: 고양이 밥자리 관리`, `docs: Dockerfile 주석 추가`, Merge·Revert / 차단: 범위 표기, `ci:`·`style:`, 대문자 접두사, 콜론 없음), 브랜치 이름 16개(차단: 한글, 대문자, 밑줄, 하이픈으로 시작·끝, `ci/`·`hotfix/`, 두 단계 경로), 실제 `git commit` 차단·통과(테스트 커밋은 되돌림), `pre-push` 훅에 브랜치·태그·삭제 입력을 넣어 확인했다. CI 단계의 실제 동작은 PR에서 확인한다.

**CI 시간 알림·원격 캐시 보류(2026-12-15 사용자 결정):** 원격 캐시(Turbo·Docker 레이어)는 도입하지 않고, CI 전체 시간이 5분을 넘으면 검토한다(기준 측정값·선택지·주의점은 `AGENTS.md` "보류 및 금지 사항"). `ci.yml` 마지막 작업 `ci-duration`은 ci-check·docker가 끝난 뒤(실패해도) GitHub API로 이번 실행 시작 시각을 읽어 전체 시간을 실행 요약에 남기고, 300초를 넘으면 실행 경고와 PR 댓글(봇의 마지막 댓글을 고쳐 써 쌓이지 않음)을 남긴다. develop·main 병합 직후 실행은 PR이 없어 경고·요약만 남는다. 이 작업에만 `actions: read`·`pull-requests: write`를 주고 `continue-on-error`로 CI 결과에 영향을 주지 않는다. 시간 계산·분기·댓글 명령은 Linux 컨테이너에서 가짜 `gh`로 확인했다. PR #14에서 기준을 임시로 60초로 낮춰 실제 GitHub 동작을 확인했다: 시작 시각 조회와 전체 시간(2분 54초) 계산, 봇 댓글 작성, 다음 푸시(3분 6초)에서 새 댓글 없이 같은 댓글 수정. 확인 후 300초로 되돌렸다.

**Turbo 로컬 캐시 검증(2026-12-15 사용자 요청):** 임시 캐시 폴더(`--cache-dir`)로 처음부터 `turbo run build lint typecheck`를 실행해 확인했다. 테스트로 고친 파일은 모두 되돌렸고 `turbo.json`은 수정하지 않았다.

- 재실행: server build(`cache: false`)를 뺀 17개 작업 모두 hit, 41초 → 4.4초.
- 파일 변경 시 miss 범위: web 파일 → web build·lint·typecheck. shared 파일 → shared 전체, web·admin·server typecheck, web·admin build(앱 lint는 타입 정보를 쓰지 않아 hit). `eslint.config.mjs`·`tsconfig.base.json` → 전체(`globalDependencies`). theme·ui·api 파일 → 해당 패키지와 web·admin build·typecheck.
- build 스크립트가 없는 theme·ui·api도 Turbo가 자리 작업(`@gilnyang/theme#build` 등)을 만들어 그 파일을 web·admin build 지문에 넣는다(`--dry=json`으로 확인). 그래서 transpilePackages 패키지를 고쳐도 옛 빌드를 재사용하지 않는다.
- 결과물 복원: `--force`로 새로 빌드한 web `.next`(`.next/cache` 제외 2,538개 파일)와 지운 뒤 캐시에서 복원한 결과의 내용 해시가 같았고, standalone 심볼릭 링크 28개도 깨지지 않았다. shared `dist`도 같았다.
- 환경변수: `NEXT_PUBLIC_KAKAO_MAP_KEY` 변경 → web·admin build miss(Turbo의 Next.js 자동 인식으로 web·admin lint·typecheck도 miss, 안전한 쪽의 과잉 무효화). 관계없는 변수·`DATABASE_URL` → 영향 없음. `apps/web/.env.local` 추가 → web build miss.
- 참고: web build 지문에 `.env.example`도 들어가 예시만 고쳐도 다시 빌드한다(해 없음). server build 캐시를 켜려면 `outputs`(`dist/**`, Prisma 생성물)를 정해야 하며 지금은 4~6초라 켜지 않았다.
- 미검증: 외부 패키지 버전 변경(lockfile) 시의 miss.

React 규칙 대체 플러그인은 `eslint-plugin-react`와 일대일 규칙 호환을 보장하는 공식 React 팀 패키지가 아니다. 현 설정은 선택한 recommended-typescript preset을 사용하고, `rules-of-hooks`와 `exhaustive-deps`는 기존 공식 Hooks 플러그인에서 각각 error/warn으로 한 번만 적용한다. 이 차이 및 앱 초기화 후 전체 컴포넌트 적용 검증을 남은 확인 항목으로 취급한다.

## 포맷 및 편집기

- `.prettierrc.json`: 세미콜론, JS single quote/JSX double quote, 2칸 공백, trailing comma `all`, print width 100, arrow parentheses `always`, LF.
- `.prettierignore`: 빌드/캐시/생성 코드, lockfile, 바이너리, `*.guide.md` 제외. 일반 정책 문서와 Markdown은 검사 대상이다.
- `.editorconfig`: UTF-8, LF, 공백 2칸, 마지막 개행. Markdown은 줄 끝 공백을 보존한다.
- `.vscode/settings.json`: Prettier 저장 포맷, ESLint 명시적 저장 자동 수정, EditorConfig와 일치. Prisma 언어 formatter는 Prisma 확장에 맡긴다. `extensions.json`은 ESLint, Prettier, EditorConfig, Prisma, Container Tools, YAML 권장 목록이며 자동 설치하지 않는다.
- 설정 작성·도구 실행 검증은 완료했으나 VS Code 확장 설치 및 각 구성원 편집기 동작은 확인하지 않았다. 기존 승인 범위에서 포맷하지 않은 문서 12개는 의도적 유지 대상이다.

## 환경 변수

예시 파일은 루트 `.env.example`(Compose 치환), `apps/web/.env.example`, `apps/admin/.env.example`, `apps/server/.env.example`이다. 실제 `.env*` 비밀 파일은 Git 제외 대상이다. 로컬 복사 위치는 [개발 가이드](development.md)의 표를 따른다.

- **정리(2026-12-16 사용자 요청):** 루트 `.env.example`은 지우지 않고 실제 쓰임에 맞게 `ECR`·`TAG` 설명으로 바꿨다(사용자 선택). 루트 `.env`는 compose의 `${변수}` 치환에만 쓰이고, EC2에서 `deploy.sh`가 배포 때마다 이 두 줄로 쓴다. 로컬 개발에는 필요 없다. 이전의 `TZ=UTC`는 compose가 직접 적고 있어 읽히지 않던 값이라 설명 주석으로 옮겼다. compose에 새 `${변수}`를 만들면 이 예시와 `deploy.sh`를 함께 맞춘다. web에는 `NEXT_PUBLIC_SITE_URL`(사용자 요청)을 추가했다. 공유 미리보기(OG)·sitemap·robots용 사이트 전체 주소이며, 로컬 예시 값은 `http://localhost:3000`, 배포는 `apps/web/Dockerfile`의 ARG 기본값 `https://gilnyang.com`이 들어간다(GitHub Variable·`cd.yml` 변경 없음). 현재 web 루트 레이아웃의 `metadataBase`에서 사용한다. admin은 검색 노출을 막고 공유 미리보기가 없어 넣지 않았다. VAPID 공개 키는 나중에 A가 추가한다. 앱 예시 3개는 확정된 사실(도메인, RDS, Prisma 8 로딩, Gemini·Bria 확정, 로컬 API 주소)과 어긋난 주석만 고쳤고 변수 이름과 값은 바꾸지 않았다.

- **web 공유 이미지 주소(2026-12-21, E)** — `apps/web/src/app/layout.tsx`의 `metadataBase`가 `NEXT_PUBLIC_SITE_URL`을 읽는다. 값이 없을 때만 `http://localhost:3000`을 사용한다. 앞뒤 공백을 제거한 뒤 HTTP(S) 사이트 루트 주소만 허용한다. 끝의 `/`는 선택 사항이다. 빈 값, 잘못된 URL, 인증 정보·하위 경로·쿼리·프래그먼트가 있는 값은 설정 오류로 처리한다. 주소 변경 시 web을 다시 빌드한다.
  - 로컬에서 레이아웃의 URL 검사 31건(허용 8건, 거부 23건)과 web typecheck·ESLint를 통과했다. `http://localhost:3000`과 `https://gilnyang.com`으로 각각 production 빌드하고, 실행 시 해당 변수를 제거한 로컬 Next.js 서버에서 `og:image`와 `twitter:image`가 각 빌드 주소를 사용하는지 확인했다. 두 빌드와 서버 로그에 `metadataBase` 미설정 경고가 없었다.
  - 가상 API 응답과 테스트 WebP로 검증했다. 루트 제목은 `길냥`, 루트와 상세 조회 실패 시 `noindex, nofollow`, 정상 상세는 `index, follow`를 유지했다. 메타 태그의 이미지 경로를 로컬 서버에 요청해 합성 이미지와 조회 실패 시 기본 이미지 모두 HTTP 200, 1200×630 PNG임을 확인했다. Docker 이미지 빌드·컨테이너 실행, 실제 DB·S3·SNS 및 운영 도메인 응답은 미검증이다.

- 로컬 DB 컨테이너가 없어 루트 `POSTGRES_*`는 2026-12-15 지웠다. DB 접속은 server `DATABASE_URL` 하나로 한다(로컬은 SSM 터널 주소, 배포는 SSM에서 만든 `env/server.env`). URL 특수문자는 인코딩한다.
- web과 admin의 `NEXT_PUBLIC_*`에는 공개 가능한 값만 둔다. 지도 키는 두 앱에서, `NEXT_PUBLIC_SITE_URL`은 web에서만 사용한다. 브라우저 API는 같은 출처 상대 경로(`/api/v1`, `/api/admin/v1`)다. `pnpm dev`에서는 `next.config.ts`가 같은 경로를 `http://localhost:4000`으로 넘기고, 이미지에서는 `http://server:4000`으로 넘긴다.
- server 예시에는 `NODE_ENV`, `DATABASE_URL`, JWT 서명 키 3개(사용자 access·refresh, 어드민 access), OAuth 후보, Kakao REST API 후보, 탈퇴 hash salt, 서울 리전 및 공개/비공개 S3 버킷 후보가 있다. 잠정 변수명은 파일 주석의 담당자가 코드 연결 때 확인한다. Gemini(인식·AI 배경)와 Bria(배경 제거)는 정책 02 §6에서 확정되어 변수가 있으며 변수명은 B가 구현 때 확인한다. VAPID는 A가 웹 푸시 구현 때 추가한다.
- 운영 AWS 인증은 IAM Role, 비밀은 SSM Parameter Store SecureString 정책을 따른다. 장기 AWS access/secret key 변수는 두지 않는다. 도메인은 `gilnyang.com`, DB는 RDS로 정해졌다. OAuth redirect URI 경로와 버킷 변수 연결은 미확정이다.
- Prisma CLI의 env 로딩: `prisma.config.ts`가 `apps/server/.env.development`가 있을 때만 Node 내장 `process.loadEnvFile`로 읽는다(`dotenv` 미사용, 2026-12-11 사용자 결정으로 파일 이름 확정). CLI는 `apps/server`에서 실행해야 이 파일을 찾는다. 컨테이너는 Compose `env_file`로 주입되므로 파일이 없다. 로컬 `DATABASE_URL`은 SSM 포트포워딩 주소 `localhost:<로컬 포트>`와 `sslmode=no-verify`를 쓴다. NestJS 런타임은 `ConfigModule`의 `envFilePath`로 같은 파일을 읽는다(2026-12-16).
- `ADMIN_ACCESS_LOG_GROUP`(2026-12-31, 어드민 접속기록 D21): 접속기록을 보낼 CloudWatch 로그 그룹 이름이다. 개발·테스트는 비워 두면 콘솔에만 출력하고, 운영은 필수다(`/gilnyang/prod/admin-access`, SSM 등록은 `main` 병합 전). 실제 전송을 시험하려면 보관 1일짜리 시험 그룹 이름만 로컬 `.env.development`에 넣는다. 상세는 위 "어드민 접속기록 D21 서버"를 따른다.

## Git 제외와 공유 설정

`.gitignore`는 의존성, Next/Turbo 산출물, 빌드/coverage, 타입 캐시, 실제 환경 파일(`.env`·`.env.*`, Compose `env_file`용 배포 env 폴더 `env/` — 2026-12-11 추가, `git check-ignore`로 확인), 로그/임시 파일, OS 파일 및 루트 로컬 AWS credentials를 제외한다. `.env.example`, `pnpm-lock.yaml`, 문서, 공용 `.vscode`, Docker/infra/CI 설정, Orval 소스 및 Prisma 계약 원본(`src/prisma/contract.prisma`)과 생성물 `contract.json`·`contract.d.ts`, `migrations/`는 Git 관리 대상이다. Prisma 8은 클라이언트 생성 경로가 없다. Pulumi 로컬 상태 경로는 확정되지 않아 임의로 ignore 하지 않는다. `*.pem`·`*.key`가 제외되므로 공개 인증서(예: RDS CA 번들)를 레포에 넣으려면 예외 규칙이 필요하다. `.dockerignore`는 `.env`·`env/*`·빌드 산출물·`*.tsbuildinfo`·로컬 `turbo prune` 산출물 `out/`을 빌드 컨텍스트에서 제외한다. 이미 추적된 파일은 ignore 규칙만으로 추적 해제되지 않는다.

검증 시 `git check-ignore -v`는 `!` 예외 패턴도 출력할 수 있으므로 출력 유무만으로 제외 여부를 판단하지 않는다. 예외 패턴과 종료 상태를 함께 확인하고, 미추적/포함 대상은 `git status`와 조합해 판단한다.

## 검증 기록과 미해결

- Node `v26.14.0`, pnpm `12.28.0`, 루트 도구 설치 및 `pnpm install --frozen-lockfile` 성공은 일반 macOS 터미널에서 확인했다. Codex 환경의 DNS/store 접근 문제는 원인 미확정이며 그 환경에서 재설치하지 않는다.
- `.gitignore`는 실제 저장소에서 제외/포함 대상 검증을 수행했다. Git 원격 `origin` 연결은 `.git/config` 쓰기 제한 및 읽기 전용 DNS 실패로 미완료다.
- Docker Engine 동작은 2026-12-11 `docker version`(Server 29.10.1)으로 확인했다. 이미지 빌드·컨테이너 헬스 체크·amd64 빌드는 임시 코드 상태로 통과했다(상세는 인프라 가이드). 실제 앱 코드로의 web·admin `next build`·이미지 빌드, 전체 workspace task graph/캐시, VS Code 저장 동작, 환경변수의 실제 프레임워크 로딩은 앱·인프라 초기화 후 검증한다.
