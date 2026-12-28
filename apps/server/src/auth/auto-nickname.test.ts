import { isForbiddenNickname, NICKNAME_PATTERN, TEXT_LENGTH } from '@gilnyang/shared';
import { describe, expect, it, vi } from 'vitest';
import {
  NICKNAME_CAT_WORDS,
  NICKNAME_MODIFIERS,
  createAutoNickname,
  pickNicknameBase,
  type RandomFn,
} from './auto-nickname.js';

// 정해 둔 값을 차례로 돌려주는 "가짜 무작위"예요. createAutoNickname은 조합마다 이 순서로 값을 써요:
//   수식어 고르기 → 단어 고르기 → 숫자 2자리 → 숫자 4자리
const sequence = (values: number[]): RandomFn => {
  let index = 0;
  return () => {
    const value = values[index];
    index += 1;
    if (value === undefined) {
      throw new Error('가짜 무작위 값이 모자라요.');
    }
    return value;
  };
};

// 이미 쓰이는 닉네임 목록으로 만든 조회 함수예요(호출 기록은 vi.fn이 남겨요).
const takenSet = (...nicknames: string[]) => {
  const taken = new Set(nicknames);
  return vi.fn((nickname: string) => Promise.resolve(taken.has(nickname)));
};

// random 0 → 첫 번째 수식어(햇살) + 첫 번째 단어(치즈), 2자리는 10, 4자리는 1000
const FIRST_COMBO = [0, 0, 0, 0];
const BASE = '햇살치즈';

describe('자동 닉네임 단어 목록 (정책 01 §6.2)', () => {
  it('수식어는 12개, 고양이 단어는 13개예요', () => {
    expect(NICKNAME_MODIFIERS).toHaveLength(12);
    expect(NICKNAME_CAT_WORDS).toHaveLength(13);
  });

  it('목록 안에 같은 단어가 두 번 들어 있지 않아요', () => {
    expect(new Set(NICKNAME_MODIFIERS).size).toBe(NICKNAME_MODIFIERS.length);
    expect(new Set(NICKNAME_CAT_WORDS).size).toBe(NICKNAME_CAT_WORDS.length);
  });

  it('156가지 조합 모두 숫자 4자리를 붙여도 닉네임 규칙(2~10자, 한글·영문·숫자·밑줄)을 지켜요', () => {
    for (const modifier of NICKNAME_MODIFIERS) {
      for (const word of NICKNAME_CAT_WORDS) {
        const base = `${modifier}${word}`;
        const longest = `${base}9999`;

        expect(base.length).toBeGreaterThanOrEqual(TEXT_LENGTH.nickname.min);
        expect(longest.length).toBeLessThanOrEqual(TEXT_LENGTH.nickname.max);
        expect(longest).toMatch(/^[가-힣A-Za-z0-9_]+$/);
      }
    }
  });
});

describe('pickNicknameBase', () => {
  it('수식어 + 고양이 단어를 띄어쓰기 없이 이어요', () => {
    expect(pickNicknameBase(sequence([0, 0]))).toBe('햇살치즈');
  });

  it('무작위 값이 가장 작을 때와 가장 클 때 각각 첫 단어와 마지막 단어를 골라요', () => {
    expect(pickNicknameBase(() => 0)).toBe('햇살치즈');
    expect(pickNicknameBase(() => 0.999999)).toBe('동그란까망이');
  });

  it('목록에 없는 단어는 만들지 않아요', () => {
    for (let i = 0; i < 300; i += 1) {
      const nickname = pickNicknameBase();
      const modifier = NICKNAME_MODIFIERS.find((m) => nickname.startsWith(m));

      expect(modifier).toBeDefined();
      expect(NICKNAME_CAT_WORDS).toContain(nickname.slice(modifier?.length));
    }
  });
});

describe('createAutoNickname', () => {
  it('안 겹치면 숫자 없이 조합 그대로 돌려줘요', async () => {
    const isTaken = takenSet();

    await expect(createAutoNickname(isTaken, sequence(FIRST_COMBO))).resolves.toBe(BASE);
    expect(isTaken).toHaveBeenCalledTimes(1);
    expect(isTaken).toHaveBeenCalledWith(BASE);
  });

  it('겹치면 뒤에 숫자 2자리를 붙여요', async () => {
    const isTaken = takenSet(BASE);

    await expect(createAutoNickname(isTaken, sequence(FIRST_COMBO))).resolves.toBe('햇살치즈10');
  });

  it('2자리 숫자는 10~99 범위예요(가장 큰 값 99)', async () => {
    const isTaken = takenSet(BASE);

    await expect(createAutoNickname(isTaken, sequence([0, 0, 0.999999, 0]))).resolves.toBe(
      '햇살치즈99',
    );
  });

  it('2자리까지 겹치면 숫자 4자리를 붙여요', async () => {
    const isTaken = takenSet(BASE, '햇살치즈10');

    await expect(createAutoNickname(isTaken, sequence(FIRST_COMBO))).resolves.toBe('햇살치즈1000');
  });

  it('4자리 숫자는 1000~9999 범위예요(가장 큰 값 9999)', async () => {
    const isTaken = takenSet(BASE, '햇살치즈10');

    await expect(createAutoNickname(isTaken, sequence([0, 0, 0, 0.999999]))).resolves.toBe(
      '햇살치즈9999',
    );
  });

  it('한 조합이 숫자까지 모두 겹치면 조합을 새로 뽑아요', async () => {
    const isTaken = takenSet(BASE, '햇살치즈10', '햇살치즈1000');
    // 두 번째 조합: 수식어 0.125→두 번째(달빛), 단어 0.1154→두 번째(고등어)
    const random = sequence([...FIRST_COMBO, 0.125, 0.1154, 0, 0]);

    await expect(createAutoNickname(isTaken, random)).resolves.toBe('달빛고등어');
    expect(isTaken).toHaveBeenCalledTimes(4);
  });

  it('겹치는 순서대로 조회해요: 조합 → 2자리 → 4자리', async () => {
    const isTaken = takenSet(BASE, '햇살치즈10');

    await createAutoNickname(isTaken, sequence(FIRST_COMBO));

    expect(isTaken.mock.calls.map(([nickname]) => nickname)).toEqual([
      BASE,
      '햇살치즈10',
      '햇살치즈1000',
    ]);
  });

  it('모든 시도가 겹치면 오류를 던지고, 조회는 조합 5번 × 3가지 = 15번에서 멈춰요', async () => {
    const isTaken = vi.fn(() => Promise.resolve(true));

    await expect(createAutoNickname(isTaken)).rejects.toThrow('자동 닉네임');
    expect(isTaken).toHaveBeenCalledTimes(15);
  });

  it('조회 함수가 오류를 던지면 그대로 전달해요(삼키지 않아요)', async () => {
    const isTaken = vi.fn(() => Promise.reject(new Error('DB 오류')));

    await expect(createAutoNickname(isTaken)).rejects.toThrow('DB 오류');
  });

  it('무작위로 500번 만들어도 늘 닉네임 규칙을 지켜요(조합·숫자가 겹쳐도 10자 이하)', async () => {
    // 숫자 없는 조합과 2자리까지 항상 겹치는 가장 긴 경우(4자리)를 강제해요.
    const isTaken = vi.fn((nickname: string) =>
      Promise.resolve(/^[가-힣]+(\d{2})?$/.test(nickname)),
    );

    for (let i = 0; i < 500; i += 1) {
      const nickname = await createAutoNickname(isTaken);

      expect(nickname).toMatch(/^[가-힣]{4,6}\d{4}$/);
      expect(nickname.length).toBeLessThanOrEqual(TEXT_LENGTH.nickname.max);
    }
  });
});

// 정책 01 §6.4: 자동 닉네임 단어도 금칙어 검사를 통과해야 해요(숫자를 붙여도 마찬가지).
// 프로필 수정에서 이 닉네임을 그대로 다시 저장할 수 있어야 하니 허용 글자 규칙도 함께 확인해요.
describe('자동 닉네임과 금칙어·허용 글자 규칙', () => {
  it('모든 수식어 × 고양이 단어 조합이 금칙어에 걸리지 않고 허용 글자만 써요', () => {
    for (const modifier of NICKNAME_MODIFIERS) {
      for (const word of NICKNAME_CAT_WORDS) {
        const nickname = `${modifier}${word}`;
        expect(isForbiddenNickname(nickname), nickname).toBe(false);
        expect(isForbiddenNickname(`${nickname}42`), `${nickname}42`).toBe(false);
        expect(NICKNAME_PATTERN.test(`${nickname}4242`), `${nickname}4242`).toBe(true);
      }
    }
  });
});
