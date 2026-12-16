# syntax=docker/dockerfile:1
# ══════════════════════════════════════════════════════════════
# 👤 담당: E — 운영 컨테이너 1개
# 📍 이 파일: apps/server/Dockerfile
# 🔨 상태: 구현 전 상세 가이드 — 아래 순서대로 구현해 주세요.
# ══════════════════════════════════════════════════════════════
#
# 🧭 이 파일이 하는 일 — 운영 컨테이너 1개.
# 🔗 협력 및 연결 — package.json, prisma.config.ts, tsconfig.json. (같은 폴더 후보이며 실제 import는 필요한 것만)
# 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
#
# 💡 구현 순서 (구현 방법 제안; 정책과 충돌하면 정책 우선)
#    1. 모노레포 루트 빌드 컨텍스트와 workspace 의존성을 확인하고 빌드/실행 단계를 분리. 비밀값을 이미지에 넣지 말고 런타임에 주입.
#
# 🏁 완료 판정
#    · 개발 환경에서 설정 검증 후 운영 적용
#    · 실패 시 로그·종료 코드·비밀값 노출 여부 확인
#
# ⚠️ 기존 계약 및 주의사항은 아래 원래 주석을 함께 확인해요. 미확정 경로·props·버전은 팀 확인 후 결정해요.
#
# 파일: apps/server/Dockerfile
# 담당: E | 상태: 구현 전 지침 스텁
# 최신 R&R: 인프라 · CI · 공통 UI · 공지 · 초대 코드 · 어드민 셸 · A2/A4/A7
# 역할: 운영 컨테이너 1개
# 기준: docs/policies/00 및 담당별 01~05, API 06, 기술 07, 배포 08, ERD.
# TODO: 아래 지침을 구현하고 담당자 리뷰 및 테스트를 완료할 것.
# 정책 확인 후 구현. 현재 실행용 설정 아님.

# 이 Dockerfile은 "여러 단계(stage)"로 나뉘어 있어요. 앞 단계에서 설치·빌드하고,
# 마지막 단계에는 실행에 필요한 파일만 복사해서 이미지를 가볍게 만들어요.
# 빌드할 때 Docker에 넘기는 폴더는 레포 루트예요 (docker build -f apps/server/Dockerfile .)

# ── 공통 바탕 ──────────────────────────────────────────────
# ARG: 빌드할 때만 쓰는 변수. 기본값은 Node 26.14.0 (.nvmrc와 같게)
ARG NODE_VERSION=26.14.0
# Node가 설치된 가벼운 Debian 이미지에서 시작하고, 이 단계에 "base"라는 이름을 붙여요
FROM node:${NODE_VERSION}-slim AS base
# 설치할 pnpm 버전 (루트 package.json의 packageManager와 같게)
ARG PNPM_VERSION=12.28.0
# 설치할 turbo 버전
ARG TURBO_VERSION=2.11.14
# Node 26에는 Corepack이 없어서 npm으로 pnpm과 turbo를 전역 설치해요
RUN npm install --global pnpm@${PNPM_VERSION} turbo@${TURBO_VERSION}
# pnpm이 쓰는 폴더 위치
ENV PNPM_HOME=/pnpm
# 그 폴더의 실행 파일을 명령어로 바로 쓸 수 있게 PATH에 추가
ENV PATH=$PNPM_HOME:$PATH
# 이후 명령은 컨테이너 안의 /app 폴더에서 실행
WORKDIR /app

# ── 1단계: 잘라 내기 ───────────────────────────────────────
# base에서 이어서 "pruner" 단계를 만들어요
FROM base AS pruner
# 레포 전체를 복사 (.dockerignore에 적힌 node_modules·.git 등은 빠져요)
COPY . .
# turbo prune: server와 server가 쓰는 패키지(shared)만 out/ 폴더에 골라 담아요
#   out/json = package.json들(설치용), out/full = 소스 전체, out/pnpm-lock.yaml = 잘라 낸 잠금 파일
RUN turbo prune @gilnyang/server --docker

# ── 2단계: 설치와 빌드 ─────────────────────────────────────
# base에서 새로 시작하는 "builder" 단계
FROM base AS builder
# Prisma 8은 쿼리 엔진 바이너리 없이 pg 드라이버(JS)를 써서 openssl 설치가 필요 없어요
# package.json들만 먼저 복사 → 소스가 바뀌어도 설치 단계 캐시를 다시 쓸 수 있어요
COPY --from=pruner /app/out/json/ .
# 잘라 낸 잠금 파일 (설치할 정확한 버전 목록)
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
# workspace 설정 (apps/*, packages/* 목록과 설치 규칙)
COPY --from=pruner /app/out/pnpm-workspace.yaml ./pnpm-workspace.yaml
# 빌드에 필요한 개발용 도구까지 모두 설치. --mount=type=cache는 내려받은 패키지를 빌드 사이에 재사용,
# --frozen-lockfile은 잠금 파일과 다르면 설치를 멈춰요
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile
# 소스 전체 복사
COPY --from=pruner /app/out/full/ .
# 루트 공통 TS 설정: turbo prune --docker 결과에 포함되지 않아 따로 복사해요 (server tsconfig가 extends)
COPY --from=pruner /app/tsconfig.base.json ./tsconfig.base.json
# 빌드: server의 build 스크립트가 prisma contract emit(contract.json·contract.d.ts 생성) 후 nest build를 실행해요
RUN pnpm turbo run build --filter=@gilnyang/server

# ── 3단계: 운영 의존성만 설치 ──────────────────────────────
# 빌드 도구(TypeScript 등)를 뺀 "실행에 필요한 패키지만" 따로 설치하는 단계
FROM base AS prod-deps
# package.json들
COPY --from=pruner /app/out/json/ .
# 잠금 파일
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
# workspace 설정
COPY --from=pruner /app/out/pnpm-workspace.yaml ./pnpm-workspace.yaml
# --prod: devDependencies를 빼고 dependencies만 설치 → 최종 이미지가 작아져요
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --prod

# ── 4단계: 실행 이미지 ─────────────────────────────────────
# base에서 시작 (migrate 서비스가 pnpm으로 prisma 명령을 실행해야 해서 pnpm이 있는 base를 써요)
FROM base AS runner
# 운영 모드로 실행
ENV NODE_ENV=production
# root가 아닌 사용자로 실행 (해킹당해도 권한이 작게): nodejs 그룹과 app 사용자를 만들어요
RUN groupadd --system --gid 1001 nodejs \
 && useradd  --system --uid 1001 --gid nodejs app
# 3단계에서 설치한 운영 의존성(node_modules)과 package.json들을 통째로 복사 (주인은 app)
COPY --from=prod-deps --chown=app:nodejs /app/ ./
# 빌드 결과물 (앱 + 빌드가 필요한 공용 패키지)
# src에서 import한 contract.json은 nest build(tsc)가 dist로 함께 내보내요
COPY --from=builder --chown=app:nodejs /app/apps/server/dist ./apps/server/dist
# migrate 서비스의 prisma db migrate가 읽는 파일 (Prisma 8 표준 구조, prisma.config.ts 경로와 같아야 해요)
#   설정 · contract 원본과 산출물(src/prisma) · 마이그레이션(migrations)
# Prisma 설정 파일
COPY --from=builder --chown=app:nodejs /app/apps/server/prisma.config.ts ./apps/server/prisma.config.ts
# DB 계약 원본(contract.prisma)과 생성 파일
COPY --from=builder --chown=app:nodejs /app/apps/server/src/prisma ./apps/server/src/prisma
# DB에 적용할 마이그레이션 파일들
COPY --from=builder --chown=app:nodejs /app/apps/server/migrations ./apps/server/migrations
# 공용 패키지 @gilnyang/shared의 빌드 결과물 (server가 import해요)
#   prod-deps 단계가 node_modules 연결과 package.json을 만들고, 실제 코드(dist)는 여기서 복사해요
COPY --from=builder --chown=app:nodejs /app/packages/shared/dist ./packages/shared/dist
# 인증서를 둘 폴더를 만들고 누구나 읽을 수 있게 권한 설정
RUN mkdir -p /app/certs && chmod 755 /app/certs
# AWS가 공개한 RDS 루트 인증서를 내려받아요. DB에 TLS로 접속할 때 진짜 RDS인지 확인하는 데 써요
ADD --chmod=644 https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem /app/certs/rds-global-bundle.pem
# 여기부터는 root가 아닌 app 사용자로 실행
USER app
# 이 컨테이너가 4000 포트를 쓴다는 표시 (문서 역할. 외부 공개는 하지 않아요)
EXPOSE 4000
# 컨테이너가 시작될 때 실행할 명령: 빌드된 NestJS 서버 실행 (migrate 서비스는 compose의 command로 바꿔 실행)
CMD ["node", "apps/server/dist/main.js"]
