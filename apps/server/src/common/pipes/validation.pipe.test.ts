import { BadRequestException } from '@nestjs/common';
import { IsInt, IsOptional, IsString } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { createValidationPipe } from './validation.pipe.js';

// 시험용 DTO예요. 실제 API의 DTO와 같은 방식(class-validator 데코레이터)으로 만들었어요.
class SampleDto {
  @IsString()
  name!: string;

  @IsInt()
  age!: number;

  @IsOptional()
  @IsString()
  memo?: string;
}

// 컨트롤러의 @Body() 자리에서 Nest가 하는 호출을 그대로 흉내 내요.
const pipe = createValidationPipe();
const run = (value: unknown) => pipe.transform(value, { type: 'body', metatype: SampleDto });

describe('createValidationPipe', () => {
  it('올바른 값은 통과하고 DTO 클래스 인스턴스로 바꿔 줘요 (transform)', async () => {
    const result = await run({ name: '치즈', age: 3 });

    expect(result).toBeInstanceOf(SampleDto);
    expect(result).toEqual({ name: '치즈', age: 3 });
  });

  it('선택 필드는 없어도 통과해요', async () => {
    await expect(run({ name: '치즈', age: 3 })).resolves.toBeDefined();
    await expect(run({ name: '치즈', age: 3, memo: '메모' })).resolves.toBeDefined();
  });

  it('필드 타입이 틀리면 400으로 거절해요 (데코레이터 검사)', async () => {
    await expect(run({ name: 123, age: 3 })).rejects.toBeInstanceOf(BadRequestException);
    await expect(run({ name: '치즈', age: '3' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('필수 필드가 없으면 400으로 거절해요', async () => {
    await expect(run({ name: '치즈' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(run({})).rejects.toBeInstanceOf(BadRequestException);
  });

  it('DTO에 없는 필드가 오면 400으로 거절해요 (forbidNonWhitelisted)', async () => {
    await expect(run({ name: '치즈', age: 3, role: 'ADMIN' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('거절 응답에 어떤 필드가 문제인지 담아요', async () => {
    const error = await run({ name: 123, age: 3 }).catch((e: unknown) => e);
    const response = (error as BadRequestException).getResponse() as { message: string[] };

    expect(response.message.some((m) => m.includes('name'))).toBe(true);
  });
});
