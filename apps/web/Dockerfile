# syntax=docker/dockerfile:1
# ══════════════════════════════════════════════════════════════
# 👤 담당: E — Dockerfile
# 📍 이 파일: apps/web/Dockerfile
# 🔨 상태: 구현 전 상세 가이드 — 아래 순서대로 구현해 주세요.
# ══════════════════════════════════════════════════════════════
#
# 🧭 이 파일이 하는 일 — Dockerfile.
# 🔗 협력 및 연결 — .env.example, next.config.ts, package.json, tsconfig.json. (같은 폴더 후보이며 실제 import는 필요한 것만)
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
# 파일: apps/web/Dockerfile
# 담당: E | 상태: 구현 전 지침 스텁
# 최신 R&R: 인프라 · CI · 공통 UI · 공지 · 초대 코드 · 어드민 셸 · A2/A4/A7
# 역할: Dockerfile
# 기준: docs/policies/00 및 담당별 01~05, API 06, 기술 07, 배포 08, ERD.
# TODO: 아래 지침을 구현하고 담당자 리뷰 및 테스트를 완료할 것.
# Next.js 16, vanilla-extract, transpilePackages, same-origin rewrites. 비밀값 커밋 금지.

# ── 공통 바탕 ──────────────────────────────────────────────
# 이 Dockerfile은 "여러 단계(stage)"로 나뉘어 있어요. 앞 단계에서 설치·빌드하고,
# 마지막 단계에는 실행에 필요한 파일만 복사해서 이미지를 가볍게 만들어요.
# 빌드할 때 Docker에 넘기는 폴더는 레포 루트예요 (docker build -f apps/web/Dockerfile .)
# 버전은 레포 기준이에요: .nvmrc(Node) · 루트 package.json의 packageManager(pnpm) · turbo
# ARG: 빌드할 때만 쓰는 변수. 기본값은 Node 26.15.1
ARG NODE_VERSION=26.15.1
# Node가 설치된 가벼운 Debian 이미지에서 시작하고, 이 단계에 "base"라는 이름을 붙여요
FROM node:${NODE_VERSION}-slim AS base
# 설치할 pnpm 버전
ARG PNPM_VERSION=12.28.0
# 설치할 turbo 버전
ARG TURBO_VERSION=2.11.14
# Node 26에는 Corepack이 기본 포함되지 않아서 npm으로 pnpm과 turbo를 전역 설치해요
RUN npm install --global pnpm@${PNPM_VERSION} turbo@${TURBO_VERSION}
# ENV: 이미지 안에서 계속 유지되는 환경변수. pnpm이 쓰는 폴더 위치
ENV PNPM_HOME=/pnpm
# 그 폴더의 실행 파일을 명령어로 바로 쓸 수 있게 PATH에 추가
ENV PATH=$PNPM_HOME:$PATH
# 이후 명령은 컨테이너 안의 /app 폴더에서 실행 (없으면 만들어요)
WORKDIR /app

# ── 1단계: 이 앱에 필요한 부분만 잘라 내기 ─────────────────
# base에서 이어서 "pruner" 단계를 만들어요
FROM base AS pruner
# 레포 전체를 복사 (.dockerignore에 적힌 node_modules·.git 등은 빠져요)
COPY . .
# turbo prune: web 앱과 그 앱이 쓰는 패키지만 out/ 폴더에 골라 담아요
#   out/json = package.json들(설치용), out/full = 소스 전체, out/pnpm-lock.yaml = 잘라 낸 잠금 파일
RUN turbo prune @gilnyang/web --docker

# ── 2단계: 설치와 빌드 ─────────────────────────────────────
# base에서 새로 시작하는 "builder" 단계 (pruner의 결과만 골라 가져와요)
FROM base AS builder
# (a) package.json들과 lock 파일만 먼저 복사 → 소스가 바뀌어도 설치 단계 캐시 유지
COPY --from=pruner /app/out/json/ .
# 잘라 낸 잠금 파일 (설치할 정확한 버전 목록)
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
# workspace 설정 (apps/*, packages/* 목록과 설치 규칙)
COPY --from=pruner /app/out/pnpm-workspace.yaml ./pnpm-workspace.yaml
# 의존성 설치. --mount=type=cache는 내려받은 패키지를 빌드 사이에 재사용하는 저장소,
# --frozen-lockfile은 잠금 파일과 다르면 설치를 멈추는 옵션이에요
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile
# (b) 소스 복사 후 빌드
COPY --from=pruner /app/out/full/ .
# 루트 공통 TS 설정: turbo prune --docker 결과에 포함되지 않아 따로 복사해요 (앱 tsconfig가 extends)
COPY --from=pruner /app/tsconfig.base.json ./tsconfig.base.json
# 브라우저 코드에 박히는 값은 여기서 받아요 (레포의 apps/web/.env.example 이름)
# 빌드 명령의 --build-arg로 값을 받아서(ARG)
ARG NEXT_PUBLIC_KAKAO_MAP_KEY
# 빌드 중인 next build가 읽을 수 있게 환경변수로 넘겨요 (비밀값은 이렇게 넣으면 안 돼요)
ENV NEXT_PUBLIC_KAKAO_MAP_KEY=${NEXT_PUBLIC_KAKAO_MAP_KEY}
# 웹 푸시 구독용 VAPID 공개키 (서버의 VAPID_PUBLIC_KEY와 같은 값, 공개되어도 되는 값이에요. 비밀키는 여기에 넣지 않아요)
ARG NEXT_PUBLIC_VAPID_PUBLIC_KEY
ENV NEXT_PUBLIC_VAPID_PUBLIC_KEY=${NEXT_PUBLIC_VAPID_PUBLIC_KEY}
# 사이트 전체 주소(OG 이미지·sitemap용). 배포 주소가 정해져 있어 기본값을 두었어요 (--build-arg로 바꿀 수 있어요)
ARG NEXT_PUBLIC_SITE_URL=https://gilnyang.com
# 위 값을 next build가 읽을 수 있게 환경변수로 넘겨요
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}
# turbo로 web 앱을 빌드 (그 전에 shared 같은 필요한 패키지를 먼저 빌드해요)
RUN pnpm turbo run build --filter=@gilnyang/web

# ── 3단계: 실행 이미지 (가볍게) ────────────────────────────
# pnpm·turbo가 없는 깨끗한 Node 이미지에서 다시 시작 → 최종 이미지가 작아져요
FROM node:${NODE_VERSION}-slim AS runner
# 운영 모드로 실행
ENV NODE_ENV=production
# Next 서버가 들을 포트
ENV PORT=3000
# Docker가 HOSTNAME을 컨테이너 ID로 바꿔 두므로, 모든 주소에서 받게 직접 지정해요
ENV HOSTNAME=0.0.0.0
# 실행 폴더
WORKDIR /app
# root가 아닌 사용자로 실행 (해킹당해도 권한이 작게): nodejs 그룹과 app 사용자를 만들어요
RUN groupadd --system --gid 1001 nodejs \
 && useradd  --system --uid 1001 --gid nodejs app
# standalone 결과물 + 정적 파일 + public (Next는 정적 파일을 standalone에 자동으로 안 넣어요)
# standalone: 실행에 필요한 서버 코드와 node_modules만 모은 폴더 (--chown은 파일 주인을 app으로)
COPY --from=builder --chown=app:nodejs /app/apps/web/.next/standalone ./
# JS·CSS 같은 빌드된 정적 파일
COPY --from=builder --chown=app:nodejs /app/apps/web/.next/static ./apps/web/.next/static
# 이미지·아이콘 등 public 폴더
COPY --from=builder --chown=app:nodejs /app/apps/web/public ./apps/web/public
# 여기부터는 root가 아닌 app 사용자로 실행
USER app
# 이 컨테이너가 3000 포트를 쓴다는 표시 (문서 역할. 실제 공개는 compose가 정해요)
EXPOSE 3000
# 컨테이너가 시작될 때 실행할 명령. 모노레포 standalone에서는 server.js가 apps/web 아래에 있어요
CMD ["node", "apps/web/server.js"]
