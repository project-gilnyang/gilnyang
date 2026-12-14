#!/usr/bin/env bash

# ══════════════════════════════════════════════════════════════
# 👤 담당: E — 서비스 상태 확인
# 📍 이 파일: infra/scripts/health-check.sh
# 🔨 상태: 구현 전 상세 가이드 — 아래 순서대로 구현해 주세요.
# ══════════════════════════════════════════════════════════════
#
# 🧭 이 파일이 하는 일 — 서비스 상태 확인.
# 🔗 협력 및 연결 — deploy.sh, rollback.sh. (같은 폴더 후보이며 실제 import는 필요한 것만)
# 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
#
# 💡 구현 순서 (구현 방법 제안; 정책과 충돌하면 정책 우선)
#    1. 서비스 응답을 제한 시간 내 확인하고 실패 시 종료 코드로 전달.
#
# 🏁 완료 판정
#    · 개발 환경에서 설정 검증 후 운영 적용
#    · 실패 시 로그·종료 코드·비밀값 노출 여부 확인
#
# ⚠️ 기존 계약 및 주의사항은 아래 원래 주석을 함께 확인해요. 미확정 경로·props·버전은 팀 확인 후 결정해요.
#
# 파일: infra/scripts/health-check.sh
# 담당: E | 상태: 구현 전 지침 스텁
# 최신 R&R: 인프라 · CI · 공통 UI · 공지 · 초대 코드 · 어드민 셸 · A2/A4/A7
# 역할: 서비스 상태 확인
# 기준: docs/policies/00 및 담당별 01~05, API 06, 기술 07, 배포 08, ERD.
# TODO: 아래 지침을 구현하고 담당자 리뷰 및 테스트를 완료할 것.
# 정책 확인 후 구현. 현재 실행용 설정 아님.

# 배포 후 상태 확인. 실패하면 종료 코드 1.
set -euo pipefail

APP_DIR=/opt/gilnyang
TIMEOUT="${HEALTH_TIMEOUT:-180}"   # 서비스마다 기다리는 최대 초
COMPOSE=(docker compose -f docker-compose.yml -f docker-compose.prod.yml)
cd "$APP_DIR"

fail() { echo "❌ $*" >&2; "${COMPOSE[@]}" ps -a >&2 || true; exit 1; }

# 1) migrate가 정상 종료했는지
mid=$("${COMPOSE[@]}" ps -aq migrate)
[ -n "$mid" ] || fail "migrate 컨테이너가 없어요"
mcode=$(docker inspect -f '{{.State.ExitCode}}' "$mid")
[ "$mcode" = "0" ] || { "${COMPOSE[@]}" logs --tail 50 migrate >&2; fail "migrate 종료 코드 ${mcode}"; }
echo "✅ migrate 정상 종료"

# 2) 컨테이너 헬스체크가 healthy가 될 때까지 (compose의 healthcheck 사용)
for svc in server web admin; do
  deadline=$((SECONDS + TIMEOUT))
  while :; do
    cid=$("${COMPOSE[@]}" ps -q "$svc")
    state=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}no-healthcheck{{end}}' "$cid" 2>/dev/null || echo missing)
    [ "$state" = "healthy" ] && { echo "✅ ${svc} healthy"; break; }
    if [ "$SECONDS" -ge "$deadline" ]; then
      "${COMPOSE[@]}" logs --tail 50 "$svc" >&2
      fail "${svc} 상태가 ${state} (${TIMEOUT}초 초과)"
    fi
    sleep 5
  done
done

# 3) nginx를 거쳐서 실제로 응답하는지 (서버 안에서 443으로)
for host in gilnyang.com admin.gilnyang.com; do
  curl -fsk --max-time 5 --resolve "${host}:443:127.0.0.1" "<https://$>{host}/healthz" >/dev/null \
    || fail "${host} 를 nginx로 거친 /healthz 실패"
  echo "✅ ${host} (nginx 경유) 응답"
done

echo "✅ 헬스 체크 통과"
