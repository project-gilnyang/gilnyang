# 인프라 및 배포 현황

## 기준과 담당

인프라 작업은 E 담당이며 정책 05와 배포 정책 [08](../policies/08_배포_인프라.md)이 기준이다. 정책 원문에 없는 리소스·서비스·권한은 생성하거나 확정하지 않는다. 이 문서는 작업 현황의 안내이며 정책을 축약해 대체하지 않는다.

## 구성 방향

- **Docker / Compose:** Docker Engine 동작은 2026-12-11 `docker version`(Server 29.10.1)으로 확인했다. 다음이 작성되었다. 2026-12-11 가이드 15(Docker 첫 빌드 검증)에 따라 빈 틀 화면·서버 파일을 **임시 코드로 채운 상태에서** web·admin·server 이미지 빌드, `docker run` 헬스 체크(web·admin `/healthz`, server `/health`) 응답, `--platform linux/amd64` 빌드가 모두 통과했다(사용자 실행). compose 전체 실행(`migrate`·nginx·`.prod.yml` 병합)은 2026-12-14 첫 EC2 배포로 확인했다. 실제 앱 기능 코드로의 빌드·배포는 미검증이다. 로컬 이미지 크기는 web·admin 약 430MB(앱 약 40MB, 나머지 Node slim 기본 이미지), server 약 1.49GB(전역 pnpm·turbo 약 187MB, `node_modules` 약 670MB 중 대부분 `prisma` CLI 의존성)이며, server 실행 단계 경량화와 migrate 이미지 분리는 후보로 남긴다.
  - 2026-12-21에 [Node.js 보안 업데이트](configuration.md)에 따라 기본 이미지를 변경했다. 아래 기존 빌드 기록은 변경 전 결과이며 새 이미지 빌드는 미검증이다.
  - `apps/{web,admin,server}/Dockerfile`: `node:26.15.1-slim`, `turbo prune --docker` 멀티 스테이지, root가 아닌 사용자. web·admin은 Next `standalone`, server는 운영 의존성만 설치하고 `dist/main.js`를 실행한다. `# syntax=docker/dockerfile:1`은 파일 1행에 둔다(Docker가 1행에서만 인식). `turbo prune --docker` 결과(`out/full`)에는 루트 `tsconfig.base.json`이 포함되지 않아(`globalDependencies`에 있어도 동일) builder 단계에서 pruner로부터 따로 복사한다. 2026-12-11 web `docker build`가 `extends: "../../tsconfig.base.json" doesn't resolve correctly`로 실패해 세 Dockerfile에 추가했고, prune 결과에 파일을 넣으면 web·server tsconfig `extends`가 해석됨을 `tsc --showConfig`로 확인했다. 이후 사용자 실행으로 web 이미지 빌드가 통과했다. admin 빌드는 `pnpm install --frozen-lockfile`이 `ERR_PNPM_PACKAGE_MANAGER_NO_IMPORTER`(lockfile에 `apps/web` 없음)로 실패했다. 원인은 로컬에서 `turbo prune`을 실행하고 남은 레포 루트 `out/` 폴더가 빌드 컨텍스트에 들어가, 컨테이너 안의 prune이 기존 `out/`(web) 위에 admin을 덧붙인 것이다(`turbo prune`은 `out/`을 비우지 않는다). `.dockerignore`에 `out`을 추가했고, 같은 컨텍스트 구성에서 `out/`이 없으면 admin prune 결과에 admin만 들어감을 확인했다. 로컬에서 prune을 실행했다면 `out/`을 지운다. 두 수정 후 세 이미지 빌드가 통과했다.
  - server 이미지는 Prisma 8 기준이다. 엔진 바이너리가 없어 openssl을 설치하지 않고, `build` 스크립트가 `prisma contract emit` 후 빌드하며, 실행 이미지에 `prisma.config.ts`·`src/prisma`·`migrations`를 포함한다.
  - `docker-compose.yml`(공통: proxy·web·admin·migrate·server, `TZ=UTC`, healthcheck, server 외부 포트 없음·1개)과 `docker-compose.prod.yml`(ECR 이미지, `env/*.env`, 메모리 한도, CloudWatch 로그). `migrate` 서비스는 `prisma db migrate`를 1회 실행하고 성공해야 server가 시작된다(방식은 제안 단계).
  - `infra/nginx/`(`gilnyang.com`·`admin.gilnyang.com`, Cloudflare 실제 IP 설정), 루트 `.dockerignore`.
  - 기본 `docker-compose.yml` 문법은 `docker compose config`로 확인했다. prod 병합 검사는 `env/server.env`가 없어 로컬에서 실패하며 이는 정상이다(EC2에서 생성).
  - web·admin `next.config.ts`의 rewrites 목적지는 `NODE_ENV`로 나눈다(2026-12-11 사용자 요청). `next dev`(`development`)는 `http://localhost:4000`, `next build`(Docker 포함, `production`)는 compose 내부 주소 `http://server:4000`이다. rewrites는 빌드 때 고정되므로 이미지에는 항상 `server:4000`이 들어간다. Next 설정 로더로 두 모드의 목적지(web `/api/v1`, admin `/api/admin/v1`)와 web·admin typecheck를 확인했으며, 실제 로컬 dev에서 API 호출은 서버 구현 후 검증한다. 로컬 dev는 server가 4000번 포트로 떠 있어야 한다(루트 `pnpm dev`가 세 앱을 함께 실행). 파일 담당은 A이므로 A 확인이 필요하다.
- **AWS:** 배포 정책은 EC2 한 대와 Docker Compose 구성을 기준으로 설명한다. 2026-12-14 기준 EC2(t3.small, 탄력적 IP), RDS, ECR 저장소 3개, 배포 묶음용 S3 버킷, GitHub Actions OIDC 배포 역할이 만들어져 배포에 쓰이고 있다. 이 리소스들은 별도 저장소의 Pulumi 코드로 import되어 있으며, 코드와 실제 설정의 차이는 루트 `AGENTS.md`의 Pulumi 항목을 따른다. IAM Role로 런타임 자격을 제공하고 장기 Access Key를 운영 환경변수로 두지 않는다.
- **비밀 관리:** 운영 비밀은 SSM Parameter Store의 SecureString을 사용한다. 경로는 `/gilnyang/prod/server/<변수 이름>`(서버 환경변수)과 `/gilnyang/prod/proxy/origin_pem`·`origin_key`(Cloudflare Origin 인증서)이며, 배포 때 `deploy.sh`가 읽는다. 로컬 `.aws/credentials`는 저장소에 포함하지 않는다.
- **저장소/네트워크:** 공개·비공개 이미지 저장, 보안 그룹, Cloudflare DNS/TLS 및 Nginx 설정은 정책의 계획을 따른다. 2026-12-14 `gilnyang.com`·`admin.gilnyang.com`을 Cloudflare 프록시로 EC2에 연결했고, EC2 보안 그룹 인바운드는 Cloudflare IPv4 대역의 443만 허용한다. admin의 Cloudflare Access와 `img.gilnyang.com` 연결은 확인되지 않았다.
- **배포 자동화:** GitHub Actions, CI/CD, CODEOWNERS, 배포 승인, main 보호는 정책의 제안과 확정 범위를 구분한다. CI·CD Workflow는 작성되어 2026-12-14 첫 EC2 배포까지 성공했다(흐름과 주의점은 루트 `AGENTS.md`의 CI/CD 항목). CODEOWNERS와 배포 승인자는 확정하지 않았다. main 직푸시 금지·PR 리뷰 등 정책상 확정된 보호 원칙은 유지한다.
- **로그·모니터링·백업:** 정책 08의 제안 및 미결정 항목을 그대로 보류한다. 구성 완료로 표시하지 않는다.

## 환경별 설정 구분

루트 `.env.example`은 Docker Compose 변수 치환 템플릿이며 현재 변수는 `ECR`·`TAG`뿐이다. 실제 루트 `.env`는 EC2에서 `deploy.sh`가 배포 때마다 쓰고, 로컬 개발에는 필요 없다(2026-12-16 정리). Compose가 읽은 값이 컨테이너에 자동 전달되는 것은 아니므로 Compose 서비스에서 명시 연결해야 한다. `apps/server/.env.example`은 서버 런타임 변수 후보를, web/admin 예시는 공개 가능한 지도 키 후보를 기록한다. 실제 `.env`는 Git 제외 대상이고 비밀을 문서·이미지·로그에 넣지 않는다. DB는 현재 RDS 인스턴스 하나(이름 prod)이며, 실제 서비스 데이터가 들어가기 전까지 개발용 공용 DB로 쓰고 팀원은 로컬에서 SSM 포트포워딩으로 접속한다(2026-12-11 사용자 확인). 포트포워딩 접속은 주소가 `localhost`라 RDS 인증서 호스트명과 맞지 않으므로 `sslmode=require`(현재 `pg`에서 `verify-full`로 처리)가 실패할 수 있어 로컬 접속은 `sslmode=no-verify`를 쓴다(2026-12-16 사용자 확인: SSM 포트포워딩 구간이 이미 암호화되어 인증서 이름 확인을 생략하며, DB 연결 자체는 계속 암호화된다), EC2 컨테이너 접속은 `verify-full`+RDS CA 번들로 정했다(2026-12-14 팀 결정). CA 번들은 server 이미지의 `/app/certs/rds-global-bundle.pem`에 있고, 첫 배포에서 `migrate`의 DB 접속이 성공했다. `DATABASE_URL` 중복, URL 특수문자 인코딩은 미확정이다.

## 후속 구현 및 검증

1. admin에 Cloudflare Access 또는 로그인 확인을 적용한다(실제 화면 배포 전).
2. 공개·비공개 이미지 접근과 `img.gilnyang.com` 연결을 정책 테스트와 함께 검증한다.
3. 되돌리기(CD 수동 실행의 `tag` 입력, `rollback.sh`)를 한 번 시험한다.
4. CODEOWNERS·배포 승인자 등 미결정 사항을 확인한다.
5. 로그·모니터링·백업·복구를 실제 서비스 시작 전에 확인한다.
