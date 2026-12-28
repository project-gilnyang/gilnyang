// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 닉네임 규칙과 금칙어 (프론트·서버 공용)
// 📍 이 파일: packages/shared/src/utils/forbidden-nicknames.ts
// 🔨 상태: 초안(2026-12-29) — 목록은 팀 리뷰 전이에요.
// 🔗 협력 및 연결 — 서버 PATCH /me/profile(users.service.ts), 자동 닉네임(auth/auto-nickname.ts)의 시험
// 📚 근거 — 01 §6.4 프로필 수정(닉네임 2~10자 · 한글/영문/숫자/밑줄, 중복·금칙어는 저장할 때 서버가 검사)
//
// 💡 제안 — 팀 확인 필요: 01 §6.4가 "A가 금칙어 목록을 만들어 팀 리뷰를 받는다"고 해서 초안을 만들었어요.
//   - 아래 목록은 가장 분명한 것만 담은 시작점이에요. 팀이 보고 더하거나 빼 주세요.
//   - 일반 단어와 겹치는 것(예: "한남", "새끼")은 오탐이 커서 일부러 뺐어요.
//   - "길냥"은 앱 이름이라 "정확히 같은 닉네임"만 막아요. 부분 일치로 막으면 "길냥이"처럼
//     길고양이를 부르는 흔한 닉네임까지 막혀요.

/** 닉네임에 쓸 수 있는 글자: 한글(자모 포함) · 영문 · 숫자 · 밑줄. 길이(2~10자)는 따로 검사해요. */
export const NICKNAME_PATTERN = /^[ㄱ-ㅎㅏ-ㅣ가-힣A-Za-z0-9_]+$/;

/** 닉네임에 "들어 있으면" 막는 말: 운영진 사칭 + 욕설. (비교는 normalizeNickname을 거친 글자로 해요.) */
export const FORBIDDEN_NICKNAME_PARTS = [
  // 운영진·공식 사칭
  '운영자',
  '관리자',
  '운영팀',
  '운영진',
  '어드민',
  '고객센터',
  '공식',
  'admin',
  'administrator',
  'moderator',
  'official',
  'staff',
  'gilnyang',
  // 욕설·음란
  '시발',
  '씨발',
  '시팔',
  '씨팔',
  '병신',
  '지랄',
  '좆',
  '개새끼',
  '느금',
  '니미',
  '섹스',
  '창녀',
  'fuck',
  'shit',
  'bitch',
  'porn',
] as const;

/** 닉네임이 "정확히 같으면" 막는 말. */
export const FORBIDDEN_NICKNAME_EXACT = ['길냥'] as const;

/**
 * 비교용으로 닉네임을 정리해요: 영문은 소문자로, 숫자·밑줄은 지워요.
 * "관리자1"·"운영_자"처럼 숫자나 밑줄을 끼워 넣어 피해 가는 것을 막기 위해서예요.
 */
export function normalizeNickname(nickname: string): string {
  return nickname
    .normalize('NFC') //한글을 한 가지 표현으로 통일, 자음·모음이 따로 저장된 글자도 완성형으로 맞춘다
    .toLowerCase()
    .replace(/[0-9_]/g, '');
}

/** 금칙어에 걸리면 true. (중복 검사는 DB의 UNIQUE가 따로 해요.) */
export function isForbiddenNickname(nickname: string): boolean {
  const normalized = normalizeNickname(nickname);
  if ((FORBIDDEN_NICKNAME_EXACT as readonly string[]).includes(normalized)) return true;
  return FORBIDDEN_NICKNAME_PARTS.some((word) => normalized.includes(word));
}
