#!/usr/bin/env bash

# ══════════════════════════════════════════════════════════════
# 👤 담당: E — 배포 전 확인 및 SSM
# 📍 이 파일: infra/scripts/deploy.sh
# 🔨 상태: 구현 완료(2026-12-14, CD 첫 배포). 2026-12-31 4단계 뒤 proxy 재시작 추가 — 컨테이너를 새로 만들면 nginx가 예전 컨테이너 주소를 계속 써서 502가 나는 문제.
# ══════════════════════════════════════════════════════════════
#
# 🧭 이 파일이 하는 일 — 배포 전 확인 및 SSM.
# 🔗 협력 및 연결 — health-check.sh, rollback.sh. (같은 폴더 후보이며 실제 import는 필요한 것만)
# 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
#
# 💡 구현 순서 (구현 방법 제안; 정책과 충돌하면 정책 우선)
#    1. SSM 실행 환경에서 이미지 태그 확인, pull, compose 갱신, health 확인 순으로 처리. 실패 시 비정상 종료.
#
# 🏁 완료 판정
#    · 개발 환경에서 설정 검증 후 운영 적용
#    · 실패 시 로그·종료 코드·비밀값 노출 여부 확인
#
# ⚠️ 기존 계약 및 주의사항은 아래 원래 주석을 함께 확인해요. 미확정 경로·props·버전은 팀 확인 후 결정해요.
#
# 파일: infra/scripts/deploy.sh
# 담당: E | 상태: 구현 전 지침 스텁
# 최신 R&R: 인프라 · CI · 공통 UI · 공지 · 초대 코드 · 어드민 셸 · A2/A4/A7
# 역할: 배포 전 확인 및 SSM
# 기준: docs/policies/00 및 담당별 01~05, API 06, 기술 07, 배포 08, ERD.
# TODO: 아래 지침을 구현하고 담당자 리뷰 및 테스트를 완료할 것.
# 정책 확인 후 구현. 현재 실행용 설정 아님.

# 사용법: deploy.sh <이미지 태그(Git SHA)>
# EC2 /opt/gilnyang 에서 SSM Run Command(root)로 실행돼요.
set -Eeuo pipefail   # -E: 함수 안의 오류에도 trap ERR이 걸리게

TAG="${1:?사용법: deploy.sh <이미지 태그(Git SHA)>}"
APP_DIR=/opt/gilnyang
REGION=ap-northeast-2
COMPOSE=(docker compose -f docker-compose.yml -f docker-compose.prod.yml)

export HOME="${HOME:-/root}"            # SSM 실행 환경에는 HOME이 없을 수 있어요 (docker login용)
export AWS_DEFAULT_REGION="$REGION"
cd "$APP_DIR"

log() { echo "[deploy $(date -u +%H:%M:%S)] $*"; }

on_error() {
  log "❌ 배포 실패 (태그 ${TAG}). 상태와 최근 로그:"
  "${COMPOSE[@]}" ps -a || true
  "${COMPOSE[@]}" logs --tail 40 migrate server || true
  echo "$(date -u +%FT%TZ) ${TAG} FAIL" >> releases.log
}
trap on_error ERR

# 롤백 스크립트가 같은 버킷에서 이전 묶음을 받을 수 있게 기록해요
if [ -n "${DEPLOY_BUCKET:-}" ]; then
  echo "DEPLOY_BUCKET=${DEPLOY_BUCKET}" > deploy.conf
fi

umask 077
mkdir -p env certs

# 1) SSM → env 파일 (값을 작은따옴표로 감싸 compose가 $ 등을 해석하지 않게 해요)
write_env() {   # write_env <SSM 경로> <파일>
  local path=$1 out=$2 tmp
  tmp=$(mktemp)
  aws ssm get-parameters-by-path --path "$path" --with-decryption \
    --query 'Parameters[*].[Name,Value]' --output text |
  while IFS=$'\t' read -r name value; do
    [ -z "$name" ] || [ "$name" = "None" ] && continue   # 값이 하나도 없을 때
    case "$value" in
      *\'*) echo "값에 작은따옴표가 있어요: ${name##*/}" >&2; exit 1 ;;
    esac
    printf "%s='%s'\n" "${name##*/}" "$value"
  done > "$tmp"
  mv "$tmp" "$out"
}

log "1/5 환경변수 파일 만들기"
write_env /gilnyang/prod/server/ env/server.env
write_env /gilnyang/prod/web/    env/web.env
write_env /gilnyang/prod/admin/  env/admin.env
grep -q '^DATABASE_URL=' env/server.env || { echo "SSM에 DATABASE_URL이 없어요" >&2; exit 1; }

log "2/5 인증서"
if aws ssm get-parameter --name /gilnyang/prod/proxy/origin_pem >/dev/null 2>&1; then
  aws ssm get-parameter --name /gilnyang/prod/proxy/origin_pem --with-decryption \
    --query Parameter.Value --output text > certs/origin.pem
  aws ssm get-parameter --name /gilnyang/prod/proxy/origin_key --with-decryption \
    --query Parameter.Value --output text > certs/origin.key
else
  log "⚠️ SSM에 Origin 인증서가 없어요. 기존 certs/ 파일을 그대로 써요"
fi
[ -s certs/origin.pem ] && [ -s certs/origin.key ] || { echo "certs/origin.pem · origin.key가 없어요" >&2; exit 1; }

log "3/5 이미지 받기 (${TAG})"
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
ECR="${ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com"
printf 'ECR=%s\nTAG=%s\n' "$ECR" "$TAG" > .env
aws ecr get-login-password | docker login --username AWS --password-stdin "$ECR" >/dev/null
"${COMPOSE[@]}" pull --quiet

log "4/5 교체 (migrate 1회 → server · web · admin · proxy)"
"${COMPOSE[@]}" up -d --no-build --remove-orphans
"${COMPOSE[@]}" restart proxy

log "5/5 헬스 체크"
bash infra/scripts/health-check.sh

trap - ERR
echo "$(date -u +%FT%TZ) ${TAG} OK" >> releases.log
docker image prune -af --filter "until=168h" >/dev/null || true
log "✅ 배포 완료 (${TAG})"
