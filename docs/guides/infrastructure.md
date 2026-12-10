# 인프라 및 배포 현황

## 기준과 담당

인프라 작업은 E 담당이며 정책 05와 배포 정책 [08](../policies/08_배포_인프라.md)이 기준이다. 정책 원문에 없는 리소스·서비스·권한은 생성하거나 확정하지 않는다. 이 문서는 작업 현황의 안내이며 정책을 축약해 대체하지 않는다.

## 구성 방향

- **Docker / Compose:** Docker Desktop 설치는 확인됐지만 Docker Engine의 실제 동작은 미확인이다. 루트에 Compose 파일과 앱별 Dockerfile 작업 영역이 있으나 실행 가능한 이미지·서비스 연결은 아직 구축 및 검증되지 않았다. DB URL 주입, 서비스 간 주소, 개발/운영 환경 분리는 후속 구현에서 정책과 예시 환경변수 파일을 기준으로 연결한다. Docker image pull, 컨테이너 실행은 이 정리 단계에서 하지 않았다.
- **AWS:** 배포 정책은 EC2 한 대와 Docker Compose 구성을 기준으로 설명한다. 실제 리소스 생성은 이루어지지 않았다. IAM Role로 런타임 자격을 제공하고 GitHub Actions OIDC를 검토하며 장기 Access Key를 운영 환경변수로 두지 않는다.
- **비밀 관리:** 운영 비밀은 SSM Parameter Store의 SecureString을 사용한다. 파라미터 경로·IAM 최소 권한은 인프라 구성 시 확정한다. 로컬 `.aws/credentials`는 저장소에 포함하지 않는다.
- **저장소/네트워크:** 공개·비공개 이미지 저장, 보안 그룹, Cloudflare DNS/TLS 및 Nginx 설정은 정책의 계획을 따르며 실제 계정·도메인·리소스는 아직 연결하지 않았다.
- **배포 자동화:** GitHub Actions, CI/CD, CODEOWNERS, 배포 승인, main 보호는 정책의 제안과 확정 범위를 구분한다. Workflow 및 브랜치 보호 설정은 아직 작성/검증되지 않았다. main 직푸시 금지·PR 리뷰 등 정책상 확정된 보호 원칙은 유지한다.
- **로그·모니터링·백업:** 정책 08의 제안 및 미결정 항목을 그대로 보류한다. 구성 완료로 표시하지 않는다.

## 환경별 설정 구분

루트 `.env.example`은 Docker Compose 변수 치환 템플릿이다. Compose가 읽은 값이 컨테이너에 자동 전달되는 것은 아니므로 Compose 서비스에서 명시 연결해야 한다. `apps/server/.env.example`은 서버 런타임 변수 후보를, web/admin 예시는 공개 가능한 지도 키 후보를 기록한다. 실제 `.env`는 Git 제외 대상이고 비밀을 문서·이미지·로그에 넣지 않는다. 개발 DB 자격 증명과 `DATABASE_URL` 중복, URL 특수문자 인코딩, 운영 DB가 RDS인지 EC2 PostgreSQL인지는 미확정이다.

## 후속 구현 및 검증

1. E/A가 Docker 서비스·런타임 환경 전달과 서버 직접 실행 구성을 합의한다.
2. Docker Engine을 확인하고 로컬 Compose를 별도 승인된 단계에서 실행한다.
3. AWS 리소스, IAM Role/OIDC, SSM 경로·정책을 설계·승인한 뒤 실제 적용한다.
4. Cloudflare 도메인, TLS/Nginx 및 공개·비공개 자산 접근을 정책 테스트와 함께 검증한다.
5. GitHub Actions CI/CD와 CODEOWNERS/branch protection의 미결정 사항을 확인하고, CI에서 Node `26.14.0`과 pnpm `12.28.0`을 맞춘다.
6. 로그·모니터링·백업·복구를 배포 전 확인한다.

이 단계에서는 AWS 리소스 생성, Docker 실행, 원격 연결, workflow, 권한 또는 네트워크 변경을 수행하지 않았다.
