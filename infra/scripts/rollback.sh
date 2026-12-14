#!/usr/bin/env bash

# ══════════════════════════════════════════════════════════════
# 👤 담당: E — 이전 이미지 복구; DB 마이그레이션 별도 검토
# 📍 이 파일: infra/scripts/rollback.sh
# 🔨 상태: 구현 전 상세 가이드 — 아래 순서대로 구현해 주세요.
# ══════════════════════════════════════════════════════════════
#
# 🧭 이 파일이 하는 일 — 이전 이미지 복구; DB 마이그레이션 별도 검토.
# 🔗 협력 및 연결 — deploy.sh, health-check.sh. (같은 폴더 후보이며 실제 import는 필요한 것만)
# 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
#
# 💡 구현 순서 (구현 방법 제안; 정책과 충돌하면 정책 우선)
#    1. 직전 정상 이미지 태그를 확인하고 복구. DB 마이그레이션의 역호환 여부는 별도 확인.
#
# 🏁 완료 판정
#    · 개발 환경에서 설정 검증 후 운영 적용
#    · 실패 시 로그·종료 코드·비밀값 노출 여부 확인
#
# ⚠️ 기존 계약 및 주의사항은 아래 원래 주석을 함께 확인해요. 미확정 경로·props·버전은 팀 확인 후 결정해요.
#
# 파일: infra/scripts/rollback.sh
# 담당: E | 상태: 구현 전 지침 스텁
# 최신 R&R: 인프라 · CI · 공통 UI · 공지 · 초대 코드 · 어드민 셸 · A2/A4/A7
# 역할: 이전 이미지 복구; DB 마이그레이션 별도 검토
# 기준: docs/policies/00 및 담당별 01~05, API 06, 기술 07, 배포 08, ERD.
# TODO: 아래 지침을 구현하고 담당자 리뷰 및 테스트를 완료할 것.
# 정책 확인 후 구현. 현재 실행용 설정 아님.

# 사용법: rollback.sh [태그]   — 태그를 안 주면 "직전 성공 배포"로 되돌려요
set -euo pipefail

APP_DIR=/opt/gilnyang
cd "$APP_DIR"
export HOME="${HOME:-/root}"
export AWS_DEFAULT_REGION=ap-northeast-2

CURRENT=$(grep '^TAG=' .env 2>/dev/null | cut -d= -f2 || true)
TARGET="${1:-}"
if [ -z "$TARGET" ]; then
  TARGET=$(awk '$3=="OK"{print $2}' releases.log 2>/dev/null | grep -vx "${CURRENT:-none}" | tail -n 1 || true)
fi
[ -n "$TARGET" ] || { echo "되돌릴 태그를 찾지 못했어요. releases.log를 확인하고 태그를 직접 주세요" >&2; exit 1; }

# shellcheck disable=SC1091
. ./deploy.conf   # DEPLOY_BUCKET
echo "⏪ ${CURRENT:-?} → ${TARGET} 로 되돌려요"
echo "⚠️ DB 마이그레이션은 되돌리지 않아요. 새 스키마에서 옛 코드가 동작하는지 먼저 확인해요"

tmp=$(mktemp)
aws s3 cp "s3://${DEPLOY_BUCKET}/releases/${TARGET}/bundle.tar.gz" "$tmp"
tar -xzf "$tmp" -C "$APP_DIR"
rm -f "$tmp"
exec bash infra/scripts/deploy.sh "$TARGET"
