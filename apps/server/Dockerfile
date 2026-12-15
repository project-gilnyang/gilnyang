# syntax=docker/dockerfile:1
# ══════════════════════════════════════════════════════════════
# 👤 담당: E — 운영 컨테이너 1개
# 📍 이 파일: apps/server/Dockerfile
# 🔨 상태: 구현 전 상세 가이드 — 아래 순서대로 구현해 주세요.
# ══════════════════════════════════════════════════════════════
#
# 🧭 이 파일이 하는 일 — 운영 컨테이너 1개.
# 🔗 협력 및 연결 — jest.config.ts, package.json, prisma.config.ts, tsconfig.json. (같은 폴더 후보이며 실제 import는 필요한 것만)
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

ARG NODE_VERSION=26.14.0
FROM node:${NODE_VERSION}-slim AS base
ARG PNPM_VERSION=12.28.0
ARG TURBO_VERSION=2.11.14
RUN npm install --global pnpm@${PNPM_VERSION} turbo@${TURBO_VERSION}
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
WORKDIR /app

# ── 1단계: 잘라 내기 ───────────────────────────────────────
FROM base AS pruner
COPY . .
RUN turbo prune @gilnyang/server --docker

# ── 2단계: 설치와 빌드 ─────────────────────────────────────
FROM base AS builder
# Prisma 8은 쿼리 엔진 바이너리 없이 pg 드라이버(JS)를 써서 openssl 설치가 필요 없어요
COPY --from=pruner /app/out/json/ .
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=pruner /app/out/pnpm-workspace.yaml ./pnpm-workspace.yaml
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile
COPY --from=pruner /app/out/full/ .
# 루트 공통 TS 설정: turbo prune --docker 결과에 포함되지 않아 따로 복사해요 (server tsconfig가 extends)
COPY --from=pruner /app/tsconfig.base.json ./tsconfig.base.json
# 빌드: server의 build 스크립트가 prisma contract emit(contract.json·contract.d.ts 생성) 후 nest build를 실행해요
RUN pnpm turbo run build --filter=@gilnyang/server

# ── 3단계: 운영 의존성만 설치 ──────────────────────────────
FROM base AS prod-deps
COPY --from=pruner /app/out/json/ .
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=pruner /app/out/pnpm-workspace.yaml ./pnpm-workspace.yaml
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --prod

# ── 4단계: 실행 이미지 ─────────────────────────────────────
FROM base AS runner
ENV NODE_ENV=production
RUN groupadd --system --gid 1001 nodejs \
 && useradd  --system --uid 1001 --gid nodejs app
COPY --from=prod-deps --chown=app:nodejs /app/ ./
# 빌드 결과물 (앱 + 빌드가 필요한 공용 패키지)
# src에서 import한 contract.json은 nest build(tsc)가 dist로 함께 내보내요
COPY --from=builder --chown=app:nodejs /app/apps/server/dist ./apps/server/dist
# migrate 서비스의 prisma db migrate가 읽는 파일 (Prisma 8 표준 구조, prisma.config.ts 경로와 같아야 해요)
#   설정 · contract 원본과 산출물(src/prisma) · 마이그레이션(migrations)
COPY --from=builder --chown=app:nodejs /app/apps/server/prisma.config.ts ./apps/server/prisma.config.ts
COPY --from=builder --chown=app:nodejs /app/apps/server/src/prisma ./apps/server/src/prisma
COPY --from=builder --chown=app:nodejs /app/apps/server/migrations ./apps/server/migrations
# 공용 패키지 @gilnyang/shared의 빌드 결과물 (server가 import해요)
#   prod-deps 단계가 node_modules 연결과 package.json을 만들고, 실제 코드(dist)는 여기서 복사해요
COPY --from=builder --chown=app:nodejs /app/packages/shared/dist ./packages/shared/dist
RUN mkdir -p /app/certs && chmod 755 /app/certs
ADD --chmod=644 https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem /app/certs/rds-global-bundle.pem
USER app
EXPOSE 4000
CMD ["node", "apps/server/dist/main.js"]
