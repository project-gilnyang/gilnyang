# 인프라 및 배포 현황

## 기준과 담당

인프라 작업은 E 담당이며 정책 05와 배포 정책 [08](../policies/08_배포_인프라.md)이 기준이다. 정책 원문에 없는 리소스·서비스·권한은 생성하거나 확정하지 않는다. 이 문서는 작업 현황의 안내이며 정책을 축약해 대체하지 않는다.

## 구성 방향

- **Docker / Compose:** Docker Engine 동작은 2026-12-11 `docker version`(Server 29.10.1)으로 확인했다. 다음이 작성되었으나 **이미지 빌드와 컨테이너 실행은 검증하지 않았다.**
  - `apps/{web,admin,server}/Dockerfile`: `node:26.14.0-slim`, `turbo prune --docker` 멀티 스테이지, root가 아닌 사용자. web·admin은 Next `standalone`, server는 운영 의존성만 설치하고 `dist/main.js`를 실행한다. `# syntax=docker/dockerfile:1`은 파일 1행에 둔다(Docker가 1행에서만 인식).
  - server 이미지는 Prisma 8 기준이다. 엔진 바이너리가 없어 openssl을 설치하지 않고, `build` 스크립트가 `prisma contract emit` 후 빌드하며, 실행 이미지에 `prisma.config.ts`·`src/prisma`·`migrations`를 포함한다.
  - `docker-compose.yml`(공통: proxy·web·admin·migrate·server, `TZ=UTC`, healthcheck, server 외부 포트 없음·1개)과 `docker-compose.prod.yml`(ECR 이미지, `env/*.env`, 메모리 한도, CloudWatch 로그). `migrate` 서비스는 `prisma db migrate`를 1회 실행하고 성공해야 server가 시작된다(방식은 제안 단계).
  - `infra/nginx/`(`gilnyang.com`·`admin.gilnyang.com`, Cloudflare 실제 IP 설정), 루트 `.dockerignore`.
  - 기본 `docker-compose.yml` 문법은 `docker compose config`로 확인했다. prod 병합 검사는 `env/server.env`가 없어 로컬에서 실패하며 이는 정상이다(EC2에서 생성).
  - web·admin `next.config.ts`의 rewrites는 compose 내부 주소(`http://server:4000`)라 Docker 밖 `pnpm dev`에서는 API 연결이 되지 않는다. 로컬 개발용 대응은 미정이다.
- **AWS:** 배포 정책은 EC2 한 대와 Docker Compose 구성을 기준으로 설명한다. 실제 리소스 생성은 이루어지지 않았다. IAM Role로 런타임 자격을 제공하고 GitHub Actions OIDC를 검토하며 장기 Access Key를 운영 환경변수로 두지 않는다.
- **비밀 관리:** 운영 비밀은 SSM Parameter Store의 SecureString을 사용한다. 파라미터 경로·IAM 최소 권한은 인프라 구성 시 확정한다. 로컬 `.aws/credentials`는 저장소에 포함하지 않는다.
- **저장소/네트워크:** 공개·비공개 이미지 저장, 보안 그룹, Cloudflare DNS/TLS 및 Nginx 설정은 정책의 계획을 따르며 실제 계정·도메인·리소스는 아직 연결하지 않았다.
- **배포 자동화:** GitHub Actions, CI/CD, CODEOWNERS, 배포 승인, main 보호는 정책의 제안과 확정 범위를 구분한다. Workflow 및 브랜치 보호 설정은 아직 작성/검증되지 않았다. main 직푸시 금지·PR 리뷰 등 정책상 확정된 보호 원칙은 유지한다.
- **로그·모니터링·백업:** 정책 08의 제안 및 미결정 항목을 그대로 보류한다. 구성 완료로 표시하지 않는다.

## 환경별 설정 구분

루트 `.env.example`은 Docker Compose 변수 치환 템플릿이다. Compose가 읽은 값이 컨테이너에 자동 전달되는 것은 아니므로 Compose 서비스에서 명시 연결해야 한다. `apps/server/.env.example`은 서버 런타임 변수 후보를, web/admin 예시는 공개 가능한 지도 키 후보를 기록한다. 실제 `.env`는 Git 제외 대상이고 비밀을 문서·이미지·로그에 넣지 않는다. DB는 현재 RDS 인스턴스 하나(이름 prod)이며, 서비스 배포 전까지 실제 데이터가 없는 개발용 공용 DB로 쓰고 팀원은 로컬에서 SSM 포트포워딩으로 접속한다(2026-12-11 사용자 확인). 포트포워딩 접속은 주소가 `localhost`라 RDS 인증서 호스트명과 맞지 않으므로 `sslmode=require`(현재 `pg`에서 `verify-full`로 처리)가 실패할 수 있어 `sslmode=no-verify` 후보를 검토 중이며, EC2 컨테이너 접속의 `verify-full`+RDS CA 번들 적용은 배포 단계에서 정한다(둘 다 미결정·미검증). `DATABASE_URL` 중복, URL 특수문자 인코딩은 미확정이다.

## 후속 구현 및 검증

1. E/A가 Docker 서비스·런타임 환경 전달과 서버 직접 실행 구성을 합의한다.
2. Docker Engine을 확인하고 로컬 Compose를 별도 승인된 단계에서 실행한다.
3. AWS 리소스, IAM Role/OIDC, SSM 경로·정책을 설계·승인한 뒤 실제 적용한다.
4. Cloudflare 도메인, TLS/Nginx 및 공개·비공개 자산 접근을 정책 테스트와 함께 검증한다.
5. GitHub Actions CI/CD와 CODEOWNERS/branch protection의 미결정 사항을 확인하고, CI에서 Node `26.14.0`과 pnpm `12.28.0`을 맞춘다.
6. 로그·모니터링·백업·복구를 배포 전 확인한다.

이 단계에서는 AWS 리소스 생성, Docker 실행, 원격 연결, workflow, 권한 또는 네트워크 변경을 수행하지 않았다.
