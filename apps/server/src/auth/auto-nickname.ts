// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 첫 가입 자동 닉네임 만들기
// 📍 이 파일: apps/server/src/auth/auto-nickname.ts
// 🔗 협력 및 연결 — 소셜 로그인 서비스가 신규 가입 때 createAutoNickname을 불러 써요. 닉네임이 이미 있는지는 부르는 쪽(repository)이 알려 줘요.
// 📚 근거 — 01 §6.2 자동 닉네임(✅ 확정, 단어 목록은 제안값), §5.2 닉네임 UNIQUE, §6.4 금칙어(목록 미정)
//
// 정책 요약
//   - 소셜 닉네임·사진은 가져오지 않아요(실명이 동네 위치와 함께 보이는 걸 막기 위해). 항상 자동으로 만들어요.
//   - 형식: 수식어 + 고양이 단어, 띄어쓰기 없음. 예) 졸린고등어
//   - 겹치면 뒤에 숫자 2자리(10~99), 그래도 겹치면 4자리(1000~9999). 최대 10자.
//
// 닉네임은 DB에 UNIQUE라서, 여기서 "안 겹친다"고 확인해도 동시에 가입하는 다른 사람과 겹칠 수 있어요.
// 그래서 가입 저장 단계(서비스)가 UNIQUE 오류를 받으면 이 함수를 다시 불러 새 닉네임으로 재시도해야 해요.

import { TEXT_LENGTH } from '@gilnyang/shared';

// 수식어 12개 · 고양이 단어 13개(정책 01 §6.2, 제안값). 12 × 13 = 156가지 조합이에요.
// 가장 긴 조합은 수식어 3자 + 단어 3자 = 6자라서, 4자리 숫자를 붙여도 10자를 넘지 않아요.
export const NICKNAME_MODIFIERS = [
  '햇살',
  '달빛',
  '졸린',
  '느긋한',
  '수줍은',
  '포근한',
  '말랑한',
  '용감한',
  '새벽',
  '골목',
  '꼬리긴',
  '동그란',
] as const;

export const NICKNAME_CAT_WORDS = [
  '치즈',
  '고등어',
  '턱시도',
  '젖소',
  '삼색이',
  '카오스',
  '올블랙',
  '하양이',
  '크림',
  '회색이',
  '줄무늬',
  '얼룩이',
  '까망이',
] as const;

// 새 조합을 몇 번까지 다시 뽑을지. 조합마다 "그대로 → 숫자 2자리 → 숫자 4자리"를 시도하니 최대 15번 조회해요.
const MAX_COMBINATION_ATTEMPTS = 5;

// 닉네임이 이미 쓰이고 있는지 알려 주는 함수의 모양이에요. 실제로는 users 테이블을 조회해서 만들어요.
export type IsNicknameTaken = (nickname: string) => Promise<boolean>;

// 0 이상 1 미만의 수를 돌려주는 함수의 모양이에요. 기본은 Math.random이고, 시험에서는 정해진 값을 넣어요.
export type RandomFn = () => number;

// 배열에서 무작위로 하나를 골라요.
const pickOne = <T>(items: readonly T[], random: RandomFn): T => {
  const picked = items[Math.floor(random() * items.length)];
  if (picked === undefined) {
    // random()이 0 이상 1 미만이 아닐 때만 생겨요(정상 동작에서는 일어나지 않아요).
    throw new Error('자동 닉네임 단어를 고르지 못했어요.');
  }
  return picked;
};

// min 이상 max 이하의 정수를 무작위로 만들어요. (예: 10~99 → 두 자리 수)
const randomInt = (min: number, max: number, random: RandomFn): number =>
  Math.floor(random() * (max - min + 1)) + min;

// "수식어 + 고양이 단어"를 하나 만들어요. 예) 졸린고등어
export const pickNicknameBase = (random: RandomFn = Math.random): string =>
  `${pickOne(NICKNAME_MODIFIERS, random)}${pickOne(NICKNAME_CAT_WORDS, random)}`;

// 정책의 닉네임 길이(2~10자) 안에 드는지 확인해요. 이모지가 없는 한글·숫자 조합이라 글자 수는 length로 세요.
const fitsLength = (nickname: string): boolean =>
  nickname.length >= TEXT_LENGTH.nickname.min && nickname.length <= TEXT_LENGTH.nickname.max;

// 안 겹치는 자동 닉네임을 만들어 돌려줘요. (이 파일에서 밖으로 쓰는 핵심 함수)
//   1) 조합을 하나 뽑아요(예: 졸린고등어). 안 겹치면 그대로 써요.
//   2) 겹치면 뒤에 숫자 2자리(10~99)를 붙여 봐요(예: 졸린고등어42).
//   3) 그래도 겹치면 숫자 4자리(1000~9999)를 붙여 봐요(예: 졸린고등어4271).
//   4) 그래도 겹치면 조합을 새로 뽑아 1~3을 다시 해요. 최대 MAX_COMBINATION_ATTEMPTS번까지만요.
// 모든 시도가 겹치면 오류를 던져요(탈퇴로 닉네임이 비워지는 서비스에서 거의 일어나지 않는 경우예요).
// 10자를 넘는 후보는 조회하지 않고 건너뛰고 다음 시도로 넘어가요.
export async function createAutoNickname(
  isTaken: IsNicknameTaken,
  random: RandomFn = Math.random,
): Promise<string> {
  for (let attempt = 0; attempt < MAX_COMBINATION_ATTEMPTS; attempt += 1) {
    const base = pickNicknameBase(random);
    const candidates = [
      base,
      `${base}${randomInt(10, 99, random)}`,
      `${base}${randomInt(1000, 9999, random)}`,
    ];

    for (const candidate of candidates) {
      //isTaken으로 DB에 동일한 닉네임이 있는지 조회
      if (fitsLength(candidate) && !(await isTaken(candidate))) {
        return candidate;
      }
    }
  }

  throw new Error('사용할 수 있는 자동 닉네임을 만들지 못했어요.');
}
