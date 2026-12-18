import { IsOptional, validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { GraphemeLength } from './grapheme-length.decorator.js';

// 시험용 DTO예요. 실제 DTO처럼 필드에 데코레이터를 붙여요.
class NameDto {
  @GraphemeLength(1, 12)
  name!: unknown;
}

class MemoDto {
  @GraphemeLength(0, 100)
  memo!: unknown;
}

class OptionalDto {
  @IsOptional()
  @GraphemeLength(2, 10)
  nickname?: unknown;
}

class CustomMessageDto {
  @GraphemeLength(2, 10, { message: '닉네임은 2~10자예요' })
  nickname!: unknown;
}

const checkName = (name: unknown) => {
  const dto = new NameDto();
  dto.name = name;
  return validate(dto);
};

describe('@GraphemeLength', () => {
  describe('글자 수 범위', () => {
    it('범위 안이면 통과해요', async () => {
      expect(await checkName('치즈')).toHaveLength(0);
    });

    it('최소·최대 경계는 통과하고 한 글자 벗어나면 거절해요', async () => {
      expect(await checkName('가')).toHaveLength(0); // 최소 1자
      expect(await checkName('가'.repeat(12))).toHaveLength(0); // 최대 12자
      expect(await checkName('')).toHaveLength(1); // 0자
      expect(await checkName('가'.repeat(13))).toHaveLength(1); // 13자
    });

    it('최소가 0이면 빈 문자열도 통과해요', async () => {
      const dto = new MemoDto();
      dto.memo = '';
      expect(await validate(dto)).toHaveLength(0);

      dto.memo = '가'.repeat(101);
      expect(await validate(dto)).toHaveLength(1);
    });
  });

  describe('이모지는 1자로 세요 (MaxLength와 다른 점)', () => {
    it('이모지 12개는 12자라서 통과해요 (.length는 24)', async () => {
      const emoji12 = '🐱'.repeat(12);
      expect(emoji12.length).toBe(24);
      expect(await checkName(emoji12)).toHaveLength(0);
    });

    it('이모지 13개는 13자라서 거절해요', async () => {
      expect(await checkName('🐱'.repeat(13))).toHaveLength(1);
    });

    it('이어 붙인 가족 이모지와 국기도 1자예요', async () => {
      expect(await checkName('👨‍👩‍👧'.repeat(12))).toHaveLength(0);
      expect(await checkName('🇰🇷'.repeat(12))).toHaveLength(0);
      expect(await checkName('🇰🇷'.repeat(13))).toHaveLength(1);
    });
  });

  describe('문자열이 아닌 값', () => {
    it('숫자·null·객체는 거절해요', async () => {
      expect(await checkName(123)).toHaveLength(1);
      expect(await checkName(null)).toHaveLength(1);
      expect(await checkName({})).toHaveLength(1);
    });

    it('값이 없으면 거절하고, @IsOptional과 함께 쓰면 통과해요', async () => {
      expect(await checkName(undefined)).toHaveLength(1);

      const dto = new OptionalDto();
      expect(await validate(dto)).toHaveLength(0);

      dto.nickname = '가';
      expect(await validate(dto)).toHaveLength(1);
    });
  });

  describe('거절 메시지', () => {
    it('기본 메시지에 범위를 알려 줘요', async () => {
      const errors = await checkName('');
      const messages = Object.values(errors[0]?.constraints ?? {});

      expect(messages).toHaveLength(1);
      expect(messages[0]).toContain('1~12');
    });

    it('validationOptions로 메시지를 덮어쓸 수 있어요', async () => {
      const dto = new CustomMessageDto();
      dto.nickname = '가';
      const errors = await validate(dto);

      expect(Object.values(errors[0]?.constraints ?? {})).toEqual(['닉네임은 2~10자예요']);
    });
  });
});
