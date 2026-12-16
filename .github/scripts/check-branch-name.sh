#!/usr/bin/env sh
# 브랜치 이름 규칙 검사 (2026-12-16 팀 결정, 정책 00 §12 · 08 §11)
# 형태: "(접두사)/브랜치-주제" — 접두사 feat·fix·docs·refactor·test·chore, 주제는 영문 소문자·숫자·하이픈
# 예) feat/cat-feeding-spot, fix/login-redirect
# 사용: check-branch-name.sh <브랜치 이름>   (husky pre-push 훅과 CI에서 호출)
branch="$1"

# 기본 브랜치는 검사하지 않아요
case "$branch" in
  main | develop) exit 0 ;;
esac

if printf '%s\n' "$branch" | grep -Eq '^(feat|fix|docs|refactor|test|chore)/[a-z0-9]+(-[a-z0-9]+)*$'; then
  exit 0
fi

echo "✖ 브랜치 이름이 규칙에 맞지 않아요: $branch" >&2
echo "  형태: (접두사)/브랜치-주제  예) feat/cat-feeding-spot" >&2
echo "  접두사: feat, fix, docs, refactor, test, chore / 주제: 영문 소문자·숫자·하이픈" >&2
echo "  이름 바꾸기: git branch -m <새 이름>" >&2
exit 1
