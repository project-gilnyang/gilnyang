// 커밋 메시지 규칙 (2026-12-16 팀 결정, 정책 00 §12 · 08 §11)
// 형태: "(접두사): 작업 내용"  예) feat: 고양이 밥자리 관리
// husky commit-msg 훅과 CI(PR 커밋)에서 검사해요. Merge·Revert 커밋은 commitlint가 기본으로 건너뛰어요.
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // 접두사는 이 6개만 허용
    'type-enum': [2, 'always', ['feat', 'fix', 'docs', 'refactor', 'test', 'chore']],
    // 접두사는 소문자
    'type-case': [2, 'always', 'lower-case'],
    // 범위 표기 feat(shared): … 는 쓰지 않아요 (2026-12-16부터)
    'scope-empty': [2, 'always'],
    // 작업 내용은 한국어 문장이라 대소문자를 검사하지 않아요 (예: docs: Dockerfile 주석 추가)
    'subject-case': [0],
  },
};
