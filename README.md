# 길냥

길냥은 길고양이 도감, 지도 기반 밥자리, 급식 SOS와 돌봄 일지, 수호집사 기능을 제공하는 서비스입니다. 이 저장소는 사용자 웹, 관리자 웹, API 서버 및 공용 패키지를 포함하는 pnpm/Turborepo 모노레포입니다. 도메인 기능은 아직 구현 전이며 스텁과 설정이 준비된 상태입니다.

## 기술 스택 및 개발 환경

- Node.js `26.15.1` (`.nvmrc`, 허용 범위 `>=26 <27`)
- pnpm `12.28.0` (`packageManager`, 허용 범위 `>=12 <13`)
- Next.js `16.5.1`, React/React DOM `19.3.1` 예정 공통 기준
- NestJS, TypeScript `6.0.3`, ESLint `10.16.0`, Prettier `3.10.2`, Turborepo `2.11.14`
- PostgreSQL 15+/PostGIS, Prisma 8(`prisma 8.0.0-rc.42`, `@prisma/orm-* 8.0.0-rc.28` 고정; 근거는 `docs/guides/configuration.md`)

Node와 pnpm을 준비한 뒤 저장소 루트에서 `pnpm install --frozen-lockfile`을 실행합니다. 최초 설치와 frozen-lockfile 검증은 일반 macOS 터미널에서 완료 보고되었습니다. 현재 앱별 Workspace manifests는 비어 있으므로 앱 실행·빌드·테스트 명령은 아직 완전히 연결되지 않았습니다.

루트 명령 진입점은 `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format:check`입니다. `pnpm format`은 파일을 수정하므로 범위를 먼저 확인하세요.

## 주요 구조

```text
apps/web       사용자 Next.js 앱
apps/admin     관리자 Next.js 앱
apps/server    NestJS API 및 Prisma 작업 영역
packages/ui    공용 UI
packages/theme 공용 디자인 토큰
packages/api   OpenAPI 및 Orval 생성 클라이언트
packages/shared 공용 범용 코드
infra          배포·클라우드 작업 영역
docs           정책, ERD, 개발 가이드
```

각 앱과 공용 패키지의 실제 초기화 상태, 의존 관계는 [폴더 구조 가이드](docs/guides/folder-structure.md)를 확인하세요.

## 시작 전에 읽을 문서

1. [작업 규칙](AGENTS.md)
2. [공통 아키텍처·R&R·Cron](docs/policies/00_공통_아키텍처_및_Cron_규칙.md)
3. 담당 도메인 정책 `docs/policies/01~05`
4. [API 통합 명세](docs/policies/06_API_엔드포인트_통합명세.md), [ERD](docs/gilnyang_erd.md)
5. [기술 스택](docs/policies/07_프론트엔드_기술스택.md), [배포·인프라 정책](docs/policies/08_배포_인프라.md)
6. [공통 설정](docs/guides/configuration.md), [개발 절차 및 상태](docs/guides/development.md), [인프라 상태](docs/guides/infrastructure.md)
7. [담당자 가이드](docs/guides/role-assignment.md)

## 담당자별 영역

- **A:** 백엔드 공통 기반, 인증·회원·알림, 관리자 A1/A3/A5, Cron ③
- **B:** 도감·AI·고양이 상세·안부·공용 업로드, Cron ④
- **C:** 지도·밥자리·위치·활동 동네, 관리자 A6
- **D:** 급식 SOS·돌봄 일지·수호집사 승급, Cron ①②
- **E:** 인프라·CI·공통 UI·공지·초대 코드·관리자 셸 및 A2/A4/A7

관리자 A2의 화면·조회는 E, 승인·반려 로직은 D 소유 서비스가 담당합니다. 세부 계약은 정책 문서를 따릅니다.

## 현재 진행 상태

STEP 01-9 공통 도구 설치와 lockfile 검증, STEP 01-10 로컬 Git 초기화 및 ignore/정적 검토는 완료 보고되었습니다. 원격 연결과 최초 커밋·Push는 완료되지 않았습니다. STEP 02 공통 개발 설정은 작성됐지만 앱별 컴파일과 전체 Turbo 작업 그래프 검증은 앱 초기화 후 진행합니다. 기능 구현 완료로 간주하지 마세요.
