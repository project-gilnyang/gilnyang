# 개발 절차 및 현재 구현 상태

## 기준 문서

작업 전 `AGENTS.md`, `docs/policies/00~08`, `docs/gilnyang_erd.md`, 특히 [API 통합 명세](../policies/06_API_엔드포인트_통합명세.md)를 확인한다. 정책 문서에 없는 구현 선택은 담당자와 합의하고, 문서 간 충돌은 임의로 조정하지 않는다. 담당 영역 및 디렉터리 안내는 [폴더 구조](folder-structure.md)를 참조한다.

## 개발 환경 준비

1. Node.js `26.14.0`을 활성화하고 `node -v`로 확인한다. pnpm `12.28.0`을 설치/활성화하고 `pnpm -v`로 확인한다. 허용 범위는 root `package.json`에 선언되어 있다.
2. 저장소 루트에서 `pnpm install --frozen-lockfile`을 실행한다. 의존성 승인을 우회하지 않는다. 최초 일반 터미널 설치와 frozen 검증은 성공 보고되었지만 현재 환경에서 다시 실행하지 않았다.
3. 로컬 DB와 개발용 compose는 쓰지 않는다(2026-12-15 사용자 결정). DB가 필요하면 SSM 포트포워딩으로 공용 개발 DB(RDS)에 연결한 뒤 `pnpm dev`를 실행한다. `docker-compose.prod.yml`은 공용 DB에 마이그레이션을 실행하므로 로컬에서 쓰지 않는다.
4. 실행할 앱의 `.env.example`을 아래 위치로 복사해 값을 채운다. 비밀값은 예시·Git에 기록하지 않는다. 기능별 미확정값은 정책 담당자 확인 전 임의로 만들지 않는다.

   | 예시 파일                  | 로컬에서 만들 파일                 | 배포에서 값이 오는 곳                                                                  |
   | -------------------------- | ---------------------------------- | -------------------------------------------------------------------------------------- |
   | `apps/server/.env.example` | `apps/server/.env.development`     | SSM `/gilnyang/prod/server/` → `env/server.env`                                        |
   | `apps/web/.env.example`    | `apps/web/.env.local`              | 지도 키: GitHub Variable → Docker 빌드 인자. `NEXT_PUBLIC_SITE_URL`: Dockerfile 기본값 |
   | `apps/admin/.env.example`  | `apps/admin/.env.local`            | GitHub Variable → Docker 빌드 인자                                                     |
   | 루트 `.env.example`        | 만들지 않음(로컬은 compose 미사용) | EC2에서 `deploy.sh`가 `ECR`·`TAG`로 씀                                                 |

5. 앱 3개와 패키지 4개의 manifest·tsconfig는 초기화되었다. 아래 명령 중 `build`·`typecheck`는 실행을 확인했고, `lint`는 7개 workspace의 앱·패키지 코드를 검사하고, `test`는 `packages/shared`와 `apps/server`의 Vitest를 실행한다(`web`·`admin` 테스트는 추후 추가). 앱 화면과 API는 대부분 스텁이다.

## 명령

- 개발: `pnpm dev`
- 전체 빌드: `pnpm build`
- 검사: `pnpm lint`, `pnpm typecheck`, `pnpm test`
- 포맷 확인: `pnpm format:check`
- 포맷 수정: `pnpm format`은 저장소 전체를 변경하므로 승인 범위와 경로를 먼저 확인한다.
- 브랜치·커밋 규칙(2026-12-16 팀 결정): 브랜치는 `(접두사)/브랜치-주제`(영문 소문자·숫자·하이픈, 예: `feat/cat-feeding-spot`), 커밋은 `(접두사): 작업 내용`(예: `feat: 고양이 밥자리 관리`, 범위 표기 없음). 접두사는 `feat`·`fix`·`docs`·`refactor`·`test`·`chore`. 규칙에 맞지 않으면 커밋(`commit-msg`)과 푸시(`pre-push`)가 막히고 CI도 실패한다. 브랜치 이름은 `git branch -m <새 이름>`으로 바꾼다.
- 커밋 전 검사: `git commit` 때 husky가 lint-staged를 실행해 스테이징한 파일만 Prettier로 정리하고 ESLint로 검사한다(자동으로 못 고치는 오류는 커밋을 막는다). 처음 클론하거나 이 설정을 pull한 뒤 `pnpm install`을 한 번 해야 훅이 켜진다. 급할 때는 `git commit --no-verify`로 건너뛸 수 있지만 CI가 같은 검사를 다시 한다. VS Code 등 GUI에서 커밋할 때 `pnpm`을 찾지 못하면(nvm 등으로 Node를 관리할 때 흔함) `~/.config/husky/init.sh`에 PATH 설정을 넣는다(직접 확인하지 않은 안내).

Turbo/루트 명령은 하위 workspace의 같은 이름 script에 위임한다. 2026-12-15 기준 7개 workspace 모두 `package.json`이 채워졌고 `build`·`typecheck`는 Turbo로 실행된다(shared가 먼저 빌드됨). `lint` script는 7개 workspace 모두에 있고(`eslint .`), `test` script는 `packages/shared`와 `apps/server`(Vitest)에 있다(`web`·`admin`은 추후 추가). 루트 `lint:root`는 ESLint 설정 파일만 확인한다. 앱과 패키지를 초기화한 뒤 task graph와 개별 스크립트를 검증한다.

## 작업별 절차

- **앱/패키지 초기화:** 선택된 담당자가 기존 이름·기술 스택·공통 설정을 상속하고 실제 사용하는 의존성만 각 workspace에 선언한다. 내부 패키지는 `workspace:*`와 package exports로 연결한다. 경로 별칭은 앱 내부에만 둔다.
- **환경 변수:** DB 접속은 server `DATABASE_URL` 하나로 한다. 로컬은 SSM 터널로 연 공용 개발 DB 주소를, 배포 컨테이너는 SSM에서 만든 `env/server.env` 값을 쓴다. web/admin 브라우저 요청은 정책에 따라 같은 출처 상대 경로를 사용한다. `NEXT_PUBLIC_*`에는 공개 허용 값만 둔다.
- **Prisma (Prisma 8, 2026-12-11 결정):** 버전·근거는 [통합 설정 가이드](configuration.md)의 "Prisma 8 선정 기록"을 따른다. 계약 원본은 `apps/server/src/prisma/contract.prisma` 하나이며 ERD 및 소유권 규칙에 맞추고, 타 담당 모델 변경은 소유자와 협의한다. 명령은 server 패키지 기준으로 실행한다(`pnpm --filter @gilnyang/server <script>`; 레포 루트에서 `prisma`를 직접 실행하면 설정을 찾지 못한다).
  - 계약 수정 후: `prisma:contract:emit`으로 `contract.json`·`contract.d.ts`를 다시 만든다(직접 수정 금지). `build`에도 포함되어 있다. 두 생성물은 계약 원본과 함께 커밋한다.
  - 마이그레이션 작성: `prisma migration plan`으로 `migrations/app/`에 만들고 PR로 리뷰한다.
  - 운영 DB 반영: `prisma:db:migrate`(`prisma db migrate`)만 사용한다. 운영 DB에는 `prisma db update`나 DB 초기화·삭제를 사용하지 않는다. `prisma generate`·`migrate deploy`·`migrate dev`는 Prisma 8에 없다.
  - 현재 RDS(이름 prod, 인스턴스 1개)는 서비스 배포 전까지 실제 데이터가 없는 개발용 공용 DB다(2026-12-11 사용자 확인). 운영 DB 규칙은 배포로 실제 데이터가 들어가는 시점부터 적용한다. 공용 DB라서 한 사람의 `db update`가 다른 팀원의 미병합 스키마 변경을 덮을 수 있으므로, 개발 기간 중 `db update` 사용 방식은 팀 결정 전이다.
  - 서버 코드에서 DB 쓰기(2026-12-17): `PrismaModule`이 `@Global()`이라 `imports` 없이 `PrismaService`를 주입한다. 조회는 `this.prisma.db.orm.public.<모델>`, 트랜잭션은 `this.prisma.db.transaction(async (tx) => ...)`, `tx`를 받는 함수의 매개변수 타입은 `import type { Tx } from '.../common/transaction/transaction.types.js'`다. 로컬은 SSM 터널을 연 뒤 `.env.development`의 `DATABASE_URL`에 비밀번호와 터널 포트를 넣고 서버를 켜서 `DB 연결 성공` 로그로 확인한다(터널이 없으면 `DB 연결 실패`만 남기고 서버는 시작한다).
  - 시드(2026-12-17): `.env.development`에 `SEED_ADMIN_EMAIL`·`SEED_ADMIN_PASSWORD`를 넣고(커밋 금지) SSM 터널을 연 상태에서 `apps/server`에서 `pnpm seed`를 실행한다. 공용 개발 DB에 사용자 6명(집사 3·수호집사 2·정지 1)과 운영자 1명이 들어가며, 이미 있으면 건너뛴다. 실행 전에 팀에 알린다. 상세는 [통합 설정 가이드](configuration.md)의 "시드".
  - 마이그레이션 생성·적용의 세부 절차와 PostGIS 확장 등록은 A가 확정한 뒤 이 문서에 보완한다.
- **Swagger/Orval:** API 설계와 경로는 정책 06을 기준으로 한다. 서버 명세 생성, Orval 실행 script, 생성 위치·commit 방식은 앱 초기화 시 A와 결정한다. 생성 코드는 직접 수정하지 않고 원본 계약에서 다시 생성한다. **서버 쪽은 2026-12-20 확정:** `pnpm --filter @gilnyang/server openapi`가 사용자·어드민 Swagger JSON을 `packages/api/openapi/`에 만들고(커밋 대상), 개발 중 설명서 화면은 서버 실행 후 `/docs/user`·`/docs/admin`에서 본다(production에서는 열리지 않음). Orval은 2026-12-20 기본형을 만들었다: `pnpm --filter @gilnyang/api generate`가 JSON에서 `packages/api/src/generated/`(커밋 대상)를 만들고, 앱은 `@gilnyang/api/user`·`/user/zod`·`/admin`·`/admin/zod`에서 가져온다. 401 갱신 인터셉터 등은 후속이다. 상세는 [통합 설정 가이드](configuration.md)의 "Swagger 문서와 JSON 생성".
- **Git 협업:** 로컬 `main` 및 SHA-1 저장소는 초기화됐고 기존 커밋은 없다. 정책은 브랜치/커밋 이름 규칙을 아직 정하지 않았다. GitHub 원격 연결은 실행 환경 제약으로 미완료, 팀원 초대와 권한 설정도 후속이다. main 보호/PR/CI 원칙은 정책 05·08을 확인한다. 현재 `git add`, commit, push는 하지 않았다.

## 역할과 협업 계약

A~E 소유권은 [담당자 가이드](role-assignment.md), 상세 함수·테이블 계약은 정책 00 및 각 담당 정책을 따른다. 특히 타 담당 데이터는 소유 서비스 계약으로만 변경하고, 트랜잭션·권한·알림 발송 순서·Cron 동작을 각 파일에 재기술하지 말고 원문을 참조한다. A2 화면은 E, 승인/반려 처리는 D 서비스가 담당한다.

## 현재 상태와 미확정 사항

- 공통 개발 설정 STEP 02-1~02-8 작성 및 공통 도구 설치 검증은 완료. 최초 포맷 정리에서 승인된 46개 파일은 정리했고, 별도 보존한 정책/가이드 문서는 그대로 둔다.
- STEP 01-1~01-9 설정 및 공통 도구/frozen-lockfile 검증 완료. STEP 01-10은 로컬 저장소·ignore·정적 비밀검토까지 확인했으며, 원격·최초 commit/push는 미완료다.
- 도메인 기능 구현은 완료되지 않았다. 많은 TS/TSX 파일은 `export {}` 기반 스텁이며 폴더가 존재한다고 기능이 구현된 것은 아니다.
- 패키지 내용 구현, 앱 test scripts, Turbo 원격 캐시(보류, AGENTS.md), 실제 앱 코드로의 Docker 이미지 빌드와 compose 전체 실행(임시 코드로는 2026-12-11 통과), Prisma 정책 문서 개정, CI 세부 설정, 실제 OAuth 도메인·외부 서비스 키는 후속 결정/검증 항목이다.

## STEP별 검증 기록

| 단계            | 기록                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01-5            | Node.js `26.14.0`, pnpm `12.28.0`; engines 허용 범위는 각각 `>=26 <27`, `>=12 <13`. `.nvmrc`, `packageManager` 기준 적용.                                                                                                                                                                                                                                                                 |
| 01-6            | 루트 도구 버전은 [설정 가이드](configuration.md)의 선정 기록을 따른다. Next `16.5.1`, React/React DOM `19.3.1`; 앱별 runtime manifests에는 아직 선언하지 않았다.                                                                                                                                                                                                                          |
| 01-7            | Workspace glob `apps/*`, `packages/*`가 7개 경로를 인식한다. 실제 하위 package manifests는 `{}`이므로 workspace package names와 `workspace:*` 연결은 미검증이다.                                                                                                                                                                                                                          |
| 01-8            | Turbo `2.11.14`가 설정을 읽고 `envMode: strict` dry-run JSON을 반환했다. 당시 하위 scripts가 비어 있어 task graph 및 cache hit/miss는 미검증이었다(2026-12-15 로컬 캐시 검증 완료, 통합 설정 가이드).                                                                                                                                                                                     |
| 01-9            | 사용자 일반 macOS 터미널에서 `pnpm install` 성공, 178개 패키지 추가, 설치/peer/build script 승인 오류·경고 없음. `pnpm install --frozen-lockfile` 성공과 설치 링크 복구도 사용자 확인. Node, pnpm, Turbo, TypeScript, ESLint, Prettier 실행 버전은 root 선언값과 일치했다. Codex 실행 환경은 DNS/store 접근 문제가 관찰됐으며 정확한 원인은 미확정; 그 환경에서 설치를 재시도하지 않는다. |
| 02-1            | 루트 `tsconfig.base.json` 작성 완료. 앱별 tsconfig가 비어 있어 실제 TypeScript compile/typecheck는 미실행이다.                                                                                                                                                                                                                                                                            |
| 02-2            | ESLint 10 React 플러그인 대체 적용. 설정 로드, 대표 lint/`--print-config`, web/admin/server/ui/shared 및 Service Worker 적용 범위, Prettier 충돌 점검을 일반 터미널에서 확인했다. 전체 앱 구현 후 재검증한다.                                                                                                                                                                             |
| 02-3~02-8       | Prettier, ignore, EditorConfig, env examples, Git ignore, VS Code 공통 설정을 작성했다. 실제 저장소의 ignore 대상으로 17개 검사 통과. VS Code 확장 설치/저장 동작 및 실제 env 소비는 미검증이다.                                                                                                                                                                                          |
| 01-10 추가 정리 | 이 문서 정리 작업에서 정책/ERD 및 416개 코드 파일의 TS AST가 보존됐다. 최초 커밋/Push 전이며 `origin` 미등록, Docker Engine 미확인이다.                                                                                                                                                                                                                                                   |

이전 Codex 실행에서 발생한 DNS/store 문제나 초기에 실패했던 설치 검사는 현재 완료 상태와 구분한다. 일반 터미널의 후속 설치 및 frozen 결과가 최신이며, 당시 오류의 원인은 확정하지 않았다.
